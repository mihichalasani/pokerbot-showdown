"use client";

import Link from "next/link";
import { useState } from "react";
import { useEvent } from "@/lib/client/useEvent";
import { useGmKey } from "@/lib/client/useGmKey";
import { usePool } from "@/lib/client/usePool";
import { BackupPanel } from "./BackupPanel";
import { EventControls } from "./EventControls";
import { FinalPanel } from "./FinalPanel";
import { GmKeyGate } from "./GmKeyGate";
import { GmRoster } from "./GmRoster";
import { ScrimmagePanel } from "./ScrimmagePanel";

/** Everything a game master runs the event from. One worker pool, so a scrimmage and the final never overlap. */
export function GmConsole() {
  const gm = useGmKey();
  const ev = useEvent();
  const pool = usePool();
  const [imports, setImports] = useState(0); // remounts the roster after a backup import
  if (!gm.ready) return <GmKeyGate submit={gm.submit} error={gm.error} />;
  return (
    <>
      <p className="no-print" style={{ margin: 0 }}>
        Open <Link href="/screen">/screen</Link> on the projector laptop. It runs scrimmages during build time, so keep it open.
      </p>
      <div className="no-print"><EventControls ev={ev} headers={gm.headers} /></div>
      <div className="no-print" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 22 }}>
        <ScrimmagePanel ev={ev} headers={gm.headers} pool={pool} />
        <FinalPanel ev={ev} headers={gm.headers} pool={pool} />
        <BackupPanel ev={ev} headers={gm.headers} onImported={() => setImports((n) => n + 1)} />
      </div>
      <GmRoster key={imports} headers={gm.headers} />
    </>
  );
}
