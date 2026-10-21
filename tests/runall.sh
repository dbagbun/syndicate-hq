#!/bin/bash
# Full regression. Builds the game first, then runs every e2e*.js against dist/syndicate-hq.html.
# Some tests compare against an older build ("old save" migration) from tests/fixtures.
# Known-flaky (random sims; rerun before worrying): e2e2, e2e3, e2e7, e2e8, e2e10, e2e13, e2e28, e2e29, e2e30, e2e47.
cd "$(dirname "$0")/.."
node tools/build.js >/dev/null || exit 1
NEW=dist/syndicate-hq.html; F=tests/fixtures
for t in $(ls tests/e2e*.js | sort -V); do
  b=$(basename $t)
  case $b in e2e[3-8].js) o=$F/backup-post-authentic.html;; e2e47.js) o=$F/backup-pre-ranks.html;; *) o=$F/backup-post-fixes1.html;; esac
  r=$(timeout 300 node $t $NEW $o 2>&1); f=$(echo "$r"|grep -c '✗'); l=$(echo "$r"|tail -1|cut -c1-90)
  { [ "$f" != 0 ] || [ "$l" != "ERRORS: none" ]; } && { echo "$b: $f fails, $l"; echo "$r"|grep '✗'; }
done; echo REGRESSION DONE
