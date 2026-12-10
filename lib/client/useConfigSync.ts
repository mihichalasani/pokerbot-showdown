"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fitToSwitch, starterFor, type TeamConfig } from "@/lib/bot/teamConfig";
import type { ConfigVersion, VersionMeta } from "@/lib/server/configs";
import { api } from "./api";

/** How often to check whether a teammate saved on their laptop. Slow, to save Redis commands. */
const POLL_MS = 30_000;


/**
 * The config being edited, and its sync with the server: save as a new version, spot a newer
 * version from a teammate, and warn before leaving with unsaved changes. A save of the other kind
 * than the V2_ENABLED switch asks for is fitted to it (teamConfig.ts).
 */
export function useConfigSync(initial: ConfigVersion | null, v2: boolean) {
  const [config, setConfigState] = useState<TeamConfig>(() => (initial ? fitToSwitch(initial.config, v2).config : starterFor(v2)));
  const [saved, setSaved] = useState<VersionMeta | null>(initial ? { v: initial.v, savedAt: initial.savedAt } : null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [remote, setRemote] = useState<VersionMeta | null>(null); // a teammate's newer save
  const [loadFailed, setLoadFailed] = useState(false); // loading that save didn't reach the server: offer Retry
  const known = useRef(initial?.v ?? 0); // newest version this laptop has seen or chosen to ignore
  // Counts edits, so a save only clears "Unsaved changes" if nothing changed while it was on its way.
  const edits = useRef(0);

  const update = useCallback((fn: (c: TeamConfig) => TeamConfig) => {
    edits.current += 1;
    setConfigState(fn);
    setDirty(true);
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    setError("");
    const editsAtSave = edits.current;
    try {
      const { saved: meta } = await api<{ saved: VersionMeta }>("/api/config", { method: "POST", json: { config } });
      known.current = Math.max(known.current, meta.v);
      setSaved(meta);
      setDirty(edits.current !== editsAtSave);
      setRemote(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
      return false;
    } finally {
      setSaving(false);
    }
  }, [config]);

  const loadRemote = useCallback(async () => {
    let latest: ConfigVersion | null;
    try {
      ({ latest } = await api<{ latest: ConfigVersion | null }>("/api/team"));
    } catch {
      setLoadFailed(true);
      return;
    }
    setLoadFailed(false);
    if (!latest) return;
    known.current = latest.v;
    setConfigState(fitToSwitch(latest.config, v2).config);
    setSaved({ v: latest.v, savedAt: latest.savedAt });
    setDirty(false);
    setRemote(null);
  }, [v2]);

  const ignoreRemote = useCallback(() => {
    if (remote) known.current = remote.v;
    setRemote(null);
    setLoadFailed(false);
  }, [remote]);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const { latest } = await api<{ latest: VersionMeta | null }>("/api/config");
        if (latest && latest.v > known.current) setRemote(latest);
      } catch { /* offline for a moment: try again next tick */ }
    }, POLL_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return { config, update, saved, dirty, saving, error, save, remote, loadRemote, loadFailed, ignoreRemote };
}
