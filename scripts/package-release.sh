#!/usr/bin/env sh
set -eu

npm run build
stamp=$(date -u +%Y%m%d-%H%M)
mkdir -p release
archive="release/flylights-web-${stamp}.zip"
cd dist
zip -qr "../${archive}" .
cd ..
sha256sum "$archive"
printf 'Release: %s\n' "$archive"
