"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type BotConfig, STARTER_CONFIG } from "@/lib/bot/config";
import { fitToSwitch, type TeamConfig } from "@/lib/bot/teamConfig";
import type { ConfigVersion, VersionMeta } from "@/lib/server/configs";
import { api } from "./api";

/** How often to check whether a teammate saved on their laptop. Slow, to save Redis commands. */
const POLL_MS = 30_000;

/** The v1 builder edits slider bots only. A chart keeps its starting-hands grid and takes the v1 starter for the rest. */
const sliderConfig = (config: TeamConfig | undefined): BotConfig => (config ? fitToSwitch(config, false).config as BotConfig : STARTER_CONFIG);

/**
 * The config being edited, and its sync with the server: save as a new version, spot a newer
 * version from a teammate, and warn before leaving with unsaved changes.
 */
export function useConfigSync(initial: ConfigVersion | null) {
  const [config, setConfigState] = useState<BotConfig>(sliderConfig(initial?.config));
  const [saved, setSaved] = useState<VersionMeta | null>(initial ? { v: initial.v, savedAt: initial.savedAt } : null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [remote, setRemote] = useState<VersionMeta | null>(null); // a teammate's newer save
  const known = useRef(initial?.v ?? 0); // newest version this laptop has seen or chosen to ignore

  const update = useCallback((fn: (c: BotConfig) => BotConfig) => {
    setConfigState(fn);
    setDirty(true);
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    setError("");
    try {
      const { saved: meta } = await api<{ saved: VersionMeta }>("/api/config", { method: "POST", json: { config } });
      known.current = Math.max(known.current, meta.v);
      setSaved(meta);
      setDirty(false);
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
    const { latest } = await api<{ latest: ConfigVersion | null }>("/api/team");
    if (!latest) return;
    known.current = latest.v;
    setConfigState(sliderConfig(latest.config));
    setSaved({ v: latest.v, savedAt: latest.savedAt });
    setDirty(false);
    setRemote(null);
  }, []);

  const ignoreRemote = useCallback(() => {
    if (remote) known.current = remote.v;
    setRemote(null);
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

  return { config, update, saved, dirty, saving, error, save, remote, loadRemote, ignoreRemote };
}
