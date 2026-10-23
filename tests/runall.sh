#!/bin/bash
# Full regression. Builds the game first, then runs every e2e*.js against dist/syndicate-hq.html.
# Some tests compare against an older build ("old save" migration) from tests/fixtures.
# Known-flaky (random sims): e2e2, e2e3, e2e7, e2e8, e2e10, e2e13, e2e28, e2e29, e2e30, e2e41, e2e47.
# A failing test is run once more; it only counts as a failure if it fails twice.
#   SHARD=2/4     run every 4th test starting with the 2nd (CI splits the suite this way)
#   SHQ_SEED=42   seeded Math.random in every game window (tests/seed.js): reproducible runs
# Exits non-zero if anything failed twice.
cd "$(dirname "$0")/.."
node tools/build.js >/dev/null || exit 1
NEW=dist/syndicate-hq.html; F=tests/fixtures; fails=0; i=0
IFS=/ read -r SI SN <<< "${SHARD:-1/1}"
run(){ timeout 300 node -r ./tests/seed.js "$1" $NEW "$2" 2>&1; }
for t in $(ls tests/e2e*.js | sort -V); do
  i=$((i+1)); [ $(( (i-1) % SN + 1 )) -eq "$SI" ] || continue
  b=$(basename $t)
  case $b in e2e[3-8].js) o=$F/backup-post-authentic.html;; e2e47.js) o=$F/backup-pre-ranks.html;; *) o=$F/backup-post-fixes1.html;; esac
  ok(){ local f l; f=$(echo "$1"|grep -c '✗'); l=$(echo "$1"|tail -1|cut -c1-90); [ "$f" = 0 ] && [ "$l" = "ERRORS: none" ]; }
  r=$(run $t $o)
  if ! ok "$r"; then
    r2=$(run $t $o)
    if ok "$r2"; then echo "$b: failed once, passed on retry ($(echo "$r"|grep '✗'|head -1|sed 's/^ *//'))"
    else fails=$((fails+1)); echo "$b: FAILED twice — $(echo "$r2"|grep -c '✗') fails, $(echo "$r2"|tail -1|cut -c1-90)"; echo "$r2"|grep '✗'; fi
  fi
done; echo "REGRESSION DONE${SHARD:+ (shard $SHARD)}: $fails failing"
[ $fails = 0 ]
