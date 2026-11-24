"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { NavLinks } from "@/components/NavLinks";
import { SampleGame } from "@/components/test/SampleGame";
import { TestPanel } from "@/components/test/TestPanel";
import { TestResults } from "@/components/test/TestResults";
import { TopBar } from "@/components/TopBar";
import type { HouseBot } from "@/lib/bot/house";
import { api } from "@/lib/client/api";
import { useConfigSync } from "@/lib/client/useConfigSync";
import { useEvent } from "@/lib/client/useEvent";
import { useProgress } from "@/lib/client/useProgress";
import { useTestRun } from "@/lib/client/useTestRun";
import { FEATURE_NAMES, LESSONS, unlockedFeatures } from "@/lib/lessons";
import type { ConfigVersion } from "@/lib/server/configs";
import { ClockSticker, EventNotes } from "./EventStatus";
import { Gate } from "./Gate";
import { PostflopPanel } from "./PostflopPanel";
import { RangePanel } from "./RangePanel";
import { RulesEditor } from "./RulesEditor";

export interface TeamInfo { id: string; name: string; members: string[]; color: string }
const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** The team's workspace: edit the bot on the left, test it on the right, replays below. */
export function Builder({ team, initial, done }: { team: TeamInfo; initial: ConfigVersion | null; done: number[] }) {
  const router = useRouter();
  const sync = useConfigSync(initial);
  const test = useTestRun();
  const [opponents, setOpponents] = useState<HouseBot["id"][]>(["tight", "loose", "maniac", "station"]);
  const ev = useEvent(5000);
  const lessonsDone = useProgress(done);
  const unlockAll = ev.data?.event.unlockAll ?? false;
  const unlocked = useMemo(() => unlockedFeatures(lessonsDone, unlockAll), [lessonsDone, unlockAll]);
  const allFeatures = Object.keys(FEATURE_NAMES).length;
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
    <main className="page">
      <TopBar team={team}>
        <NavLinks current="build" done={lessonsDone.length} />
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <ClockSticker ev={ev} />
          <span role="status" style={{ fontSize: 14, fontWeight: 700 }}>{status}</span>
          <button type="button" className="btn btn-primary btn-small" onClick={() => void sync.save()} disabled={locked || sync.saving || (!sync.dirty && !!sync.saved)}>Save</button>
          <button type="button" className="btn btn-small" onClick={() => void logOut()}>Log out</button>
        </div>
      </TopBar>
      {sync.error && <p role="alert" className="error" style={{ margin: 0 }}>{sync.error}</p>}
      {sync.remote && (
        <div role="alert" className="panel" style={{ padding: "12px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, background: "#fff3cf" }}>
          <span>Your teammate saved <strong>v{sync.remote.v}</strong> at {time(sync.remote.savedAt)}.{sync.dirty ? " Loading it replaces your unsaved changes." : ""}</span>
          <button type="button" className="btn btn-small btn-primary" onClick={() => void sync.loadRemote()}>Load v{sync.remote.v}</button>
          <button type="button" className="btn btn-small" onClick={sync.ignoreRemote}>Keep mine</button>
        </div>
      )}
      <EventNotes ev={ev} teamId={team.id} />
      {!locked && unlocked.size < allFeatures && (
        <div className="panel" style={{ padding: "12px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, background: "#fff3cf" }}>
          <span><strong>{unlocked.size} of {allFeatures} settings unlocked.</strong> Each lesson unlocks the settings it explains ({lessonsDone.length} of {LESSONS.length} lessons done). You can test the starter bot any time.</span>
          <Link href="/learn" className="btn btn-small btn-primary" style={{ textDecoration: "none" }}>Go to the lessons</Link>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "flex-start" }}>
        <section className="panel" aria-labelledby="bot-h" inert={locked} style={{ flex: "999 1 640px", minWidth: 0, padding: 22, display: "grid", gap: 20, opacity: locked ? 0.6 : 1 }}>
          <div>
            <h2 id="bot-h" style={{ fontSize: 28 }}>Teach your bot</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>Which hands it plays, and how bold it is after the flop.</p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 26 }}>
            <div style={{ flex: "1 1 380px", minWidth: 0 }}>
              <RangePanel
                ranges={config.ranges}
                onPaint={(seat, hand, paint) => update((c) => {
                  const next = { ...c.ranges[seat] };
                  if (paint === "fold") delete next[hand];
                  else next[hand] = paint;
                  return { ...c, ranges: { ...c.ranges, [seat]: next } };
                })}
                onSetRange={(seat, range) => update((c) => ({ ...c, ranges: { ...c.ranges, [seat]: range } }))}
                unlocked={unlocked}
              />
            </div>
            <div style={{ flex: "1 1 280px", minWidth: 0 }}>
              <PostflopPanel config={config} update={update} unlocked={unlocked} />
            </div>
          </div>
          <Gate feature="rules" unlocked={unlocked}>
            <RulesEditor rules={config.rules} onChange={(rules) => update((c) => ({ ...c, rules }))} />
          </Gate>
        </section>

        <aside style={{ flex: "1 1 340px", minWidth: 0, display: "grid", gap: 22 }}>
          <section className="panel" style={{ padding: 20, display: "grid", gap: 16 }}>
            <TestPanel opponents={opponents} setOpponents={setOpponents} onRun={() => void runTest()} running={test.running} done={test.done} total={test.total} error={test.error} />
            {test.result && <TestResults r={test.result} />}
          </section>
        </aside>
      </div>

      {test.result && <SampleGame key={test.result.sample.logs.length + ":" + test.result.wins} s={test.result.sample} />}
    </main>
  );
}
