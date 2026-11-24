"use client";

import { useEffect, useState } from "react";
import { api } from "./api";

/** A teammate finishing a lesson on their laptop unlocks it here within this long (or on returning to the tab). */
const POLL_MS = 15_000;

/** Lessons this team has finished, kept fresh. */
export function useProgress(initial: number[]): number[] {
  const [done, setDone] = useState(initial);
  useEffect(() => {
    const load = () => { api<{ done: number[] }>("/api/progress").then((r) => setDone(r.done)).catch(() => { /* keep the last list */ }); };
    const id = setInterval(load, POLL_MS);
    window.addEventListener("focus", load);
    return () => { clearInterval(id); window.removeEventListener("focus", load); };
  }, []);
  return done;
}
