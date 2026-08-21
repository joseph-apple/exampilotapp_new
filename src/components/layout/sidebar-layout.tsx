import React, { useEffect, useState, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { useTimer } from '@/context/timer-context';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Home, Calendar, FileText, FileCheck2, Timer, FileDown,
  Settings, LogOut, Moon, Sun, Play, Pause, Star, Lock,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useAchievements, BADGE_LABELS } from '@/hooks/use-achievements';

// Logo served from public/assets/
const logoPath = '/assets/logo.png';

const NAV_ITEMS = [
  { href: '/dashboard',    label: 'Home',         icon: Home },
  { href: '/calendar',     label: 'Calendar',     icon: Calendar },
  { href: '/notes',        label: 'Notes',        icon: FileText },
  { href: '/past-papers',  label: 'Past Papers',  icon: FileCheck2 },
  { href: '/timers',       label: 'Timers',       icon: Timer },
  { href: '/achievements', label: 'Achievements', icon: Star },
  { href: '/export',       label: 'Export / PDF', icon: FileDown },
];

function fmt(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

const THEME_CLASSES: Record<string, string> = {
  default:        '',
  theme_amethyst: 'sidebar-theme-amethyst',
  theme_forest:   'sidebar-theme-forest',
  theme_slate:    'sidebar-theme-slate',
  theme_crimson:  'sidebar-theme-crimson',
  theme_ocean:    'sidebar-theme-ocean',
  theme_pomodoro: 'sidebar-theme-pomodoro',
};

export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { user, logout } = useAuth();
  const { timer, pauseTimer, resumeTimer } = useTimer();

  const {
    hasDarkMode, activeBadge, activeTheme, newAchievements, markSeen,
    unlockedCount, totalCount,
  } = useAchievements();

  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('exampilot_dark_mode') === 'true';
  });

  const mountedAt = useRef(Date.now());
  const [achieveToasts, setAchieveToasts] = useState<Array<{ id: string; name: string; emoji: string; perkLabel: string }>>([]);
  const shownAchieve = useRef<Set<string>>(new Set());

  // Apply sidebar theme class to <html>
  useEffect(() => {
    const html = document.documentElement;
    Object.values(THEME_CLASSES).filter(Boolean).forEach(c => html.classList.remove(c));
    const cls = THEME_CLASSES[activeTheme];
    if (cls) html.classList.add(cls);
  }, [activeTheme]);

  // Dark mode — gated behind first_session achievement
  useEffect(() => {
    if (!hasDarkMode && isDark) { setIsDark(false); return; }
    localStorage.setItem('exampilot_dark_mode', String(isDark));
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDark, hasDarkMode]);

  useEffect(() => {
    if (!hasDarkMode) {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    }
  }, [hasDarkMode]);

  // Achievement unlock toasts
  useEffect(() => {
    if (Date.now() - mountedAt.current < 2000) return;
    for (const a of newAchievements) {
      if (!shownAchieve.current.has(a.id)) {
        shownAchieve.current.add(a.id);
        const toast = { id: a.id, name: a.name, emoji: a.emoji, perkLabel: a.perkLabel };
        setAchieveToasts(prev => [...prev, toast]);
        setTimeout(() => {
          setAchieveToasts(prev => prev.filter(t => t.id !== a.id));
          markSeen(a.id);
        }, 6000);
      }
    }
  }, [newAchievements]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogout = () => {
    logout();
    setLocation('/auth');
  };

  if (!user) return <>{children}</>;

  const showTimerWidget = timer && location !== '/timers';

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col hidden md:flex border-r border-sidebar-border shadow-lg z-10">
        <div className="p-6 flex items-center gap-3">
          <img src={logoPath} alt="ExamPilot" className="w-9 h-9 rounded-lg object-cover shrink-0" />
          <span className="text-xl font-bold tracking-tight">ExamPilot</span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(item => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-md transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium text-sm">{item.label}</span>
                {item.href === '/achievements' && unlockedCount > 0 && (
                  <span className="ml-auto text-[10px] font-bold text-sidebar-foreground/50">
                    {unlockedCount}/{totalCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border bg-sidebar/50">
          <div className="flex items-center gap-3 mb-3">
            <Avatar>
              <AvatarImage src={user.avatar} />
              <AvatarFallback className="bg-primary/20 text-primary">{user.displayName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium leading-none truncate">{user.displayName}</span>
              {activeBadge && BADGE_LABELS[activeBadge] ? (
                <span className="text-[10px] text-sidebar-foreground/60 mt-0.5">{BADGE_LABELS[activeBadge]}</span>
              ) : (
                <span className="text-xs text-sidebar-foreground/60">{user.yearGroup}</span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between py-2 text-sm text-sidebar-foreground/80">
            <div className="flex items-center gap-2">
              {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>Dark Mode</span>
              {!hasDarkMode && <Lock className="w-3 h-3 text-sidebar-foreground/40" />}
            </div>
            {hasDarkMode
              ? <Switch checked={isDark} onCheckedChange={setIsDark} />
              : <span className="text-[10px] text-sidebar-foreground/40 italic">Start a session</span>
            }
          </div>

          <Link href="/settings" className="flex items-center gap-2 py-2 text-sm text-sidebar-foreground/80 hover:text-white transition-colors">
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </Link>

          <button onClick={handleLogout} className="flex items-center gap-2 py-2 text-sm text-sidebar-foreground/80 hover:text-destructive transition-colors w-full text-left">
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-background relative">
        {children}

        {/* Floating timer mini-widget */}
        {showTimerWidget && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-background/95 backdrop-blur border shadow-xl rounded-full px-5 py-2.5 animate-in slide-in-from-bottom-4">
            <Timer className="w-4 h-4 text-primary shrink-0" />
            <span className="text-xs text-muted-foreground font-medium">{timer.label}</span>
            <span className="font-mono text-sm font-bold min-w-[3.5rem] text-center">{fmt(timer.seconds)}</span>
            <button
              onClick={timer.isRunning ? pauseTimer : resumeTimer}
              className="w-7 h-7 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors"
            >
              {timer.isRunning
                ? <Pause className="w-3.5 h-3.5 text-primary" />
                : <Play className="w-3.5 h-3.5 text-primary ml-0.5" />}
            </button>
            <Link href="/timers" className="text-xs text-primary hover:underline font-medium">Open</Link>
          </div>
        )}

        {/* Achievement unlock toasts */}
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
          {achieveToasts.map(t => (
            <div
              key={t.id}
              className="flex items-center gap-3 bg-background/95 backdrop-blur border border-yellow-400/30 shadow-xl rounded-xl px-4 py-3 animate-in slide-in-from-right-4 fade-in"
              style={{ minWidth: 240, maxWidth: 300 }}
            >
              <span className="text-2xl shrink-0">{t.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-yellow-600 dark:text-yellow-400 uppercase tracking-wide">Achievement Unlocked!</p>
                <p className="text-sm font-bold truncate">{t.name}</p>
                <p className="text-xs text-muted-foreground truncate">🎁 {t.perkLabel}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
