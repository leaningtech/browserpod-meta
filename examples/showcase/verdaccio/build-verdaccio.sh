#!/bin/bash
# Prebuilt Verdaccio for the pod
set -e
cd "$(dirname "$0")"

VERSION=6.11.1
STAGE="$PWD/verdaccio-stage"

rm -rf "$STAGE" pod/verdaccio.tgz.*
mkdir -p "$STAGE"
cd "$STAGE"
echo '{ "private": true }' > package.json
# Install as the pod would
npm install --no-audit --no-fund --ignore-scripts --os=linux --cpu=wasm32 \
  --registry https://registry.npmjs.org "verdaccio@$VERSION"
cd ..

COPYFILE_DISABLE=1 tar --no-mac-metadata --no-xattrs -czf verdaccio.tgz -C "$STAGE" package.json package-lock.json node_modules
rm -rf "$STAGE"
# Cloudflare caps files at 25MB
split -b 20m verdaccio.tgz pod/verdaccio.tgz.
rm verdaccio.tgz
ls -lh pod/verdaccio.tgz.*
