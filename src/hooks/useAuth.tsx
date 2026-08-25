import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import { flushQueue } from "../lib/offline";

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  showOnMap: boolean;
  ghostMode: boolean;
  isAdmin: boolean;
  settings: Record<string, any>;
}

interface AuthCtx {
  user: SessionUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  update: (patch: Partial<SessionUser>) => Promise<void>;
}

const Ctx = createContext<AuthCtx>({ user: null, loading: true, refresh: async () => {}, update: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ user: SessionUser }>("/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    void flushQueue().then((n) => n > 0 && console.log(`[presence] synced ${n} offline sessions`));
    window.addEventListener("online", () => void flushQueue());
  }, [refresh]);

  const update = useCallback(
    async (patch: Partial<SessionUser>) => {
      const data = await api.patch<{ user: SessionUser }>("/me", patch);
      setUser(data.user);
    },
    []
  );

  return <Ctx.Provider value={{ user, loading, refresh, update }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  return useContext(Ctx);
}
