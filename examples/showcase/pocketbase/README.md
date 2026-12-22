# PocketBase in BrowserPod

Runs [PocketBase](https://pocketbase.io) v0.40.6, the open source backend in a
single Go binary, inside a browser tab. PocketBase is built unmodified for
`GOOS=linux GOARCH=wasm32` with the BrowserPod Go toolchain and served from a
Pod. Its dashboard is shown in the page through a BrowserPod Portal.

Every visitor gets a private, persistent instance with file uploads, realtime
updates and the full admin dashboard. Nothing runs on a server.

## Running it

```sh
npm install
cp .env.example .env.local     # add your API key
npm run build-pb               # builds PocketBase
npm run dev
```

`build-pb` installs the BrowserPod Go 5.0.0 toolchain on first use, into
`~/.local/share/browserpod/go-5.0.0`, and writes its output into `pod/`.

Log in to the dashboard with `admin@example.com` / `browserpod-demo`. The page
fills the form in for you. Option + 1 shows and hides two terminals, one with
the server's output and one with bash in PocketBase's folder.

## Deploying

Cloudflare Pages settings, all set in the dashboard.

- Root directory `examples/showcase/pocketbase`
- Build command `npm run build`
- Output directory `dist`
- `VITE_BP_APIKEY` as a build secret, since Vite inlines it into the bundle

The key's allowed origins in the BrowserPod console need the Pages domain
added, or Portals will not open.

`build` does not compile PocketBase. `pod/` is committed, so a deploy needs no
Go toolchain. `check-binary.sh` runs before every build and fails if `pod/` is
missing, or locally if anything under `pb/` is newer than it. When `CI` is set,
as on Cloudflare Pages, it only checks that `pod/` exists.

`public/_headers` carries the cross origin isolation headers for Cloudflare
Pages. The `server` and `preview` blocks in `vite.config.js` only cover local
runs.

## How the binary ships

The binary is about 55 MB, and Cloudflare Pages caps a file at 25 MB.
`build.sh` gzips it to about 15 MB and splits the result into 20 MB pieces
named `pod/pocketbase.gz.aa`, `.ab` and so on, so it keeps working if the
binary grows. It also writes the binary's SHA-256 to `pod/pocketbase.sha`.

The page loads the pieces with `import.meta.glob`, joins them, gunzips them
with the browser's `DecompressionStream` and writes the result into the Pod in
4 MB chunks. Gunzipping in the page is far faster than inside the Pod.

The Pod boots with a `storageKey`, so its disk persists between visits. After
installing, the page writes the SHA-256 to `/home/user/pb/.build`. On the next
visit a matching marker skips the download entirely, and a new build replaces
the binary once.

A `storageKey` can only be booted in one tab at a time, so a second tab shows
an error rather than starting.

## What the build needed

PocketBase itself is unchanged. `pb/main.go` is a small `main` package around
it, and `build.sh` passes two build tags.

**A pure Go SQLite driver.** PocketBase's default driver, `modernc.org/sqlite`,
has no code for `linux/wasm32` and fails on `modernc.org/libc`. The
`no_default_driver` tag removes it, and `main.go` passes a `DBConnect` that
opens `github.com/ncruces/go-sqlite3` with PocketBase's usual pragmas.

**Dot file locking.** On Linux the ncruces driver uses OFD locks and shared
memory through `mmap`, which give `disk I/O error` in the Pod. The
`sqlite3_dotlk` tag switches it to dot file locks and keeps the WAL index in
process memory.

**Framing.** PocketBase sends `X-Frame-Options: SAMEORIGIN` on every response
and `frame-ancestors 'none'` on the dashboard. The Portal URL is a different
origin from the page, so `allowFraming` removes the first and sets
`frame-ancestors *`.

**A small dashboard script.** Keystrokes inside a cross origin iframe never
reach the page, so `injectToggle` adds a script to the dashboard's HTML that
forwards Option + 1 to the page with `postMessage`. It also accepts the login
from the page and fills in the form. To edit the HTML it strips
`Accept-Encoding` from the request, so the response arrives uncompressed.

## On boot

1. Boot the Pod with the API key and `storageKey`.
2. Install the binary if the marker does not match.
3. `pocketbase superuser upsert` creates or resets the demo login.
4. `pocketbase serve --dev --http=0.0.0.0:8090` starts the server. `--dev`
   prints every SQL statement, so the server terminal shows changes live.
5. bash starts in `/home/user/pb`.
6. The Portal for port 8090 opens the dashboard at `/_/` in the iframe.

## Versions

`@leaningtech/browserpod` is pinned to 5.0.0 to match the `go-5.0.0`
toolchain in `build.sh`. Bump them together.
