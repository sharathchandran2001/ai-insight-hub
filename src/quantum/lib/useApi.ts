import { useEffect, useRef, useState } from "react";
import { post } from "./api";

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string;
  elapsed: number;   // seconds the current request has been in flight
  firstLoad: boolean;
}

/**
 * POST to `path` with `body`, debounced so that dragging a slider does not
 * fire a request per pixel. Keeps the previous data visible while refreshing,
 * which avoids the whole panel collapsing on every change.
 */
export function useApi<T>(
  path: string,
  body: unknown,
  { debounceMs = 250, enabled = true }: { debounceMs?: number; enabled?: boolean } = {},
): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const firstLoad = useRef(true);
  const hasData = useRef(false);
  const key = JSON.stringify(body);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setLoading(true);

    // The elapsed counter only drives the full-screen Progress view, which is
    // shown when there is no data yet. Once data exists the panel refreshes in
    // place behind a CSS-animated bar, so ticking state would re-render the
    // whole panel ten times a second for nothing.
    let ticker: ReturnType<typeof setInterval> | undefined;
    if (!hasData.current) {
      setElapsed(0);
      const started = Date.now();
      ticker = setInterval(() => {
        if (live) setElapsed((Date.now() - started) / 1000);
      }, 150);
    }

    const timer = setTimeout(() => {
      post<T>(path, body)
        .then((r) => {
          if (!live) return;
          setData(r);
          setError("");
          firstLoad.current = false;
          hasData.current = true;
        })
        .catch((e) => live && setError(String(e?.message ?? e)))
        .finally(() => {
          if (!live) return;
          setLoading(false);
          if (ticker) clearInterval(ticker);
        });
    }, debounceMs);

    return () => {
      live = false;
      clearTimeout(timer);
      if (ticker) clearInterval(ticker);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key, enabled, debounceMs]);

  return { data, loading, error, elapsed, firstLoad: firstLoad.current };
}

/**
 * Fire a cheap request on mount so the Python function is already warm by the
 * time the user touches a control. Serverless cold starts are the single
 * biggest source of perceived slowness here.
 */
export function useWarmup() {
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    let live = true;
    fetch('/api/quantum/health')
      .then(() => live && setWarm(true))
      .catch(() => live && setWarm(false));
    return () => { live = false; };
  }, []);
  return warm;
}
