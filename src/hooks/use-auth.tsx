import React, { createContext, useContext, ReactNode, useEffect, useCallback } from 'react';
import { useLocalStorage } from './use-local-storage';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export type User = { id: string; email: string; displayName: string; yearGroup: string; subjects: string[]; avatar?: string; yearGroupSetAt: string };
interface AuthContextType { user: User | null; login: (user: User) => void; logout: () => Promise<void>; updateUser: (updates: Partial<User>) => Promise<void>; }
const AuthContext = createContext<AuthContextType | undefined>(undefined);

function profileToUser(profile: Record<string, any>, fallback: Partial<User> = {}): User {
  return {
    id: profile.id ?? fallback.id ?? '',
    email: profile.email ?? fallback.email ?? '',
    displayName: profile.display_name ?? fallback.displayName ?? '',
    yearGroup: profile.year_group ?? fallback.yearGroup ?? '',
    subjects: Array.isArray(profile.subjects) ? profile.subjects : fallback.subjects ?? [],
    avatar: profile.avatar_url ?? fallback.avatar,
    yearGroupSetAt: profile.year_group_set_at ?? fallback.yearGroupSetAt ?? new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useLocalStorage<User | null>('exampilot_user', null);

  const loadSessionUser = useCallback(async () => {
    if (!supabase) return;
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) { setUser(null); return; }
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
    setUser(profileToUser(profile ?? {}, { id: authUser.id, email: authUser.email ?? '', displayName: authUser.user_metadata?.display_name, yearGroup: authUser.user_metadata?.year_group, subjects: authUser.user_metadata?.subjects }));
  }, [setUser]);

  useEffect(() => {
    if (!supabase) return;
    void loadSessionUser();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) { setUser(null); return; }
      void loadSessionUser();
    });
    return () => subscription.unsubscribe();
  }, [loadSessionUser, setUser]);

  const login = (newUser: User) => setUser(newUser);
  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  };
  const updateUser = async (updates: Partial<User>) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setUser(next);
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('profiles').update({
        display_name: next.displayName,
        year_group: next.yearGroup,
        subjects: next.subjects,
        avatar_url: next.avatar ?? null,
        year_group_set_at: next.yearGroupSetAt,
      }).eq('id', next.id);
      if (error) console.error('Unable to save profile:', error.message);
    }
  };

  return <AuthContext.Provider value={{ user, login, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
