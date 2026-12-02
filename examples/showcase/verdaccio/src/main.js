import { BrowserPod } from '@leaningtech/browserpod'
import configYaml from '../pod/config.yaml?raw'
import runScript from '../pod/run.mjs?raw'
import setupScript from '../pod/setup.sh?raw'
import startScript from '../pod/start.sh?raw'

const HOME = "/home/user";
const APP_DIR = `${HOME}/verdaccio`;
const PORT = 4873;
const START_TIMEOUT_MS = 120000;
const MAX_LOG_CHARS = 200000;
// Built by build-verdaccio.sh
const PART_URLS = Object.entries(import.meta.glob('../pod/verdaccio.tgz.*', {query:'?url', import:'default', eager:true}))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);
const BUILD_ID = PART_URLS.join(" ");
const MARKER = `${APP_DIR}/.prebuilt`;
const CHUNK = 4 * 1024 * 1024;

const $ = (id) => document.getElementById(id);
const loadingEl = $("loading");
const stepEl = $("step");
const detailEl = $("detail");
const appEl = $("app");
const logsEl = $("logs");

function setStep(step, detail) {
  stepEl.textContent = step;
  if (detail !== undefined) detailEl.textContent = detail;
}

function showError(message) {
  loadingEl.hidden = false;
  loadingEl.classList.add("error");
  $("spinner").hidden = true;
  appEl.hidden = true;
  setStep(message, "The logs below show what happened.");
  setLogsOpen(true);
}

function setLogsOpen(open) {
  logsEl.hidden = !open;
  if (open) logsEl.scrollTop = logsEl.scrollHeight;
}

// Collect process output
let logText = "";
const decoder = new TextDecoder();
const ANSI = /\x1b\[[0-9;?]*[ -\/]*[@-~]|\x1b\][^\x07]*\x07|\r/g;
function appendLog(text) {
  logText = (logText + text.replace(ANSI, "")).slice(-MAX_LOG_CHARS);
  const atBottom = logsEl.scrollTop + logsEl.clientHeight >= logsEl.scrollHeight - 4;
  logsEl.textContent = logText;
  if (atBottom) logsEl.scrollTop = logsEl.scrollHeight;
}
function onOutput(buf) {
  const view = ArrayBuffer.isView(buf)
    ? new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
    : new Uint8Array(buf);
  appendLog(decoder.decode(view.slice(), {stream:true}));
}

// Boot the pod, key from .env
setStep("Starting BrowserPod");
const pod = await BrowserPod.boot({
  apiKey:import.meta.env.VITE_BP_APIKEY,
  storageKey:"verdaccio"
});

async function readFile(path) {
  let file;
  try {
    file = await pod.openFile(path, "utf-8");
  } catch {
    return "";
  }
  try {
    return await file.read(await file.getSize());
  } finally {
    await file.close();
  }
}

// Unpack the prebuilt tarball
async function installPrebuilt() {
  if (await readFile(MARKER) === BUILD_ID) return false;
  setStep("Installing Verdaccio", "First visit only.");
  const parts = await Promise.all(PART_URLS.map(async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} returned ${res.status}`);
    return res.blob();
  }));
  // Gunzip in the page, not the pod
  const gunzipped = new Blob(parts).stream().pipeThrough(new DecompressionStream("gzip"));
  const data = await new Response(gunzipped).arrayBuffer();
  const tar = `${HOME}/verdaccio.tar`;
  const file = await pod.createFile(tar, "binary");
  for (let i = 0; i < data.byteLength; i += CHUNK) await file.write(data.slice(i, i + CHUNK));
  await file.close();
  const unpack = `rm -rf ${APP_DIR}/node_modules && tar xf ${tar} -C ${APP_DIR} && rm ${tar} && printf '%s' '${BUILD_ID}' > ${MARKER}`;
  await pod.run("bash", ["-c", unpack], {terminal, cwd:HOME});
  if (await readFile(MARKER) !== BUILD_ID) throw new Error("unpacking did not finish");
  return true;
}

async function writeFile(path, text) {
  const file = await pod.createFile(path, "utf-8");
  await file.write(text);
  await file.close();
}

// Show Verdaccio when it's up
let ready = false;
pod.onPortal(async ({url, port}) => {
  if (port !== PORT) return;
  ready = true;
  // Asset URLs depend on it
  try {
    await writeFile(`${APP_DIR}/public-url`, url);
  } catch (err) {
    console.error(err);
  }
  loadingEl.hidden = true;
  appEl.src = url;
  appEl.hidden = false;
});

// Copy helpers into the pod
await pod.createDirectory(APP_DIR, {recursive:true});
await writeFile(`${APP_DIR}/config.default.yaml`, configYaml);
await writeFile(`${APP_DIR}/run.mjs`, runScript);
await writeFile(`${APP_DIR}/public-url`, "");
await writeFile(`${APP_DIR}/frame-origin`, location.origin);
await writeFile(`${HOME}/setup.sh`, setupScript);
await writeFile(`${HOME}/start.sh`, startScript);

const terminal = await pod.createCustomTerminal({cols:160, rows:50, onOutput});

// Install Verdaccio if needed
setStep("Checking Verdaccio", "This page runs the registry, so keep it open while you use it.");
// setup.sh installs on failure
try {
  await installPrebuilt();
} catch (err) {
  console.error("[prebuilt]", err);
}
const installWatch = setInterval(() => {
  if (logText.includes("Installing Verdaccio")) {
    setStep("Installing Verdaccio", "First run only, this takes a minute or two.");
    clearInterval(installWatch);
  }
}, 250);
await pod.run("bash", [`${HOME}/setup.sh`], {terminal, cwd:HOME});
clearInterval(installWatch);

if (!logText.includes("SETUP_DONE")) {
  showError("Installing Verdaccio failed");
} else {
  // Start Verdaccio
  setStep("Starting Verdaccio", "This page runs the registry, so keep it open while you use it.");
  Promise.resolve(pod.run("bash", [`${HOME}/start.sh`], {terminal, cwd:HOME}))
    .then(() => showError("Verdaccio stopped"))
    .catch((err) => {
      console.error(err);
      showError("Verdaccio stopped");
    });
  setTimeout(() => {
    if (!ready) showError("Verdaccio didn't start");
  }, START_TIMEOUT_MS);
}
