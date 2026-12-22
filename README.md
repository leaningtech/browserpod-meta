<p align="center">
  <a href="https://browserpod.io">BrowserPod.io</a>
  &nbsp;•&nbsp;
  <a href="https://browserpod.io/docs">Docs</a>
  &nbsp;•&nbsp;
  <a href="https://browsercode.io">Try it on BrowserCode</a>
  &nbsp;•&nbsp;
  <a href="https://discord.leaningtech.com">Discord</a>
</p>

<h3 align="center">
  <img alt="BrowserPod" width="96" src="assets/browserpod-dark.png">
  <br>
  BrowserPod
  <br><br>
  The microVM that runs in the browser
</h3>

<p align="center">
  <a href="https://discord.leaningtech.com"><img alt="Discord server" src="https://img.shields.io/discord/988743885121548329?color=%237289DA&logo=discord&logoColor=ffffff"></a>
  <a href="https://github.com/leaningtech/browserpod-meta/issues"><img alt="GitHub Issues" src="https://img.shields.io/github/issues/leaningtech/browserpod-meta.svg"></a>
  <a href="https://npm.im/@leaningtech/browserpod"><img alt="npm" src="https://img.shields.io/npm/v/@leaningtech/browserpod"></a>
</p>

Linux-like microVM that runs in the browser with near-instant starts: Node.js, npm, git, bash, Go and Rust. No API key.

## Try it in one file

In an empty folder, install the package:

```sh
npm install @leaningtech/browserpod
```

Save this next to it as `index.html`:

```html
<!doctype html>
<style>
  body { font-family: system-ui, sans-serif; max-width: 720px; margin: 2rem auto; }
  #console { height: 240px; padding: 8px; background: #000; border-radius: 8px; }
</style>
<div id="console"></div>
<p>Powered by <a href="https://browserpod.io">BrowserPod</a></p>
<script type="module">
  import { BrowserPod } from "./node_modules/@leaningtech/browserpod/index.js";

  const pod = await BrowserPod.boot({});
  const terminal = await pod.createDefaultTerminal(document.querySelector("#console"));
  await pod.run("node", ["-v"], { terminal });
  await pod.run("git", ["--version"], { terminal });
</script>
```

Serve the folder with the [cross-origin isolation](#cross-origin-isolation) headers, then open http://localhost:8000:

```sh
npx local-web-server --cors.opener-policy same-origin --cors.embedder-policy require-corp
```

The page boots a pod (BrowserPod's microVM) in the browser tab, connects a terminal and runs `node -v` and `git --version` inside it. No API key or account needed.

## When to use it

- Run AI coding CLIs (Claude Code, Codex, Pi) in the browser without modification
- Sandbox untrusted and AI-generated code in the user's browser, not on your servers
- Embed server-side processes (Node.js, git, bash, Go binaries, Rust CLIs) client-side in a web app
- Interactive documentation and playgrounds

## Limits

- The page must be [cross-origin isolated](#cross-origin-isolation) (COOP/COEP headers).
- Without a key, the pod reaches the network through the page's `fetch()`: only origins that allow CORS. Portals, TCP and access without CORS limits need [BrowserPod Edge](#add-browserpod-edge).
- npm packages that ship native binaries need their Wasm builds ([Native binaries](#native-binaries)).
- Chromium-based browsers give the best results; Firefox and Safari work [with some limitations](#browser).

## For coding agents

[`AGENTS.md`](AGENTS.md) · [BrowserPod skill](https://browserpod.io/skills/browserpod/SKILL.md) · [Docs as Markdown (llms.txt)](https://browserpod.io/docs/llms.txt) · [BrowserPod for AI agents](https://browserpod.io/solutions/ai-agents)

## What is BrowserPod?

BrowserPod is a microVM that runs in the browser.

A Pod boots a Linux-like kernel in WebAssembly, with a small footprint and on-demand loading. It provides multiple language runtimes, including Node.js, Go, Python and Rust, and extensive tools including git, bash, npm and pnpm. Pods run on the end user's browser, with zero latency, near-instant boot, and zero compute costs.

**New in BrowserPod 5.0:** BrowserPod now supports Go, see [Installing the Go toolchain](https://browserpod.io/docs/guides/installing-go-toolchain).

**New in BrowserPod 4.0:** BrowserPod is free to use for any purpose, under the BrowserPod Community Licence. Unlimited and unmetered. When a pod needs the internet (a public URL, npm, GitHub), you can connect it to **BrowserPod Edge**, a complete networking layer, or provide a custom network backend.

Developers use BrowserPod to **sandbox untrusted and AI-generated code** in the browser, build web applications that **embed server-side processes client-side**, **create interactive documentation and playgrounds** and **run AI coding CLIs in-browser** without modification (e.g., Claude Code, Codex).

<p align="center">
  <b>Built with:</b>&nbsp;&nbsp;
  <img src="assets/icons/WebAssembly.svg" alt="Wasm" title="Wasm" height="30">
</p>

<p align="center">
  <b>Runtimes:</b>&nbsp;&nbsp;
  <img src="assets/icons/NodeJS-Dark.svg" alt="Node.js" title="Node.js" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Rust.svg" alt="Rust" title="Rust" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Python-Dark.svg" alt="Python (preview)" title="Python (preview)" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/GoLang.svg" alt="Go" title="Go" height="30">
</p>

<p align="center">
  <b>Supported frameworks:</b>&nbsp;&nbsp;
  <img src="assets/icons/React-Dark.svg" alt="React" title="React" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/NextJS-Dark.svg" alt="Next.js" title="Next.js" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/VueJS-Dark.svg" alt="Vue.js" title="Vue.js" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/NuxtJS-Dark.svg" alt="Nuxt.js" title="Nuxt.js" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Angular-Dark.svg" alt="Angular" title="Angular" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Svelte.svg" alt="Svelte" title="Svelte" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/ExpressJS-Dark.svg" alt="Express.js" title="Express.js" height="30">
</p>

<p align="center">
  <b>Supported tools:</b>&nbsp;&nbsp;
  <img src="assets/icons/Npm-Dark.svg" alt="npm" title="npm" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Vite-Dark.svg" alt="Vite" title="Vite" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/TailwindCSS-Dark.svg" alt="tailwind" title="tailwind" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Yarn-Dark.svg" alt="yarn" title="yarn" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/jj-logo.svg" alt="jj" title="jj" height="30">
  &nbsp;&nbsp;
  <img src="assets/icons/Git.svg" alt="Git" title="Git" height="30">
</p>

<br>

## Features
| Feature | Description |
| --- | --- |
| **Kernel** | BrowserPod's in-browser kernel exposes a comprehensive Linux-compatible syscall interface rather than a limited JavaScript shim. |
| **WebAssembly executables** | BrowserPod runs full, unmodified WebAssembly builds of native tools and runtimes, running them directly in the users' browser. |
| **Local execution** | Code runs on the user's device: zero latency between an agent and its code, and no compute cost to you. |
| **Runtimes** | In-browser runtimes for Node.js, Rust and Go, with Python in preview. |
| **Sandbox** | BrowserPod runs directly in the browser, inheriting its security boundary. |
| **Filesystem** | A block-based streaming virtual filesystem provides images on demand, and any file changes stay local to the browser session using either IndexedDB or the Origin Private File System (OPFS). |
| **Fidelity** | The full Node.js runtime is shipped, and supports most frameworks and tools (including React, Angular, Next.js, Express.js and Vite), with Wasm overrides for native dependencies (see [Native binaries](#native-binaries)). Rust CLI tools work unmodified, including jj, ripgrep and Codex. |
| **Networking** | Pods can reach the network through the page's `fetch()`: HTTP, HTTPS and WebSocket to origins that allow CORS (`BrowserPod.opinionatedFetch` works also with npm registry). [BrowserPod Edge](#add-browserpod-edge) adds Portals, TCP connections and outbound HTTP access without CORS limits, under an allowlist. Custom allowlists come with Edge Pro. |
| **Portals** | Ports that open in BrowserPod can be shared via a temporary private URL. This secure URL routes external traffic directly to the service running in the browser, enabling live previews and collaboration without any backend servers. Portals are part of [BrowserPod Edge](#add-browserpod-edge). |
| **Tools** | BrowserPod provides a wide range of developer tools and frameworks, including bash, git and ripgrep, plus pnpm and npm for Node.js. |
| **Multithreading** | Web workers enable true multithreading for complex, multi-process workloads. |
| **Terminal** | To connect a process's I/O, pass it a `Terminal`, an in-browser pseudo-terminal handle created via `createDefaultTerminal` or `createCustomTerminal`. BrowserPod uses xterm.js by default, but also supports other Wasm-compatible pseudo-terminals (e.g., ghosttyweb). |

<br>

## Getting started

### Quickstart

```
npm create browserpod-quickstart
```

Pick a template:

| Template | What it runs |
|---|---|
| `vite-basic` | Node.js REPL |
| `bash` | Bash terminal |
| `vite-web` | Express server with a live preview (uses Portals) |

No API key is needed. To enable [Portals](https://browserpod.io/docs/understanding-browserpod/portals), which let you preview and share services running inside your pod, create a free BrowserPod Edge key at [console.browserpod.io](https://console.browserpod.io) and paste it after choosing a template. You can also add `VITE_BP_APIKEY` to the project's `.env` later.

### npm

```
npm install @leaningtech/browserpod
```

### yarn

```
yarn add @leaningtech/browserpod
```

### Boot a pod

```js
import { BrowserPod } from "@leaningtech/browserpod";

const pod = await BrowserPod.boot({
  network: await BrowserPod.createFetchNetwork({ fetch: BrowserPod.opinionatedFetch }),
});
const terminal = await pod.createDefaultTerminal(document.querySelector("#console"));
await pod.run("bash", [], { terminal });
```

The page must be [cross-origin isolated](#cross-origin-isolation).

### Add BrowserPod Edge

When a pod needs Portals, TCP, or outbound access without CORS limits, boot it on an Edge network with a key from [console.browserpod.io](https://console.browserpod.io):

```js
const pod = await BrowserPod.boot({
  network: await BrowserPod.createEdgeNetwork({ apiKey }),
});
pod.onPortal(({ url, port }) => console.log(`Port ${port} is live at ${url}`));
```

Edge has a free monthly allowance; see [pricing](https://browserpod.io/pricing).

- **[Read our detailed getting started guide](https://browserpod.io/docs/getting-started/quickstart)**

## Runtimes

BrowserPod supports Node.js, Rust and Go, with Python in preview; Ruby coming soon.

| Runtime  | Availability | Since |
| ------------- | :------------- | :------------- |
| Node.js | Live 🟢 | browserpod-1.0 |
| Rust | Live 🟢 | browserpod-3.0 |
| Go | Live 🟢 | browserpod-5.0 |
| Python | Preview 🟠 | — |
| Ruby | Planned ⚪ | — |

## Considerations

### Browser

Chromium-based browsers (Chrome, Edge) give the best results. Firefox and Safari work with some limitations, and memory-heavy workloads may fail in mobile devices.

### Native binaries

BrowserPod runs Node.js in a Wasm environment. Packages that ship native binaries for specific CPU architectures will not run unless they provide a Wasm build.

Many popular build tools publish an official Wasm version alongside the native one. You can tell your package manager to install the Wasm version instead, anywhere in your dependency tree, without changing your own code.

#### Common Wasm overrides

| Native package | Replace with | What it does |
| --- | --- | --- |
| `esbuild` | `npm:esbuild-wasm@*` | Bundler used by Vite and many dev servers |
| `rollup` | `npm:@rollup/wasm-node@*` | Bundler used by Vite for production builds |
| `@parcel/watcher` | `npm:@parcel/watcher-wasm@*` | Watches files for changes during development |

Add them under `overrides` in your `package.json`:

```json
{
  "overrides": {
    "esbuild": "npm:esbuild-wasm@*",
    "rollup": "npm:@rollup/wasm-node@*",
    "@parcel/watcher": "npm:@parcel/watcher-wasm@*"
  }
}
```

If you use Yarn, the field is called `resolutions` instead of `overrides`. The contents are the same.

#### Framework-specific packages

Some frameworks ship their Wasm build as a separate package that you add as a normal dependency, rather than as an override:

| Package | Needed for |
| --- | --- |
| `@next/swc-wasm-nodejs` | Wasm build of the SWC compiler used by Next.js |
| `@oxc-minify/binding-wasm32-wasi` | Minifier for Nuxt and other Oxc-based toolchains |
| `@oxc-parser/binding-wasm32-wasi` | Parser for Nuxt and other Oxc-based toolchains |
| `@oxc-transform/binding-wasm32-wasi` | Transformer for Nuxt and other Oxc-based toolchains |

### Cross-origin isolation

BrowserPod uses `SharedArrayBuffer`, which means it can only run on cross-origin isolated pages.

To enable **cross-origin isolation**, your page must send both of these headers:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

- **[Learn more about cross-origin isolation](https://browserpod.io/docs/understanding-browserpod/cross-origin-isolation)**

## Resources

- **[Documentation](https://browserpod.io/docs)**: Complete guides, tutorials, and API reference
- **[BrowserCode](https://browsercode.io)**: Try BrowserPod in your browser, with nothing to install
- **For coding agents**: [`AGENTS.md`](AGENTS.md), the [BrowserPod skill](https://browserpod.io/skills/browserpod/SKILL.md) and [the docs as Markdown](https://browserpod.io/docs/llms.txt)
- **[Showcase](https://browserpod.io/showcase/)**: Community projects built on BrowserPod
- **[Discord Community](https://discord.leaningtech.com)**: Get help and share your projects
- **[GitHub Issues](https://github.com/leaningtech/browserpod-meta/issues)**: Report bugs and request features
- **[Yarn 6 playground](https://v6.yarnpkg.com/playground)**: Yarn 6 runs on BrowserPod in its official playground. 

<br>

## Licensing

BrowserPod is **free for any use, with attribution** — personal, commercial and production — under the [BrowserPod Community Licence](https://browserpod.io/license) ([`LICENSE.txt`](LICENSE.txt)).

- **Credit BrowserPod:** show "Powered by BrowserPod" with a link to [browserpod.io](https://browserpod.io) where your pods run; headless tools and agents credit it in their docs or README. [Edge Pro](https://browserpod.io/pricing) includes the Community Licence without attribution.
- **Load the runtime from our CDN.** Self-hosting, vendoring and redistribution (OEM) need an [Enterprise Licence](https://browserpod.io/contact/).
- **No call-home:** the runtime only downloads its own files and disk data. See the [Runtime Privacy Policy](https://browserpod.io/runtime-privacy).
- **Networking is optional:** [BrowserPod Edge](https://browserpod.io/pricing) (Portals, outbound networking, TCP) has its own [Terms](https://browserpod.io/terms) and [Pricing Policy](https://browserpod.io/pricing-policy), with a free monthly allowance.

Previous licence and policy versions are kept at [browserpod.io/legal](https://browserpod.io/legal).
