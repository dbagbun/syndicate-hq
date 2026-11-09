#!/bin/bash
# Full regression. Builds the game first, then runs every e2e*.js against dist/syndicate-hq.html.
# Some tests compare against an older build ("old save" migration) from tests/fixtures.
# Known-flaky (random sims): e2e2, e2e3, e2e7, e2e8, e2e10, e2e13, e2e28, e2e29, e2e30, e2e41, e2e47.
# A failing test is run once more; it only counts as a failure if it fails twice.
#   JOBS=4        tests run in parallel (default: the number of CPU cores); the slowest start first
#   SHARD=2/4     run every 4th test starting with the 2nd (CI splits the suite this way)
#   SHQ_SEED=42   seeded Math.random in every game window (tests/seed.js): reproducible runs
# Exits non-zero if anything failed twice.
cd "$(dirname "$0")/.."
node tools/build.js >/dev/null || exit 1
IFS=/ read -r SI SN <<< "${SHARD:-1/1}"
JOBS=${JOBS:-$(nproc 2>/dev/null || echo 2)}
OUT=$(mktemp -d); export OUT
SLOW=" e2e2.js e2e48.js e2e49.js e2e47.js e2e51.js e2e45.js e2e16.js e2e19.js "   # longest first, so they don't finish last

one(){
  local t=$1 b o r r2; b=$(basename "$t"); F=tests/fixtures
  case $b in e2e[3-8].js) o=$F/backup-post-authentic.html;; e2e47.js) o=$F/backup-pre-ranks.html;; *) o=$F/backup-post-fixes1.html;; esac
  run(){ timeout 300 node -r ./tests/seed.js "$t" dist/syndicate-hq.html "$o" 2>&1; }
  ok(){ local f l; f=$(echo "$1"|grep -c '✗'); l=$(echo "$1"|tail -1|cut -c1-90); [ "$f" = 0 ] && [ "$l" = "ERRORS: none" ]; }
  r=$(run)
  if ! ok "$r"; then
    r2=$(run)
    if ok "$r2"; then echo "$b: failed once, passed on retry ($(echo "$r"|grep '✗'|head -1|sed 's/^ *//'))" > "$OUT/$b.txt"
    else { echo "$b: FAILED twice — $(echo "$r2"|grep -c '✗') fails, $(echo "$r2"|tail -1|cut -c1-90)"; echo "$r2"|grep '✗'; } > "$OUT/$b.txt"; touch "$OUT/$b.fail"; fi
  fi
}
export -f one

i=0;list=()
for t in $(ls tests/e2e*.js | sort -V); do i=$((i+1)); [ $(( (i-1) % SN + 1 )) -eq "$SI" ] && list+=("$t"); done
for t in "${list[@]}"; do case "$SLOW" in *" $(basename "$t") "*) echo "0 $t";; *) echo "1 $t";; esac; done | sort -s -k1,1n | cut -d' ' -f2 \
  | xargs -P "$JOBS" -I{} bash -c 'one "$1"' _ {}
for t in "${list[@]}"; do b=$(basename "$t"); [ -f "$OUT/$b.txt" ] && cat "$OUT/$b.txt"; done
fails=$(ls "$OUT"/*.fail 2>/dev/null | wc -l); rm -rf "$OUT"
echo "REGRESSION DONE${SHARD:+ (shard $SHARD)}: $fails failing"
[ "$fails" = 0 ]
