"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";

const STORAGE = "pbs_gm_key";
const read = () => { try { return sessionStorage.getItem(STORAGE) ?? ""; } catch { return ""; } };
const keep = (k: string) => { try { sessionStorage.setItem(STORAGE, k); } catch { /* private mode: asked again next time */ } };
const verify = (k: string) => api("/api/gm/teams", { headers: { "x-gm-key": k } });

/** The GM key for /gm and /screen: checked against the server, remembered for this browser tab. */
export function useGmKey() {
  const [key, setKey] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const submit = useCallback(async (k: string) => {
    try {
      await verify(k);
      keep(k);
      setKey(k);
      setReady(true);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't check the key");
    }
  }, []);

  useEffect(() => {
    const k = read();
    if (!k) return;
    let alive = true;
    verify(k).then(() => { if (alive) { setKey(k); setReady(true); } }).catch(() => { /* stale key: show the prompt */ });
    return () => { alive = false; };
  }, []);

  const headers = useMemo(() => ({ "x-gm-key": key }), [key]);
  return { key, ready, error, submit, headers };
}
