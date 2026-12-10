"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NavLinks } from "@/components/NavLinks";
import { SampleGame } from "@/components/test/SampleGame";
import { SquareResults } from "@/components/test/SquareResults";
import { TestPanel } from "@/components/test/TestPanel";
import { TestResults } from "@/components/test/TestResults";
import { TopBar } from "@/components/TopBar";
import type { HouseBot } from "@/lib/bot/house";
import { api } from "@/lib/client/api";
import { useConfigSync } from "@/lib/client/useConfigSync";
import { useEvent } from "@/lib/client/useEvent";
import { useTestRun } from "@/lib/client/useTestRun";
import { fitToSwitch } from "@/lib/bot/teamConfig";
import type { ConfigVersion } from "@/lib/server/configs";
import type { Look } from "@/lib/snackLook";
import { ClockSticker, EventNotes } from "./EventStatus";
import { BotSettings } from "./BotSettings";
import { UnsavedWarning } from "./UnsavedWarning";

export interface TeamInfo { id: string; name: string; members: string[]; color: string }
/** How often a builder checks the event. Every laptop polls, so this sets most of event day's Redis use. */
const BUILDER_POLL_MS = 10_000;
const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** The team's workspace: edit the bot on the left, test it on the right, replays below. */
/** `snack` is set with v2 on (null until the team picks), and puts the page in the Snack Squad arcade look. */
export function Builder({ team, initial, done, v2, snack }: { team: TeamInfo; initial: ConfigVersion | null; done: number[]; v2: boolean; snack?: Look | null }) {
  const router = useRouter();
  const sync = useConfigSync(initial, v2);
  // Still on a save of the other kind, shown with the starter after the flop until the team saves.
  const converted = !!initial && fitToSwitch(initial.config, v2).converted && sync.saved?.v === initial.v;
  const test = useTestRun();
  const [opponents, setOpponents] = useState<HouseBot["id"][]>(["tight", "loose", "maniac", "station"]);
  const ev = useEvent(BUILDER_POLL_MS);
  const locked = ev.phase === "locked" || ev.phase === "final" || ev.phase === "results";
  const { config, update } = sync;

  async function runTest() {
    if (!locked && (sync.dirty || !sync.saved)) await sync.save(); // the test runs on this laptop either way
    test.run({ config, opponents, color: team.color });
  }
  async function logOut() {
    await api("/api/login", { method: "DELETE" });
    router.push("/");
  }

  const status = sync.saving ? "Saving..." : sync.dirty ? "Unsaved changes" : sync.saved ? `Saved v${sync.saved.v} at ${time(sync.saved.savedAt)}` : "Not saved yet";
  return (
    <div className={snack === undefined ? undefined : "arcade"}>
    <main className="page">
      <TopBar team={team} snack={snack}>
        <NavLinks current="build" done={done.length} v2={v2} />
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <ClockSticker ev={ev} />
          <span role="status" style={{ fontSize: 14, fontWeight: 700 }}>{status}</span>
          <button type="button" className="btn btn-primary btn-small" onClick={() => void sync.save()} disabled={locked || sync.saving || (!sync.dirty && !!sync.saved)}>Save</button>
          <button type="button" className="btn btn-small" onClick={() => void logOut()}>Log out</button>
        </div>
      </TopBar>
      {sync.error && <p role="alert" className="error" style={{ margin: 0 }}>{sync.error}</p>}
      {sync.remote && (
        <div role="alert" className="panel" style={{ padding: "12px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, background: "var(--tint-warm)" }}>
          <span>Your teammate saved <strong>v{sync.remote.v}</strong> at {time(sync.remote.savedAt)}.{sync.dirty ? " Loading it replaces your unsaved changes." : ""}</span>
          {sync.loadFailed && <span className="error">Couldn&apos;t load v{sync.remote.v}. Check your connection.</span>}
          <button type="button" className="btn btn-small btn-primary" onClick={() => void sync.loadRemote()}>{sync.loadFailed ? "Retry" : `Load v${sync.remote.v}`}</button>
          <button type="button" className="btn btn-small" onClick={sync.ignoreRemote}>Keep mine</button>
        </div>
      )}
      <UnsavedWarning ev={ev} dirty={sync.dirty} />
      <EventNotes ev={ev} teamId={team.id} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "flex-start" }}>
        <section className="panel" aria-labelledby="bot-h" inert={locked} style={{ flex: "999 1 640px", minWidth: 0, padding: 22, display: "grid", gap: 20, opacity: locked ? 0.6 : 1 }}>
          <div>
            <h2 id="bot-h" style={{ fontSize: 28 }}>Teach your bot</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>Which hands it plays, and how bold it is after the flop.</p>
            {done.length === 0 && (
              <p style={{ margin: "6px 0 0", fontSize: 14 }}>
                New to poker? The <Link href="/learn">lessons</Link> explain every setting in about 20 minutes. They&apos;re optional.
              </p>
            )}
          </div>
          <BotSettings config={config} update={update} converted={converted} />
        </section>

        <aside style={{ flex: "1 1 340px", minWidth: 0, display: "grid", gap: 22 }}>
          <section className="panel" style={{ padding: 20, display: "grid", gap: 16 }}>
            <TestPanel opponents={opponents} setOpponents={setOpponents} onRun={() => void runTest()} running={test.running} done={test.done} total={test.total} error={test.error} />
            {test.result && <TestResults r={test.result} />}
          </section>
        </aside>
      </div>

      {test.result?.squares && <SquareResults squares={test.result.squares} />}
      {test.result && <SampleGame key={test.result.sample.logs.length + ":" + test.result.wins} s={test.result.sample} />}
    </main>
    </div>
  );
}
