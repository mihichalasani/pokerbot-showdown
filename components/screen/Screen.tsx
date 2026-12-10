"use client";

import { useEffect, useState } from "react";
import { GmKeyGate } from "@/components/gm/GmKeyGate";
import { SnackFinalShow } from "@/components/snack/SnackFinalShow";
import { ArcadeBar, ArcadeScreen } from "@/components/snack/screen/arcadeBits";
import { SnackBuildView } from "@/components/snack/screen/SnackBuildView";
import { SnackLockedView } from "@/components/snack/screen/SnackLockedView";
import { SnackResultsView } from "@/components/snack/screen/SnackResultsView";
import { SnackWelcomeView } from "@/components/snack/screen/SnackWelcomeView";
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
 * `snack` shows every phase in the Snack Squad arcade look; what each phase shows is the same.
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
  if (!data || !phase) return <Stage snack={snack}><div /></Stage>;

  const finalLoaded = final && final.meta.at === finalAt;
  if (snack) {
    const looks = Object.fromEntries(data.teams.flatMap((team) => (team.look ? [[team.id, team.look]] : [])));
    const arcadeWaiting = <ArcadeScreen style={{ display: "grid", placeItems: "center" }}><ArcadeBar>Loading the final...</ArcadeBar></ArcadeScreen>;
    return (
      <Stage snack>
        {(phase === "setup" || phase === "learn") && <SnackWelcomeView phase={phase} teams={data.teams} />}
        {phase === "build" && <SnackBuildView ev={ev} headers={headers} />}
        {phase === "locked" && <SnackLockedView teams={data.teams} finalReady={data.finalReady} />}
        {phase === "final" && (finalLoaded ? <SnackFinalShow key={finalAt} final={final} looks={looks} /> : arcadeWaiting)}
        {phase === "results" && (finalLoaded ? <SnackResultsView final={final} looks={looks} /> : arcadeWaiting)}
      </Stage>
    );
  }

  const waiting = <div style={{ height: "100%", display: "grid", placeItems: "center" }}><Sticker>Loading the final...</Sticker></div>;
  return (
    <Stage>
      {(phase === "setup" || phase === "learn") && <WelcomeView phase={phase} teams={data.teams} />}
      {phase === "build" && <BuildView ev={ev} headers={headers} />}
      {phase === "locked" && <LockedView teams={data.teams} finalReady={data.finalReady} />}
      {phase === "final" && (finalLoaded ? <FinalShow key={finalAt} final={final} /> : waiting)}
      {phase === "results" && (finalLoaded ? <ResultsView final={final} /> : waiting)}
    </Stage>
  );
}
