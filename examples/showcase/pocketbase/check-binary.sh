#!/bin/sh
# Refuse a stale pod/ build.
set -eu

cd "$(dirname "$0")"

if [ ! -f pod/pocketbase.gz.aa ] || [ ! -f pod/pocketbase.sha ]; then
  echo "pod/pocketbase.gz.* is missing." >&2
  echo "Run: npm run build-pb" >&2
  exit 1
fi

# Fresh clones reset mtimes.
if [ -n "${CI:-}" ]; then
  exit 0
fi

newer=$(find pb -type f -newer pod/pocketbase.sha -print -quit)

if [ -n "$newer" ]; then
  echo "pod/ is older than $newer" >&2
  echo "Run: npm run build-pb" >&2
  exit 1
fi
