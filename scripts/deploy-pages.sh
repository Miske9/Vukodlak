#!/bin/bash
# Objavljuje gotovu mapu dist/ na granu gh-pages (GitHub Pages: https://miske9.github.io/Vukodlak/).
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTE="$(git remote get-url origin)"
rm -rf dist && npm run build:web
cd dist
rm -rf .git && git init -q -b gh-pages
git add -A && git commit -qm "Objava igre $(date '+%Y-%m-%d %H:%M')"
git push -f "$REMOTE" gh-pages
rm -rf .git
echo "Objavljeno. Za minutu-dvije: https://miske9.github.io/Vukodlak/"
