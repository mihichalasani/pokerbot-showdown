"use client";

import { useHost } from "@/components/screen/bits";
import { useAutoScrimmage } from "@/components/screen/useAutoScrimmage";
import { clock, type useEvent } from "@/lib/client/useEvent";
import { SCRIMMAGE_GAMES } from "@/lib/sim/formats";
import { scrimmageRates } from "@/lib/sim/scrimmageRates";
import { ARCADE } from "../arcade";
import { SnackSprite } from "../SnackSprite";
import { ArcadeBar, ArcadePanel, ArcadeScreen } from "./arcadeBits";

type Ev = ReturnType<typeof useEvent>;
const ROWS_SHOWN = 9;

/** Build time, arcade style: the countdown and the latest scrimmage. Same words and numbers as BuildView. */
export function SnackBuildView({ ev, headers }: { ev: Ev; headers: Record<string, string> }) {
  const host = useHost();
  const { data, now } = ev;
  const { running, done, total, nextAt, endsAt } = useAutoScrimmage(ev, headers);
  const scrimmage = data?.scrimmage;
  const looks = new Map((data?.teams ?? []).map((team) => [team.id, team.look]));
  const rates = scrimmage ? scrimmageRates(scrimmage.standings, scrimmage.games) : [];
  return (
    <ArcadeScreen style={{ padding: "28px 36px", display: "flex", gap: 32 }}>
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
        <div><ArcadeBar>Build time</ArcadeBar></div>
        <div style={{ fontSize: 168, fontWeight: 700, lineHeight: 0.95, color: ARCADE.yellow, textShadow: `8px 8px 0 ${ARCADE.red}` }}>{clock(endsAt - now)}</div>
        <div style={{ fontSize: 26, color: ARCADE.green }}>
          &gt; {running ? `Scrimmage running... ${done} of ${total} games` : nextAt ? `Next scrimmage in ${clock(nextAt - now)}` : "No more scrimmages before the lock"}
        </div>
        <div style={{ fontSize: 20, color: ARCADE.muted }}>Not logged in yet? Go to {host || "this site"} and use your join code.</div>
      </div>
      <ArcadePanel style={{ width: 540, alignSelf: "center", display: "grid", gap: 6, padding: "16px 18px" }}>
        <h2 style={{ font: "inherit", fontSize: 30, fontWeight: 700, color: ARCADE.orange }}>{scrimmage ? `Scrimmage ${scrimmage.n}` : "Scrimmages"}</h2>
        {!scrimmage && <p style={{ margin: 0, fontSize: 18 }}>Every 15 minutes, every saved bot plays {SCRIMMAGE_GAMES.toLocaleString()} quick games. The first one starts 15 minutes in.</p>}
        {scrimmage && <div style={{ fontSize: 17, color: ARCADE.muted }}>Win rate over {scrimmage.games.toLocaleString()} games · range = what luck alone could do</div>}
        {scrimmage?.standings.slice(0, ROWS_SHOWN).map((team, index) => {
          const range = rates[index];
          return (
            <div key={team.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 6px", background: index === 0 ? ARCADE.plum : "transparent", color: index === 0 ? ARCADE.yellow : ARCADE.cream }}>
              <span style={{ width: 22, fontSize: 20, fontWeight: 700 }}>{index + 1}</span>
              <SnackSprite color={team.color} look={looks.get(team.id)} pixel={2} label={`${team.name}'s snack`} />
              <span style={{ flexGrow: 1, minWidth: 0, fontSize: 21, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{team.name}</span>
              <span style={{ display: "grid", justifyItems: "end", lineHeight: 1.1 }}>
                <span style={{ fontSize: 25, fontWeight: 700 }}>{range.winRate}%</span>
                <span style={{ fontSize: 15, color: ARCADE.muted }}>{range.lowest} to {range.highest}%{range.tooCloseToAbove ? " · too close to call" : ""}</span>
              </span>
            </div>
          );
        })}
      </ArcadePanel>
    </ArcadeScreen>
  );
}
