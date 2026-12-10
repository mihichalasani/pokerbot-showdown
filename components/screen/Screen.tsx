"use client";

import { useEffect, useState } from "react";
import { GmKeyGate } from "@/components/gm/GmKeyGate";
import { SnackFinalShow } from "@/components/snack/SnackFinalShow";
import { api } from "@/lib/client/api";
import { useEvent } from "@/lib/client/useEvent";
import { useGmKey } from "@/lib/client/useGmKey";
import type { FinalResult } from "@/lib/server/final";
import { BuildView } from "./BuildView";
import { FinalShow } from "./FinalShow";
import { LockedView } from "./LockedView";
import { ResultsView } from "./ResultsView";
import { Sticker } from "./bits";
import { Stage } from "./Stage";
import { WelcomeView } from "./WelcomeView";

/**
 * The projector. Follows the phase the GM sets; needs the GM key because it runs scrimmages and loads the final.
 * `snack` shows the final in the Snack Squad arcade look; everything it shows is the same.
 */
export function Screen({ snack }: { snack: boolean }) {
  const gm = useGmKey();
  const ev = useEvent(2000);
  const [final, setFinal] = useState<FinalResult | null>(null);
  const finalAt = ev.data?.finalAt ?? null;
  const { ready, headers } = gm;

  useEffect(() => {
    if (!ready || finalAt === null) return;
    let alive = true;
    api<FinalResult>("/api/gm/final", { headers }).then((f) => { if (alive) setFinal(f); }).catch(() => { /* retried when finalAt changes */ });
    return () => { alive = false; };
  }, [ready, finalAt, headers]);

  if (!ready) return <main className="page"><GmKeyGate submit={gm.submit} error={gm.error} /></main>;
  const { data, phase } = ev;
  if (!data || !phase) return <Stage><div /></Stage>;

  const waiting = <div style={{ height: "100%", display: "grid", placeItems: "center" }}><Sticker>Loading the final...</Sticker></div>;
  return (
    <Stage>
      {(phase === "setup" || phase === "learn") && <WelcomeView phase={phase} teams={data.teams} />}
      {phase === "build" && <BuildView ev={ev} headers={headers} />}
      {phase === "locked" && <LockedView teams={data.teams} finalReady={data.finalReady} />}
      {phase === "final" && (final && final.meta.at === finalAt ? (snack ? <SnackFinalShow key={finalAt} final={final} /> : <FinalShow key={finalAt} final={final} />) : waiting)}
      {phase === "results" && (final && final.meta.at === finalAt ? <ResultsView final={final} /> : waiting)}
    </Stage>
  );
}
