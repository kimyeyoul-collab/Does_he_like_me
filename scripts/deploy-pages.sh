#!/usr/bin/env bash
# 정적 빌드를 만들어 gh-pages 브랜치로 배포합니다.
#   ./scripts/deploy-pages.sh            # 현재 디렉터리 기준
# 사용 전: main 브랜치 커밋은 별도로 push 해 두세요.
set -euo pipefail

REPO="kimyeyoul-collab/Does_he_like_me"
BASE_PATH="/Does_he_like_me"
SITE_URL="https://kimyeyoul-collab.github.io/Does_he_like_me"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

NEXT_PUBLIC_BASE_PATH="$BASE_PATH" NEXT_PUBLIC_SITE_URL="$SITE_URL" npm run build

[ -f out/.nojekyll ] || touch out/.nojekyll

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cd "$WORK"
git init -q -b gh-pages
git config user.name "kimyeyoul-collab"
git config user.email "kimyeyoul-collab@users.noreply.github.com"
cp -a "$ROOT/out/." .
git add -A
git commit -q -m "Deploy static build to GitHub Pages"
git push -f "https://github.com/$REPO.git" gh-pages

echo "✅ 푸시 완료 — https://github.com/$REPO/actions 에서 pages build 상태를 확인하세요."
echo "   사이트: https://kimyeyoul-collab.github.io$BASE_PATH/"
