# Event runbook

What the GM does on the day, in order. Keep it short; add steps as the dry run finds them.

## Day before
1. **Confirm which database the live site uses.** The real teams must be on that one.
2. **Check `V2_ENABLED` on Vercel** is what we want, then freeze deploys.
3. **Test one backup import** on a throwaway Upstash database. The one-step import (#83) hasn't run against Upstash yet.
4. **Time the final** on the projector laptop (#20).
5. **Backup laptop:** `npm run build` with `.env.production.local` (same GM key), and check `npm start` works. See README, Deploying.

## Before doors
6. **GM laptop:** open `/gm` and enter the GM key. Plugged in, sleep off: a sleeping laptop stops a run in progress. Keep `/gm` open for the whole event; it runs scrimmages on demand and the final in its own browser.
7. **Projector:** open `/screen` and enter the GM key. Plugged in, sleep off. Keep it open for the whole build; it runs the automatic scrimmage every 15 minutes and shows the final. Open only one `/screen` (a second one skips the scrimmage, but there's no need for it).
8. **Teams:** check the roster on `/gm`, add any late team, click **Print code slips**. Running `scripts/add-teams.ts` again stops at the first team name that already exists.
9. **Download all bots** once, to check the backup works.

## The event
10. **Lessons** (about 20 minutes): click **Lessons**. Teams log in with their slips. Lessons are optional.
11. **Build:** check the minutes box (60 by default), click **Start build**. The projector shows the countdown.
    - `/screen` runs a scrimmage every 15 minutes by itself. **Run a scrimmage now** on `/gm` is optional.
    - **Download all bots** after each scrimmage and copy the file to the backup laptop.
    - **+5 min** if the room needs more time.
12. **Lock:** at 0:00 bots lock by themselves, or click **Lock now** early. Teams with unsaved changes see a warning in the last 5 minutes.
    - **Download all bots** right after the lock: that file holds the final's bots.
    - After the lock, Setup, Lessons, Start build and +5 min ask "This reopens saving..." first. Click Cancel unless you mean to reopen; reopening throws away a final you've run.
13. **Final:** ask the room for a few numbers, type them as the seed, click **Run the final**. It takes a few seconds and the winner stays hidden.
14. **Show the final:** the projector plays one featured game (about 18 minutes) while the leaderboard counts up to 20,000 games. Space pauses, arrows jump hands, 1/2/4 set the speed.
15. **Show results** (its own row, at the bottom of Event) once the show ends. It asks before revealing the podium.
16. **Reset event** only once it's all over. Teams and bots stay.

## If the live site goes down
- On the backup laptop: `npm start`, open `/gm`, click **Import bots** and pick the newest backup file.
- The confirm should start "Replace the ... teams on this laptop". If it says "This is the live site", stop: you're on the wrong machine.
- Teams log in at the laptop's address with the same join codes. The import clears the final and scrimmage, so re-run them there.
- Don't restart the backup laptop: it keeps everything in memory.
