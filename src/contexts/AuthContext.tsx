import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export type UserRole = 'admin' | 'viewer';

interface AuthContextType {
  isAuthenticated: boolean;
  role: UserRole | null;
  isAdmin: boolean;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    // A session only counts when it was created after the current password was
    // set: the backend returns no role for older sessions, so sign those out.
    const applySession = async (session: Session | null) => {
      if (!session?.user) {
        if (cancelled) return;
        setIsAuthenticated(false);
        setRole(null);
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase.rpc('current_app_role');
      if (cancelled) return;

      if (!error && !data) {
        await supabase.auth.signOut({ scope: 'local' });
        if (cancelled) return;
        setIsAuthenticated(false);
        setRole(null);
        setIsLoading(false);
        return;
      }

      const claimRole = (session.user.app_metadata?.app_role as UserRole) || 'viewer';
      setIsAuthenticated(true);
      setRole(data === 'admin' || data === 'viewer' ? data : claimRole);
      setIsLoading(false);
    };

    // Deferred: calling the backend inside the auth callback can deadlock it.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => { void applySession(session); }, 0);
    });

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session));

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (password: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.functions.invoke('login', {
        body: { password },
      });

      if (error || !data?.authenticated) {
        return false;
      }

      // Set the Supabase session from the returned tokens
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });

      if (sessionError) {
        console.error('Failed to set session:', sessionError.message);
        return false;
      }

      setRole(data.role === 'admin' ? 'admin' : 'viewer');
      setIsAuthenticated(true);
      return true;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setRole(null);
  };

  const isAdmin = role === 'admin';

  return (
    <AuthContext.Provider value={{ isAuthenticated, role, isAdmin, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
