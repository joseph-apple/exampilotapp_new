import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { useLocalStorage } from './use-local-storage';

export type User = {
  id: string;
  email: string;
  displayName: string;
  yearGroup: string;
  subjects: string[];
  avatar?: string;
  /** ISO timestamp of when yearGroup was last set — used to prevent same-year advancement */
  yearGroupSetAt: string;
};

interface AuthContextType {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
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
  }, [user?.id, user?.yearGroup]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = (newUser: User) => setUser(newUser);
  const logout = () => setUser(null);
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
