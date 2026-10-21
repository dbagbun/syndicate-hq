# Syndicate HQ

A single self-contained HTML boxing management sim (promoter/manager career: sign fighters, run camps, book cards, climb the rankings, win belts). No framework, no dependencies at runtime. `npm run build` bundles `src/` into **`dist/syndicate-hq.html`** - that one file is the product.

## No Node on your machine?
The repo root holds a prebuilt, ready-to-play `syndicate-hq.html` (double-click to open). Node is only needed to rebuild/test; a cloud Claude Code session can do that. **After any source change, rebuild and copy `dist/syndicate-hq.html` to the repo root before committing** so the playable copy stays current.

## Layout
- `src/template.html` - page shell with `/*@@CSS@@*/` and `/*@@JS@@*/` placeholders
- `src/styles.css` - all CSS
- `src/js/NN-*.js` - the game script, split at banner comments (`// ═══`). Files are concatenated **in filename order into one global scope** - they are NOT modules, so top-level names must be unique across all files and `const`/`let` are subject to TDZ (don't use a module-level `const` before its file has loaded; init code that needs it goes later in the order).
- `tools/build.js` - the bundler
- `tests/` - jsdom end-to-end tests (`e2eN.js`), bots, `runall.sh`; `tests/fixtures/` has old builds used for save-migration tests

## Commands
- `npm install` then `npm run build`
- `npm test` - builds and runs the whole regression (~8 min). Prints only failures, then `REGRESSION DONE`.
- Single test: `node tests/e2e47.js dist/syndicate-hq.html tests/fixtures/backup-pre-ranks.html` (2nd arg is an older build; e2e3-8 use backup-post-authentic, most others backup-post-fixes1, e2e47 backup-pre-ranks)
- **Known flaky** (random sims; rerun before investigating): e2e2 (rematch), e2e7 (hype), e2e8, e2e10 (goal payout), e2e13 (NY vs Tijuana stoppage %), e2e3 (poach needs a fighter worth $4k+), e2e47 (amateur-star count / quality-win rank), e2e30 (full card: house fight can fall off)
- Balance/ranking scripts: `tests/balance.js`, `botcareer.js`, `botrob.js` (bot careers by difficulty), `rankstat.js` (division/ranking distribution over 2 years)

## Key architecture
- Global state `S`. Saves: `serializeGame()` uses a pick-list of `S` keys - **new persistent state must be added to that list**. Slots: localStorage `shq_save_v3` (slot 1), `shq_save_v3_s2`, `shq_save_v3_s3`; active slot in `shq_slot`. Fighters are serialized whole (`{...f}`); non-owned fighters have `hist` trimmed to 4 and `rH` to 10. Save is ~1.1 MB at year 2 - watch localStorage quota; `saveGame` retries after trimming news/tHist/h2h.
- Old saves: migrations run in `continueGame` (`womenMigrate(); poolMigrate(); fixDoubleBookings()`). `S.poolV` versions the world size (now 3).
- `createFight` wraps a chain of `*Init(...)` modifiers (crowd, officials, comm, dope, weight, camp, trainer, rust, foul). `simulate(a,b)` is the engine; `recordBout(fa,fb,res,ctx)` is the central per-bout hook (h2h, title history, timelines, quality-win points, lineal, rivalries, rust counters).
- Weekly tick (`advWeek`) runs many `*Tick()` fns (chem, lineal, scar, rivalry, promo ...); inbox builders are chained too.
- Rankings: `rankScore(f)` (record, rating discounted until ~12 bouts, form, quality-win points `f.rq` via `qwValue(opponentRank)`, idleness, age, champion bonus) -> `rebuildR()` sorts each division weekly. Divisions are kept at `poolTarget(d)` = 80 men / 56 women via `newImport` (tiers in `FTIERS`/`POOL_MIX`) and `newProspect`. ~14% of new pros are `amStar` amateur standouts (`f.fastTrack`): the AI weekly fight loop gives them ranked opponents until 9 bouts (`fastTrackOn`).
- AI weekly fights: ~10%/week per fighter, opponents within +-8 ranks; results write `hist`/`streak`.
- Stance: `f.stance` O/S/X (`stanceOf(f)` fills old saves from the id). `stanceEdge` feeds `stBon`/`stPen` into accuracy in `fightRound`; `f.spExp` (bouts vs left-handers, via `recordBout`) and the `lefty` camp sparring partner shrink it.
- Pound for pound: `p4pTick` rebuilds `S.p4p.m`/`.w` (top 10 ids) weekly from `p4pScore`; `f.p4pBest`, `f.p4pTopWks`, `S.p4p.topWks` (yours at No.1).
- Grand Prix: `S.gp` {cur, next, done}. `gpTick` announces (invites your top-16 fighter), runs AI bouts on round weeks and advances the bracket; your bouts are normal `S.card` fights tagged `gpId`/`gpR`, settled through `gpAfter` (called from `processFight`/`processDraw`). Entrants are in `lockedIds()` and skipped by `orgPick`/`genOffers`. Winner gets `elimFor` (orgScore +25) and the body's next mandatory is brought forward.
- Game modes: `S.mode` is undefined (Stable, the default) or `'boxer'` (`isBoxer()`, `meF()` = your fighter, `f.boxer`). Boxer mode reuses the stable code with one fighter: `S.cash` is his bank, `cutOf(f)` is his share (`BOXER_KEEP` .75, contract `{boxer:true,fightsRemaining:999}`), `settleFight` hands off to `boxerSettle`, `OH()` adds his lifestyle (`lifeSpend`), `boxerBankSync` mirrors `f.life.bank` to `S.cash`. Gym systems are gated with `isBoxer()` (TV, story, managers, auctions, memberships, purse bids, gym events) and tabs hidden via `navTabs`/`BOXER_HIDE_TABS`; goals via `goalList()`, season targets via `seasonT()`, legacy via `boxerRows`/`BOXER_TIERS`. Retiring (`retireMine`) ends the career (`S.boxerSnap` keeps the record). In the ring, Boxer mode adds a per-round `PACE` (`side.pace`) and the `clinch` tactic (`TACTICS.clinch`, never chosen by `aiTactic`). Training stops at `potOf(f)` and runs at 35% of the stable rate (`f.boxer`).
- Boxer amateur start (default): `S.boxerAm` is your amateur (not a fighter, not in `S.fighters`; `S.myF` is empty) until `turnBoxerPro()` builds the pro via `boxerPro()` (from 18; forced at 25). `boxerAmTick` pays `amStipend`, adds slow `trainPts` (`amSpend`), and fights entered events (`amEnter`, the academy's `amEventsBetween`/`amEligible`/`AM_TIERS`) through `amBouts`, which reuses `showAmResults` via `S.academy.pending` and the academy medal counters. `renderAmHome`/`amPanelHTML` replace home and the left panel; `AM_HIDE_TABS` hides pro tabs. Medals → starting star power and `f.fastTrack` (`amPedigree`), used by `genOffers` to offer beatable men well above your rank. `S.proWeek` starts the pro seasons: `seasonIdx`, `careerOver`.
- Promotion mode (`S.mode==='promo'`, `isPromo()`, state `S.pr` via `prState()`): a closed league. The roster is `S.myF` (cap `PR_CAP` 40) on `{promo:true,purse,fightsRemaining}` contracts (`prAsk`/`prSign`/`prResign`/`prRelease`; top fighters need legitimacy `prLegitReq`, or overpay +50% for 20 points; signing strips sanctioning belts). Events: `S.pr.next` `{num,wk,venue,bouts:[{a,b,title}],ppv}` built on the Event tab (`prAddBout`, `prAutoFill`), money from `prProject` (draw = star power + world rank via `prRq`; gate, TV, PPV `PR_PPV`; purses, win bonuses, production, rent). `advWeek` stops at `prEventDue()` → `openPrEvent` → `prRunCard` (sim, or watch the main event in the HUD with `fight.neutral` = no corner) → `prApply` per bout (records `prW/prL/prD`, damage, promotion belts `S.pr.belts[d]`) → `prFinish` (ledger, legitimacy drifts 9% towards `prQuality`, next event in 4 weeks). `prTick` syncs `S.rep` to legitimacy (venue access), vacates belts of departed champions, milestones; `prShare()` = share of world top-10s. Gated off in promo: `genOffers`, `orgPick` for roster, GP invites, TV deals, story, managers, chemistry, poaching, endorsements, `weeklyTrain`. Goals with `mode:'promo'` only show in Promotion mode (`goalList`).
- Star power: `boostStar` scales gains by `STAR_RATE` .6 × (1 − sp/125), so fame slows as it grows (all modes).
- Ring animation = canvas `makeRing`; sound = `SFX` (WebAudio, no assets); settings in `openSettings()`, guide `openGuide()`.

## Gotchas
- Check for duplicate top-level names after adding code (past clashes: `rivalTick`, `TIERS`, `pick`, `rnd`). Quick check: `node -e` parse each declaration, or just build and load in jsdom (a redeclaration kills the whole script: "gameReady is not defined").
- Adding a feature = new section in the most relevant `src/js` file (or a new `NN-name.js` in the right order), plus a new `tests/e2eN.js` modelled on the latest one.
- Game text should not contain raw `<b>` in log lines.

## File index
- `src/js/01-toast.js` (910 lines): TOAST; TITLE CELEBRATION; AUTO-SAVE; DATA TABLES; COUNTRY FLAGS — drawn as small SVGs so they look the same on; NAMES & NICKNAMES; REP / BELTS
- `src/js/02-season-system.js` (492 lines): SEASON SYSTEM
- `src/js/03-television-networks-exclusiv.js` (735 lines): TELEVISION — networks, exclusive output deals, spot sales, r
- `src/js/04-navigation-groups-home.js` (493 lines): NAVIGATION GROUPS & HOME; THE IRON SYNDICATE STORY — Cyrus Vane, the promotional war, ; CAREER MODE — setup, difficulty, legacy score, timeline, car
- `src/js/05-chapter-5-the-prot-g-nadia-k.js` (466 lines): CHAPTER 5 — THE PROTÉGÉ: Nadia Kross and Kross Promotions; HOME CROWDS — every fight happens somewhere, and the crowd p; ROBBERY FALLOUT — protests, call-outs, ducked rematches and 
- `src/js/06-officials-named-judges-and-r.js` (527 lines): OFFICIALS — named judges and referees with habits, nationali; DRUG TESTING — your gym's policy, fight-night samples, enhan; WEIGHT CUTTING — walk-around weights, the cut, rehydration a
- `src/js/07-training-camps-where-he-trai.js` (603 lines): TRAINING CAMPS — where he trains, who he spars, how hard he ; TRAINERS — named corners with philosophies, reputations and ; MEDIA & FANS — followers, hero or villain, call-outs, media ; LIFE OUTSIDE THE RING — money, lifestyle, entourage, family,
- `src/js/08-career-wrap-up-the-documenta.js` (496 lines): CAREER WRAP-UP — the documentary, the Hall of Fame vote, and; SAFETY NETS — banned fighters' contracts, and a fighting cha; FOULS — warnings, point deductions, disqualifications, headb; CUTMEN — cuts, swelling and the men who fix them between rou; FULL FIGHT CARDS — main event, co-main and undercard on your; MANAGERS, RENEGOTIATIONS AND OPTION CLAUSES
- `src/js/09-sanctioning-body-rankings-fo.js` (492 lines): SANCTIONING-BODY RANKINGS — four bodies, four different top ; AGEING — every fighter has his own body clock. Speed goes fi; GYM CHEMISTRY — stablemate sparring, gym wars, jealousy, and; WOMEN'S BOXING — four divisions, ten two-minute rounds, its ; FIGHT NIGHT BROADCAST — ring walks, the announcer, the cards; HISTORY BOOK — title fight archive, lineal champions, head-t; RING RUST, SCAR TISSUE AND WORN-OUT BODIES
- `src/js/10-rivalries-great-fights-breed.js` (559 lines): RIVALRIES — great fights breed hatred; one apiece demands a ; RIVAL PROMOTERS & BIDDING WARS — the big free agents go to a; SOUND — all synthesised in the browser: bell, punches, crowd; SETTINGS & HOW TO PLAY; RING ANIMATION — two boxers in a ring, driven by the live ex; CAREER TIMELINES, CAMP EVENTS AND CAMP REPORT CARDS; RESUME RANKINGS & REALISTIC DIVISIONS — records, quality win
- `src/js/11-personality-traits.js` (464 lines): PERSONALITY TRAITS; STAR POWER (media profile 0-100); GYM STAFF SYSTEM; RICHER BOXING WORLD NEWS TEMPLATES; WEIGHT MISS SYSTEM; FIGHT DAMAGE SYSTEM; MORALE — redeclared after new systems; SPONSORS / GOALS …
- `src/js/12-fighter-factory.js` (469 lines): FIGHTER FACTORY; TRAINING; WEIGHT MOVE; RICH COMMENTARY ENGINE
- `src/js/13-purse-card-offers.js` (824 lines): PURSE / CARD / OFFERS; PROMOTE EVENT; ADVANCE WEEK; HUD
- `src/js/13b-stance-p4p-grand-prix.js`: STANCE; POUND FOR POUND; GRAND PRIX (also adds goals, a guide section and the southpaw sparring partner)
- `src/js/13c-boxer-mode.js`: BOXER MODE (mode helpers, character creation, boxer money/legacy/targets, pace & clinch, guide entry)
- `src/js/13d-promotion-mode.js`: PROMOTION MODE (contracts & signing, events & matchmaking, fight night, legitimacy, screens, goals, guide entry)
- `src/js/14-process-fight-result.js` (1008 lines): PROCESS FIGHT RESULT; PROFILE MODAL; INBOX + WEEK SUMMARY; RENDER FUNCTIONS; CONTROLS; SPLASH + INIT
