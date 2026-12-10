# Screenshot grids

Every page at the six sizes we check (1280x720, 1366x768, 1440x900, 1512x982, 1920x1080, 1024x768), stitched into one image per page for PRs, plus a line per size saying whether the page scrolls sideways.

```bash
npm run build && V2_ENABLED=true GM_KEY=gm SESSION_SECRET=any-long-string npx next start -p 3200
node audit/screens/shots.mjs pages.json out-dir
```

`pages.json` lists pages: `[{ "name": "screen-build", "url": "http://localhost:3200/screen", "gmKey": "gm", "code": "ABC123", "wait": 2500 }]`. `gmKey` opens GM pages, `code` logs a team in.

Use a production build: headless Chrome never finishes a screenshot of a `next dev` page. It uses the Chrome already installed; nothing to download.
