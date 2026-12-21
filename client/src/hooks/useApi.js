import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../services/api';

/** Fetches `path` (re-fetching when it changes) and exposes { data, loading, error, reload }. */
export function useApi(path, { auth = false, skip = false } = {}) {
  const [state, setState] = useState({ data: null, loading: !skip, error: null });
  const [tick, setTick] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    if (skip || !path) return undefined;
    const ctrl = new AbortController();
    // Keep showing previous data while refetching (avoids layout jumps on filter changes).
    setState((s) => ({ ...s, loading: true, error: null }));
    request(path, { auth, signal: ctrl.signal })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((s) => ({ ...s, loading: false, error }));
      });
    first.current = false;
    return () => ctrl.abort();
  }, [path, auth, skip, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
