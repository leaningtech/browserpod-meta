#!/bin/sh
# Builds PocketBase for pods
set -eu

BP_GO="$HOME/.local/share/browserpod/go-5.0.0/bin"
if [ ! -x "$BP_GO/go" ]; then
  curl -fsSL https://rt.browserpod.io/5.0.0/go/install.sh | sh
fi
export PATH="$BP_GO:$PATH"
export GOTOOLCHAIN=local

cd "$(dirname "$0")"
mkdir -p build pod

cd pb
go mod tidy
GOOS=linux GOARCH=wasm32 CGO_ENABLED=0 go build \
  -tags no_default_driver,sqlite3_dotlk \
  -o ../build/pocketbase .
cd ..

if command -v sha256sum >/dev/null; then
  sha256sum build/pocketbase | cut -d' ' -f1 > pod/pocketbase.sha
else
  shasum -a 256 build/pocketbase | cut -d' ' -f1 > pod/pocketbase.sha
fi

# Cloudflare caps files: 25MB
rm -f pod/pocketbase.gz.*
gzip -9 -n -c build/pocketbase | split -b 20m - pod/pocketbase.gz.

ls -lh build/pocketbase pod/
