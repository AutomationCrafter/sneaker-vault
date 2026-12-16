#!/usr/bin/env bash
# Cache-busting: give every local JS module and style.css a ?v= version, the same
# version everywhere. Run before each deploy that changes JS or CSS, so a phone never
# mixes a fresh file with an older cached one (GitHub Pages lets browsers cache 10 min).
# Usage: scripts/bump-version.sh            (uses the current date and time)
#        scripts/bump-version.sh 20261216a
set -euo pipefail
cd "$(dirname "$0")/.."
V="${1:-$(date -u +%Y%m%d%H%M)}"
for f in *.html js/*.js; do
  sed -i -E \
    -e "s#(from '\./(js/)?[A-Za-z0-9_-]+\.js)(\?v=[A-Za-z0-9]+)?'#\1?v=${V}'#g" \
    -e "s#(href=\"static/style\.css)(\?v=[A-Za-z0-9]+)?\"#\1?v=${V}\"#g" \
    "$f"
done
echo "Asset version set to ${V}"
