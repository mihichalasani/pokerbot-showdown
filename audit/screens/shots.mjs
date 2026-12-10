// Screenshot grids for PRs: every page at the six screen sizes Jerome asked for, in one image per page,
// plus a check that nothing scrolls sideways. Uses a headless Chrome (cdp.mjs), nothing to install.
// Run: node audit/screens/shots.mjs pages.json out-dir
// pages.json: [{ "name": "screen-build", "url": "http://localhost:3200/screen", "gmKey": "gm", "code": "ABC123", "wait": 2500 }]
// Optional: "before" (JavaScript run in the page, like clicking a button), "settle" (ms to wait after it)
// "scrollTo" (a CSS selector scrolled to the top of the window before the shot) and "media" ("print"
// shows the page as it prints).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./cdp.mjs";

// lib/client/useGmKey.ts keeps the GM key in session storage under "pbs_gm_key".

export const SIZES = [[1280, 720], [1366, 768], [1440, 900], [1512, 982], [1920, 1080], [1024, 768]];
const [pagesFile, outArg] = process.argv.slice(2);
const outDir = resolve(outArg);
const pages = JSON.parse(readFileSync(pagesFile, "utf8"));
mkdirSync(outDir, { recursive: true });

const browser = await launch();
process.on("unhandledRejection", (error) => { console.error(error.message); browser.close(); process.exit(1); });
const { send, evaluate } = browser;
await send("Page.enable");
// Headless Chrome can stop painting a tab it thinks is hidden; keep this one in front and focused.
await send("Page.bringToFront");
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
const report = [];

for (const page of pages) {
  const origin = new URL(page.url).origin;
  await send("Page.navigate", { url: origin + "/api/event" });
  await new Promise((resolve) => setTimeout(resolve, 400));
  if (page.gmKey) await evaluate(`sessionStorage.setItem("pbs_gm_key", ${JSON.stringify(page.gmKey)})`);
  if (page.code) await evaluate(`fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: ${JSON.stringify(page.code)} }) }).then((r) => r.status)`);
  const shots = [];
  for (const [width, height] of SIZES) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { media: page.media ?? "" });
    await send("Page.navigate", { url: page.url });
    await new Promise((resolve) => setTimeout(resolve, page.wait ?? 2500));
    if (page.before) await evaluate(page.before);
    if (page.settle) await new Promise((resolve) => setTimeout(resolve, page.settle));
    if (page.scrollTo) await evaluate(`document.querySelector(${JSON.stringify(page.scrollTo)})?.scrollIntoView({ block: "start" })`);
    if (page.scrollTo) await new Promise((resolve) => setTimeout(resolve, 300));
    const sideways = await evaluate("document.documentElement.scrollWidth - window.innerWidth");
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
    shots.push({ width, height, data, sideways });
    console.error(`shot ${page.name} ${width}x${height}`);
    report.push(`${page.name} ${width}x${height}: ${sideways > 0 ? `SCROLLS SIDEWAYS by ${sideways}px` : "fits"}`);
  }
  const cells = shots.map((shot) => `<figure><img src="data:image/jpeg;base64,${shot.data}" style="width:${shot.width / 2}px;height:${shot.height / 2}px"><figcaption>${shot.width}x${shot.height}${shot.sideways > 0 ? " · scrolls sideways" : ""}</figcaption></figure>`).join("");
  const html = `<html><body style="margin:0;padding:16px;background:#e9e9ef;font:600 16px sans-serif"><h2 style="margin:0 0 12px">${page.name}</h2><div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;width:${1920 / 2 + 1512 / 2 + 32}px">${cells}</div><style>figure{margin:0}img{display:block;border:1px solid #999}figcaption{padding-top:4px}</style></body></html>`;
  const gridFile = join(outDir, `${page.name}.html`);
  writeFileSync(gridFile, html);
  await send("Emulation.setDeviceMetricsOverride", { width: 1920 / 2 + 1512 / 2 + 64, height: 800, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "file://" + gridFile });
  await new Promise((resolve) => setTimeout(resolve, 600));
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 82, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1920 / 2 + 1512 / 2 + 64, height: await evaluate("document.body.scrollHeight"), scale: 1 } });
  writeFileSync(join(outDir, `${page.name}.jpg`), Buffer.from(data, "base64"));
}
browser.close();
console.log(report.join("\n"));
