// End-to-end in Chromium: login, build, save, test run, teammate banner, lock, final, projector.
const { chromium } = require("playwright");
const B = "http://localhost:3100";
const GM = { "x-gm-key": "testgm", "content-type": "application/json" };
const [code1, code2] = JSON.parse(process.argv[2]);
const out = [];
const check = (name, ok, detail = "") => out.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
const gm = (type, extra = {}) => fetch(`${B}/api/gm/event`, { method: "POST", headers: GM, body: JSON.stringify({ type, ...extra }) });

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (page, who) => {
    page.on("pageerror", (e) => errors.push(`${who} pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`${who} console: ${m.text()}`); });
  };
  await gm("startBuild", { minutes: 30 });

  const a = await (await browser.newContext()).newPage(); watch(a, "teamA");
  await a.goto(B);
  await a.fill("#code", code1);
  await a.keyboard.press("Enter");
  await a.waitForURL(/\/build/, { timeout: 15000 });
  check("team logs in through the page and lands on /build", a.url().endsWith("/build"));

  await a.getByRole("radio", { name: /Picky/ }).click();
  await a.getByRole("button", { name: "Save", exact: true }).click();
  await a.getByText(/Saved v\d+/).waitFor({ timeout: 10000 });
  check("changing the style and saving shows a saved version", true);

  const t0 = Date.now();
  await a.getByRole("button", { name: /Run \d+ games/ }).click();
  await a.getByText("Coach notes").waitFor({ timeout: 60000 });
  check("a test run finishes in the browser worker and shows coach notes", true, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await a.screenshot({ path: "./build.png", fullPage: true });

  const b = await (await browser.newContext()).newPage(); watch(b, "teamA-laptop2");
  await b.goto(B); await b.fill("#code", code1); await b.keyboard.press("Enter"); await b.waitForURL(/\/build/);
  await b.getByRole("radio", { name: /Loose/ }).click();
  await b.getByRole("button", { name: "Save", exact: true }).click();
  await b.getByText(/Saved v\d+/).waitFor();
  const banner = await a.getByText(/Your teammate saved/).waitFor({ timeout: 20000 }).then(() => true, () => false);
  check("the other laptop gets the 'your teammate saved' banner within 20 s", banner);

  const c = await (await browser.newContext()).newPage(); watch(c, "teamB");
  await c.goto(B); await c.fill("#code", code2); await c.keyboard.press("Enter"); await c.waitForURL(/\/build/);
  await c.getByRole("radio", { name: /Loose/ }).click();
  await c.getByRole("button", { name: "Save", exact: true }).click();
  await c.getByText(/Saved v\d+/).waitFor();

  await gm("lock");
  await a.waitForTimeout(6000);
  const saveDisabled = await a.getByRole("button", { name: "Save", exact: true }).isDisabled();
  check("after the lock the builder's Save button is disabled", saveDisabled);

  const g = await (await browser.newContext()).newPage(); watch(g, "gm");
  await g.goto(`${B}/gm`); await g.fill("#gm-key", "testgm"); await g.keyboard.press("Enter");
  await g.locator("#seed").waitFor({ timeout: 15000 });
  await g.fill("#seed", "4-17-22");
  const f0 = Date.now();
  await g.locator("#seed").locator("xpath=following-sibling::button").click();
  const finalOk = await (async () => { for (let i = 0; i < 120; i++) { const e = await (await fetch(`${B}/api/event`)).json(); if (e.finalReady) return true; await g.waitForTimeout(1000); } return false; })();
  check("the GM page runs the final and uploads it", finalOk, `${((Date.now() - f0) / 1000).toFixed(1)} s with this machine's cores`);
  await gm("phase", { phase: "final" });

  const s = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); watch(s, "screen");
  await s.goto(`${B}/screen`);
  const keyBox = await s.locator("#gm-key").count();
  if (keyBox) { await s.fill("#gm-key", "testgm"); await s.keyboard.press("Enter"); }
  await s.waitForTimeout(8000);
  await s.screenshot({ path: "./screen.png" });
  const bodyText = await s.locator("body").innerText();
  check("the projector shows the final", /hand|Hand|pot|Pot/.test(bodyText), bodyText.slice(0, 80).replace(/\s+/g, " "));

  check("no page errors or console errors anywhere", errors.length === 0, errors.slice(0, 5).join(" | "));
  await gm("reset");
  await browser.close();
  console.log(out.join("\n"));
})().catch(async (e) => { console.log(out.join("\n")); console.log("CRASH", e.message.split("\n")[0]); await gm("reset"); process.exit(1); });
