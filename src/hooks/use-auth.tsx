import { useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';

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
  isLoading: boolean;
  login: () => Promise<void>;
  signup: (profile: Pick<User, 'displayName' | 'yearGroup' | 'subjects'>, email?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
}

const DEFAULT_SUBJECTS = ['English Language', 'English Literature', 'Mathematics'];
const PENDING_PROFILE_KEY = 'exampilot_pending_auth0_profile';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const {
    user: auth0User,
    isAuthenticated,
    isLoading,
    loginWithRedirect,
    logout: auth0Logout,
  } = useAuth0();
  const [profile, setProfile] = useState<Partial<User>>({});

  useEffect(() => {
    if (!isAuthenticated || !auth0User?.sub) {
      setProfile({});
      return;
    }

    const storageKey = `exampilot_profile_${encodeURIComponent(auth0User.sub)}`;
    let savedProfile: Partial<User> = {};
    try {
      savedProfile = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<User>;
      const pendingProfile = localStorage.getItem(PENDING_PROFILE_KEY);
      if (pendingProfile) {
        savedProfile = { ...savedProfile, ...(JSON.parse(pendingProfile) as Partial<User>) };
        localStorage.setItem(storageKey, JSON.stringify(savedProfile));
        localStorage.removeItem(PENDING_PROFILE_KEY);
      }
    } catch (error) {
      console.error('Unable to load the local ExamPilot profile:', error);
    }
    setProfile(savedProfile);
  }, [isAuthenticated, auth0User?.sub]);

  const user: User | null = isAuthenticated && auth0User?.sub
    ? {
        id: auth0User.sub,
        email: auth0User.email ?? '',
        displayName: profile.displayName ?? auth0User.name ?? auth0User.nickname ?? auth0User.email ?? 'Student',
        yearGroup: profile.yearGroup ?? '',
        subjects: profile.subjects ?? DEFAULT_SUBJECTS,
        avatar: profile.avatar ?? auth0User.picture,
        yearGroupSetAt: profile.yearGroupSetAt ?? new Date().toISOString(),
      }
    : null;

  const login = () => loginWithRedirect({ appState: { returnTo: '/dashboard' } });

  const signup = async (
    newProfile: Pick<User, 'displayName' | 'yearGroup' | 'subjects'>,
    email?: string,
  ) => {
    localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(newProfile));
    try {
      await loginWithRedirect({
        authorizationParams: {
          screen_hint: 'signup',
          ...(email?.trim() ? { login_hint: email.trim() } : {}),
        },
        appState: { returnTo: '/dashboard' },
      });
    } catch (error) {
      localStorage.removeItem(PENDING_PROFILE_KEY);
      throw error;
    }
  };

  const logout = async () => {
    await auth0Logout({ logoutParams: { returnTo: window.location.origin } });
  };

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return;
    const nextProfile = { ...profile, ...updates };
    setProfile(nextProfile);
    localStorage.setItem(
      `exampilot_profile_${encodeURIComponent(user.id)}`,
      JSON.stringify(nextProfile),
    );
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

import { createContext, useContext } from 'react';
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
