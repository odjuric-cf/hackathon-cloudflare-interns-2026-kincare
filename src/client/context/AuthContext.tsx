import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'kincare_actor';

export interface Actor {
  id: number;
  email: string;
  name: string;
  role: 'patient' | 'carer' | 'clinician';
}

interface AuthContextValue {
  actor: Actor | null;
  login: (actor: Actor) => void;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [actor, setActor] = useState<Actor | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setActor(JSON.parse(stored));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = (next: Actor) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setActor(next);
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setActor(null);
  };

  return <AuthContext.Provider value={{ actor, login, logout, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
