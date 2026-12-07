# Audit tools

Drop this `audit/` folder in the repo root. Everything imports the app's real code from `../../lib`.
Run from the repo root after `npm install`.

## Engine cross-check against PokerKit
pip install pokerkit
npx tsx audit/crosscheck/export_clean.ts 30000 audit/crosscheck/clean.json clean   # hands with no forced all-ins
python3 audit/crosscheck/replay_clean.py audit/crosscheck/clean.json           # expect only odd-chip differences
npx tsx audit/crosscheck/export.ts 20000 audit/crosscheck/hands.json            # all hands: differences are the 3 documented rule choices
python3 audit/crosscheck/replay.py audit/crosscheck/hands.json

## Simulation experiments (each takes 1-5 minutes)
npx tsx audit/analysis/noise.ts        # how much one 100-game test run swings
npx tsx audit/analysis/signal.ts       # one test run vs 2,000-game truth for 12 settings
npx tsx audit/analysis/stability.ts room-seed-1   # does the final pick the same winner? try several seeds
npx tsx audit/analysis/rules.ts        # does the default if/then rule matter?

## API and browser checks (against a running app)
SESSION_SECRET=any-long-string GM_KEY=testgm npm run build && SESSION_SECRET=any-long-string GM_KEY=testgm npx next start -p 3100
node audit/e2e/api.mjs                       # prints PASS/FAIL lines and the 3 join codes it created
npm i -D playwright && npx playwright install chromium
node audit/e2e/browser.cjs '["CODE1","CODE2"]'   # use two codes from api.mjs
npx tsx audit/e2e/final10.ts && node audit/e2e/shot.cjs 1280 720 screen10.png   # 10-seat projector screenshot
These reset the event and create or delete teams. Never point them at the live site.
