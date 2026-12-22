import { BrowserPod } from "@leaningtech/browserpod";

const PB_DIR = "/home/user/pb";
const PB_BIN = `${PB_DIR}/pocketbase`;
const ADMIN_EMAIL = "admin@example.com";
const ADMIN_PASS = "browserpod-demo";
const LOGIN = `Login: ${ADMIN_EMAIL} / ${ADMIN_PASS}`;
const STORAGE_KEY = "pocketbase-demo";
const MARKER = `${PB_DIR}/.build`;
const CHUNK = 4 * 1024 * 1024;

// Built by build.sh
const PART_URLS = Object.entries(
  import.meta.glob("../pod/pocketbase.gz.*", {
    query: "?url",
    import: "default",
    eager: true,
  })
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);
const BUILD_ID = Object.values(
  import.meta.glob("../pod/pocketbase.sha", {
    query: "?raw",
    import: "default",
    eager: true,
  })
)[0]?.trim();

const status = document.querySelector("#status");
const overlay = document.querySelector("#overlay");
const portal = document.querySelector("#portal");
const terminals = document.querySelector("#terminals");
const help = document.querySelector("#help");
const info = document.querySelector("#info");

document.querySelector("#login").textContent = LOGIN;
document.querySelector("#info-login").textContent =
  `${ADMIN_EMAIL} / ${ADMIN_PASS}`;

function toggleTerminals() {
  terminals.classList.toggle("open");
}

let collapseTimer;

function openInfo(autoCollapse) {
  clearTimeout(collapseTimer);
  info.classList.add("open");
  help.classList.add("hidden");
  if (autoCollapse) collapseTimer = setTimeout(closeInfo, 10000);
}

function closeInfo() {
  clearTimeout(collapseTimer);
  info.classList.remove("open");
  help.classList.remove("hidden");
}

help.addEventListener("click", () => openInfo(false));
document.querySelector("#close").addEventListener("click", closeInfo);
info.addEventListener("mouseenter", () => clearTimeout(collapseTimer));

window.addEventListener(
  "keydown",
  (e) => {
    if (e.altKey && e.code === "Digit1") {
      e.preventDefault();
      toggleTerminals();
    } else if (e.key === "Escape" && info.classList.contains("open")) {
      closeInfo();
    }
  },
  true
);

window.addEventListener("message", (e) => {
  if (e.source === portal.contentWindow && e.data === "bp:toggle-terminals") {
    toggleTerminals();
  }
});

function fail(message) {
  status.textContent = message;
  throw new Error(message);
}

const apiKey = import.meta.env.VITE_BP_APIKEY?.trim();
if (!apiKey) fail("Set VITE_BP_APIKEY in .env");

if (!PART_URLS.length || !BUILD_ID) {
  fail("pod/ is empty, run npm run build-pb");
}

let pod;
try {
  pod = await BrowserPod.boot({ apiKey, storageKey: STORAGE_KEY });
} catch (err) {
  console.error(err);
  fail("Couldn't start the pod. Is the demo already open in another tab?");
}
const server = await pod.createDefaultTerminal(
  document.querySelector("#server")
);
const shell = await pod.createDefaultTerminal(
  document.querySelector("#shell")
);

pod.onPortal(({ url }) => {
  status.textContent = "Loading dashboard...";
  const origin = new URL(url).origin;
  portal.addEventListener("load", () => {
    portal.contentWindow.postMessage(
      { type: "bp:login", email: ADMIN_EMAIL, password: ADMIN_PASS },
      origin
    );
  });
  portal.addEventListener(
    "load",
    () => {
      overlay.classList.add("done");
      openInfo(true);
    },
    { once: true }
  );
  portal.src = new URL("/_/", url).href;
});

async function readText(path) {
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

async function writeText(path, text) {
  const file = await pod.createFile(path, "utf-8");
  await file.write(text);
  await file.close();
}

const opts = { terminal: server, cwd: PB_DIR, echo: true };

// Skip if the disk has it
async function installBinary() {
  if ((await readText(MARKER)) === BUILD_ID) return;
  status.textContent = "Downloading PocketBase (first visit only)...";
  const parts = await Promise.all(
    PART_URLS.map(async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url} returned ${res.status}`);
      return res.blob();
    })
  );
  // Gunzip in the page
  const gunzipped = new Blob(parts)
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const data = await new Response(gunzipped).arrayBuffer();

  status.textContent = "Copying PocketBase into the pod...";
  await pod.createDirectory(PB_DIR, { recursive: true });
  const file = await pod.createFile(PB_BIN, "binary");
  for (let i = 0; i < data.byteLength; i += CHUNK) {
    await file.write(data.slice(i, i + CHUNK));
  }
  await file.close();
  await pod.run("chmod", ["+x", PB_BIN], opts);
  await writeText(MARKER, BUILD_ID);
}

try {
  await installBinary();
} catch (err) {
  console.error(err);
  fail("Couldn't install PocketBase. See the console.");
}

await pod.run(PB_BIN, ["superuser", "upsert", ADMIN_EMAIL, ADMIN_PASS], opts);
status.textContent = "Starting PocketBase...";
pod.run(PB_BIN, ["serve", "--dev", "--http=0.0.0.0:8090"], opts);

pod.run("bash", [], { terminal: shell, cwd: PB_DIR });
