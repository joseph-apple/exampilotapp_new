import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { useLocalStorage } from './use-local-storage';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export type User = {
  id: string;
  email: string;
  displayName: string;
  yearGroup: string;
  subjects: string[];
  avatar?: string;
  yearGroupSetAt: string;
};

interface AuthContextType {
  user: User | null;
  login: (user: User) => void;
  logout: () => Promise<void> | void;
  updateUser: (updates: Partial<User>) => void;
}

const YEAR_PROGRESSION: Record<string, string> = {
  'Year 10': 'Year 11',
  'Year 11': 'Year 12',
  'Year 12': 'Year 13',
  'Year 13': 'Year 13',
};

function getAdvancedYearGroup(user: User): string | null {
  const now = new Date();
  const calendarYear = now.getFullYear();
  const rolloverDate = new Date(calendarYear, 6, 20);
  if (now < rolloverDate) return null;
  const setAt = user.yearGroupSetAt ? new Date(user.yearGroupSetAt) : new Date(0);
  if (setAt >= rolloverDate) return null;
  const advancedKey = `exampilot_year_advanced_${calendarYear}`;
  if (window.localStorage.getItem(advancedKey) === user.id) return null;
  const nextYear = YEAR_PROGRESSION[user.yearGroup];
  if (!nextYear || nextYear === user.yearGroup) {
    window.localStorage.setItem(advancedKey, user.id);
    return null;
  }
  return nextYear;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useLocalStorage<User | null>('exampilot_user', null);

  useEffect(() => {
    if (!supabase) return;

    const syncProfile = async (sessionUserId: string) => {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', sessionUserId).maybeSingle();
      const current = user;
      if (!current || current.id !== sessionUserId) return;

      const nextUser: User = {
        id: current.id,
        email: current.email,
        displayName: profile?.display_name ?? current.displayName,
        yearGroup: profile?.year_group ?? current.yearGroup,
        subjects: Array.isArray(profile?.subjects) ? profile.subjects : current.subjects,
        avatar: profile?.avatar_url ?? current.avatar,
        yearGroupSetAt: profile?.year_group_set_at ?? current.yearGroupSetAt,
      };
      setUser(nextUser);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) void syncProfile(session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        return;
      }

      void (async () => {
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
        const nextUser: User = {
          id: session.user.id,
          email: session.user.email ?? '',
          displayName: profile?.display_name ?? session.user.user_metadata?.display_name ?? '',
          yearGroup: profile?.year_group ?? session.user.user_metadata?.year_group ?? '',
          subjects: Array.isArray(profile?.subjects)
            ? profile.subjects
            : Array.isArray(session.user.user_metadata?.subjects)
              ? session.user.user_metadata.subjects
              : [],
          avatar: profile?.avatar_url ?? session.user.user_metadata?.avatar_url,
          yearGroupSetAt: profile?.year_group_set_at ?? session.user.user_metadata?.year_group_set_at ?? new Date().toISOString(),
        };
        setUser(nextUser);
      })();
    });

    return () => subscription.unsubscribe();
  }, [user?.id, setUser]);

  useEffect(() => {
    if (!user) return;
    const nextYear = getAdvancedYearGroup(user);
    if (!nextYear) return;
    const calendarYear = new Date().getFullYear();
    const advancedKey = `exampilot_year_advanced_${calendarYear}`;
    const now = new Date().toISOString();
    const updatedUser: User = { ...user, yearGroup: nextYear, yearGroupSetAt: now };
    setUser(updatedUser);
    try {
      const allUsers: Array<User & { password: string }> = JSON.parse(
        window.localStorage.getItem('exampilot_all_users') || '[]',
      );
      const updated = allUsers.map(u =>
        u.id === user.id ? { ...u, yearGroup: nextYear, yearGroupSetAt: now } : u,
      );
      window.localStorage.setItem('exampilot_all_users', JSON.stringify(updated));
    } catch {
      // Non-critical
    }
    window.localStorage.setItem(advancedKey, user.id);
  }, [user?.id, user?.yearGroup]);

  const login = (newUser: User) => setUser(newUser);
  const logout = async () => {
    if (isSupabaseConfigured && supabase) await supabase.auth.signOut();
    setUser(null);
  };
  const updateUser = (updates: Partial<User>) => {
    if (user) setUser({ ...user, ...updates });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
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
