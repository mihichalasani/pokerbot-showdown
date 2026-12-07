const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: Number(process.argv[2] ?? 1600), height: Number(process.argv[3] ?? 900) } })).newPage();
  await p.goto("http://localhost:3100/screen");
  if (await p.locator("#gm-key").count()) { await p.fill("#gm-key", "testgm"); await p.keyboard.press("Enter"); }
  await p.waitForTimeout(9000);
  await p.screenshot({ path: process.argv[4] ?? "./screen10.png" });
  await b.close();
})();
