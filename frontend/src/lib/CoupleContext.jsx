import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, todayStr } from "./api";

const Ctx = createContext(null);
const SESSION_KEY = "kindred_session";
const CACHE_KEY = "kindred_state";

const loadJSON = (k) => {
  try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
};

export const CoupleProvider = ({ children }) => {
  const [session, setSessionState] = useState(() => loadJSON(SESSION_KEY));
  const [state, setState] = useState(() => {
    const c = loadJSON(CACHE_KEY);
    return c && session && c.code === session.code ? c : null;
  });
  const version = useRef(0);

  const setSession = (s) => {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else { localStorage.removeItem(SESSION_KEY); localStorage.removeItem(CACHE_KEY); }
    setState(null);
    setSessionState(s);
  };

  const refresh = useCallback(async () => {
    if (!session) return;
    const v = version.current;
    try {
      const { data } = await api.get(`/couples/${session.code}/state`, { params: { date: todayStr(), person: session.person } });
      if (v !== version.current) return;
      if (data.members && !data.members.some((m) => m.id === session.person)) {
        // This profile was removed from the space on another phone.
        setSession(null);
        return;
      }
      setState(data);
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch { /* offline: keep cached state */ }
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refresh();
    const id = setInterval(() => { if (!document.hidden) refresh(); }, 3000);
    const onVis = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [refresh]);

  // Optimistically update local state, run the request, then resync.
  const mutate = useCallback(async (request, optimistic) => {
    version.current += 1;
    if (optimistic) setState((s) => (s ? optimistic(structuredClone(s)) : s));
    try {
      return await request();
    } finally {
      version.current += 1;
      refresh();
    }
  }, [refresh]);

  const base = session ? `/couples/${session.code}` : "";
  return (
    <Ctx.Provider value={{ session, setSession, state, refresh, mutate, base, me: session?.person }}>
      {children}
    </Ctx.Provider>
  );
};

export const useCouple = () => useContext(Ctx);
