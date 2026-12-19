// iPhone preview without a Mac: runs the UI with a fake backend (src/lib/dev/mockTauri.ts) in
// Playwright's WebKit with an iPhone profile and saves screenshots.
//   npm run preview:ios [-- library browse ...]   -> preview-out/<device>-<page>.png
//   npm run preview:ios -- --live [page]           -> opens a WebKit window at iPhone 15 size
// Playwright is a global npm package here, so run through NODE_PATH="$(npm root -g)".
import { spawn, execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const { webkit, devices } = require("playwright");

const PORT = 1431;
const args = process.argv.slice(2);
const live = args.includes("--live");
// Pages may be given as "more" or "/more" (Git Bash rewrites a leading "/" into a Windows path).
const given = args.filter((a) => a !== "--live").map((a) => "/" + a.replace(/^.*\/(Git|msys64)\//i, "").replace(/^\/+/, ""));
const pages = given.length ? given : live ? ["/library"] : ["/library", "/updates", "/history", "/browse", "/more"];
const deviceNames = ["iPhone 15", "iPhone SE"];
const out = path.resolve("preview-out");
mkdirSync(out, { recursive: true });

const vite = spawn(`npx vite dev --port ${PORT} --strictPort`, {
  env: { ...process.env, VITE_MOCK_IPC: "1" },
  shell: true,
  stdio: ["ignore", "pipe", "pipe"],
});
vite.stderr.on("data", (d) => process.stderr.write(d));

function stopVite() {
  try {
    if (process.platform === "win32") execSync(`taskkill /pid ${vite.pid} /T /F`, { stdio: "ignore" });
    else vite.kill();
  } catch {
    // already gone
  }
}

let browser;
try {
  // Wait until Vite answers (its banner isn't reliably printed when stdout is a pipe).
  let exited = null;
  vite.on("exit", (code) => (exited = code));
  const deadline = Date.now() + 90_000;
  for (;;) {
    if (exited !== null) throw new Error(`vite exited (${exited})`);
    if (Date.now() > deadline) throw new Error("vite did not start in 90 s");
    try {
      if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.log("vite ready");

  if (live) {
    // A real WebKit window with the iPhone viewport, touch and UA. Close it to stop.
    browser = await webkit.launch({ headless: false });
    const ctx = await browser.newContext({ ...devices["iPhone 15"] });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(`page error: ${e.message}`));
    await page.goto(`http://localhost:${PORT}${pages[0]}`, { waitUntil: "load", timeout: 90_000 });
    console.log("Live preview open (iPhone 15). Close the window to stop.");
    await new Promise((r) => browser.on("disconnected", r));
    browser = null;
  } else {
  browser = await webkit.launch();
  console.log("webkit launched");
  for (const name of deviceNames) {
    const ctx = await browser.newContext({ ...devices[name] });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(`[${name}] page error: ${e.message}`));
    page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && console.log(`[${name}] ${m.type()}: ${m.text()}`));
    for (const p of pages) {
      // The first load compiles the app in Vite, so allow time; "load" (not networkidle: Vite keeps a socket open).
      await page.goto(`http://localhost:${PORT}${p}`, { waitUntil: "load", timeout: 90_000 });
      // The splash holds 0.8 s then fades; wait until it is removed from the page.
      await page.waitForFunction(() => !document.getElementById("splash"), null, { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(400);
      const slug = p.replace(/\W+/g, "_").replace(/^_|_$/g, "") || "root";
      const file = path.join(out, `${name.replace(/\s+/g, "")}-${slug}.png`);
      await page.screenshot({ path: file });
      console.log("saved", file);
    }
    await ctx.close();
  }
  }
} catch (e) {
  console.error("preview failed:", e.message);
  process.exitCode = 1;
} finally {
  await browser?.close();
  stopVite();
}
