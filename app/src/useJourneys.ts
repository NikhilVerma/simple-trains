import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { fetchJourneys, type JourneysResponse } from "./api";

const REFRESH_MS = 30_000;
const TICK_MS = 10_000;

interface State {
  /** Which from-to pair `data` and `error` belong to. */
  key: string;
  data: JourneysResponse | null;
  error: string | null;
}

/** Live journeys for a station pair, refreshed on a timer and when the app returns to the foreground. */
export function useJourneys(from: string | null, to: string | null) {
  const key = `${from}-${to}`;
  const [state, setState] = useState<State>({ key, data: null, error: null });
  const [now, setNow] = useState(Date.now());
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!from || !to) return;
    let cancelled = false;
    const load = () =>
      fetchJourneys(from, to).then(
        (data) => {
          if (cancelled) return;
          setState({ key, data, error: null });
          setNow(Date.now());
        },
        (error: Error) => {
          // Keep showing the last good answer for this pair; it is still mostly right.
          if (!cancelled) setState((s) => ({ key, data: s.key === key ? s.data : null, error: error.message }));
        },
      );
    load();
    const timer = setInterval(load, REFRESH_MS);
    const subscription = AppState.addEventListener("change", (status) => {
      if (status === "active") load();
    });
    return () => {
      cancelled = true;
      clearInterval(timer);
      subscription.remove();
    };
  }, [from, to, key, attempt]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const current = state.key === key ? state : { data: null, error: null };
  return { data: current.data, error: current.error, now, refresh };
}
