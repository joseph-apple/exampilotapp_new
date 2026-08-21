import { useMemo } from 'react';
import { useLocalStorage } from './use-local-storage';
import { useExamData } from './use-exam-data';
import { parseISO, startOfDay } from 'date-fns';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary';

export type AchievementPerk =
  | 'dark_mode'
  | `badge_${string}`
  | `theme_${string}`;

export type Achievement = {
  id: string;
  name: string;
  description: string;
  tier: AchievementTier;
  emoji: string;
  perk: AchievementPerk;
  perkLabel: string;
  unlocked: boolean;
  progress?: { current: number; max: number };
};

const TIER_ORDER: AchievementTier[] = ['bronze', 'silver', 'gold', 'diamond', 'legendary'];

export const TIER_STYLE: Record<AchievementTier, { label: string; color: string; border: string; bg: string; text: string }> = {
  bronze:    { label: 'Bronze',    color: 'text-amber-600',    border: 'border-amber-400',   bg: 'bg-amber-50 dark:bg-amber-950/30',   text: 'text-amber-700 dark:text-amber-300' },
  silver:    { label: 'Silver',    color: 'text-slate-500',    border: 'border-slate-400',   bg: 'bg-slate-50 dark:bg-slate-800/40',   text: 'text-slate-600 dark:text-slate-300' },
  gold:      { label: 'Gold',      color: 'text-yellow-500',   border: 'border-yellow-400',  bg: 'bg-yellow-50 dark:bg-yellow-950/30', text: 'text-yellow-700 dark:text-yellow-300' },
  diamond:   { label: 'Diamond',   color: 'text-cyan-500',     border: 'border-cyan-400',    bg: 'bg-cyan-50 dark:bg-cyan-950/30',     text: 'text-cyan-700 dark:text-cyan-300' },
  legendary: { label: 'Legendary', color: 'text-purple-500',   border: 'border-purple-400',  bg: 'bg-purple-50 dark:bg-purple-950/30', text: 'text-purple-700 dark:text-purple-300' },
};

export const BADGE_LABELS: Record<string, string> = {
  badge_consistent:    '🔥 Consistent',
  badge_focused:       '🎯 Focused',
  badge_dedicated:     '💪 Dedicated',
  badge_centurion:     '👑 Centurion',
  badge_practitioner:  '📝 Practitioner',
  badge_paper_champion:'🥇 Paper Champion',
  badge_organised:     '🗂️ Organised',
  badge_archivist:     '📚 Archivist',
  badge_diligent:      '⚡ Diligent',
  badge_scholar:       '🎓 Scholar',
  badge_legend:        '🌟 Legend',
};

export const THEME_LABELS: Record<string, string> = {
  theme_amethyst: 'Amethyst',
  theme_forest:   'Forest',
  theme_slate:    'Slate Blue',
  theme_crimson:  'Crimson',
  theme_ocean:    'Ocean',
  theme_pomodoro: 'Tomato',
};

type Metrics = {
  totalSeconds: number;
  streak: number;
  paperCount: number;
  noteCount: number;
  pomodoroCount: number;
};

type AchievementDef = {
  id: string;
  name: string;
  description: string;
  tier: AchievementTier;
  emoji: string;
  perk: AchievementPerk;
  perkLabel: string;
  check: (m: Metrics) => boolean;
  progress?: (m: Metrics) => { current: number; max: number };
};

const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first_session', name: 'First Steps', tier: 'bronze', emoji: '🎯',
    description: 'Complete your first study session',
    perk: 'dark_mode', perkLabel: 'Unlocks Dark Mode 🌙',
    check: m => m.totalSeconds > 0,
    progress: m => ({ current: Math.min(m.totalSeconds, 60), max: 60 }),
  },
  {
    id: 'one_hour', name: 'Hour Hero', tier: 'bronze', emoji: '⏰',
    description: 'Study for 1 hour total',
    perk: 'theme_amethyst', perkLabel: 'Unlocks Amethyst Theme',
    check: m => m.totalSeconds >= 3600,
    progress: m => ({ current: Math.min(m.totalSeconds, 3600), max: 3600 }),
  },
  {
    id: 'five_hours', name: 'Five Hour Club', tier: 'silver', emoji: '⚡',
    description: 'Study for 5 hours total',
    perk: 'badge_diligent', perkLabel: 'Badge: Diligent',
    check: m => m.totalSeconds >= 5 * 3600,
    progress: m => ({ current: Math.min(m.totalSeconds, 5 * 3600), max: 5 * 3600 }),
  },
  {
    id: 'ten_hours', name: 'Ten Hour Titan', tier: 'gold', emoji: '🏆',
    description: 'Study for 10 hours total',
    perk: 'theme_forest', perkLabel: 'Unlocks Forest Theme',
    check: m => m.totalSeconds >= 10 * 3600,
    progress: m => ({ current: Math.min(m.totalSeconds, 10 * 3600), max: 10 * 3600 }),
  },
  {
    id: 'fifty_hours', name: 'Fifty Hour Scholar', tier: 'diamond', emoji: '💎',
    description: 'Study for 50 hours total',
    perk: 'badge_scholar', perkLabel: 'Badge: Scholar',
    check: m => m.totalSeconds >= 50 * 3600,
    progress: m => ({ current: Math.min(m.totalSeconds, 50 * 3600), max: 50 * 3600 }),
  },
  {
    id: 'century', name: 'Century Achiever', tier: 'legendary', emoji: '🌟',
    description: 'Study for 100 hours total',
    perk: 'theme_crimson', perkLabel: 'Unlocks Crimson Theme + Badge: Legend',
    check: m => m.totalSeconds >= 100 * 3600,
    progress: m => ({ current: Math.min(m.totalSeconds, 100 * 3600), max: 100 * 3600 }),
  },
  {
    id: 'streak_3', name: 'Three Peat', tier: 'bronze', emoji: '🔥',
    description: 'Study 3 days in a row',
    perk: 'badge_consistent', perkLabel: 'Badge: Consistent',
    check: m => m.streak >= 3,
    progress: m => ({ current: Math.min(m.streak, 3), max: 3 }),
  },
  {
    id: 'streak_7', name: 'Week Warrior', tier: 'silver', emoji: '🗡️',
    description: 'Study 7 days in a row',
    perk: 'theme_slate', perkLabel: 'Unlocks Slate Theme',
    check: m => m.streak >= 7,
    progress: m => ({ current: Math.min(m.streak, 7), max: 7 }),
  },
  {
    id: 'streak_14', name: 'Fortnight Focus', tier: 'gold', emoji: '💫',
    description: 'Study 14 days in a row',
    perk: 'badge_focused', perkLabel: 'Badge: Focused',
    check: m => m.streak >= 14,
    progress: m => ({ current: Math.min(m.streak, 14), max: 14 }),
  },
  {
    id: 'streak_30', name: 'Monthly Master', tier: 'diamond', emoji: '🔮',
    description: 'Study 30 days in a row',
    perk: 'badge_dedicated', perkLabel: 'Badge: Dedicated',
    check: m => m.streak >= 30,
    progress: m => ({ current: Math.min(m.streak, 30), max: 30 }),
  },
  {
    id: 'streak_100', name: 'Centurion', tier: 'legendary', emoji: '👑',
    description: 'Study 100 days in a row',
    perk: 'badge_centurion', perkLabel: 'Badge: Centurion',
    check: m => m.streak >= 100,
    progress: m => ({ current: Math.min(m.streak, 100), max: 100 }),
  },
  {
    id: 'first_paper', name: 'Paper Trail', tier: 'bronze', emoji: '📝',
    description: 'Log your first past paper',
    perk: 'badge_practitioner', perkLabel: 'Badge: Practitioner',
    check: m => m.paperCount >= 1,
    progress: m => ({ current: Math.min(m.paperCount, 1), max: 1 }),
  },
  {
    id: 'ten_papers', name: 'Paper Pack', tier: 'silver', emoji: '📚',
    description: 'Log 10 past papers',
    perk: 'theme_ocean', perkLabel: 'Unlocks Ocean Theme',
    check: m => m.paperCount >= 10,
    progress: m => ({ current: Math.min(m.paperCount, 10), max: 10 }),
  },
  {
    id: 'twenty_five_papers', name: 'Paper Champion', tier: 'gold', emoji: '🥇',
    description: 'Log 25 past papers',
    perk: 'badge_paper_champion', perkLabel: 'Badge: Paper Champion',
    check: m => m.paperCount >= 25,
    progress: m => ({ current: Math.min(m.paperCount, 25), max: 25 }),
  },
  {
    id: 'five_notes', name: 'Note Taker', tier: 'bronze', emoji: '🗒️',
    description: 'Create 5 notes',
    perk: 'badge_organised', perkLabel: 'Badge: Organised',
    check: m => m.noteCount >= 5,
    progress: m => ({ current: Math.min(m.noteCount, 5), max: 5 }),
  },
  {
    id: 'fifteen_notes', name: 'Archivist', tier: 'silver', emoji: '🗂️',
    description: 'Create 15 notes',
    perk: 'badge_archivist', perkLabel: 'Badge: Archivist',
    check: m => m.noteCount >= 15,
    progress: m => ({ current: Math.min(m.noteCount, 15), max: 15 }),
  },
  {
    id: 'five_pomodoro', name: 'Tomato Timer', tier: 'bronze', emoji: '🍅',
    description: 'Complete 5 Pomodoro sessions',
    perk: 'badge_focused', perkLabel: 'Badge: Focused',
    check: m => m.pomodoroCount >= 5,
    progress: m => ({ current: Math.min(m.pomodoroCount, 5), max: 5 }),
  },
  {
    id: 'twenty_five_pomodoro', name: 'Pomodoro Pro', tier: 'gold', emoji: '🍅',
    description: 'Complete 25 Pomodoro sessions',
    perk: 'theme_pomodoro', perkLabel: 'Unlocks Tomato Theme',
    check: m => m.pomodoroCount >= 25,
    progress: m => ({ current: Math.min(m.pomodoroCount, 25), max: 25 }),
  },
];

function computeStreak(sessions: Array<{ date: string }>): number {
  const days = [...new Set(sessions.map(s => startOfDay(parseISO(s.date)).getTime()))].sort((a, b) => a - b);
  if (days.length === 0) return 0;
  const today = startOfDay(new Date()).getTime();
  const yesterday = today - 86400000;
  const last = days[days.length - 1];
  if (last !== today && last !== yesterday) return 0;
  let streak = 1;
  let i = days.length - 1;
  while (i > 0) {
    if (days[i] - days[i - 1] === 86400000) { streak++; i--; }
    else break;
  }
  return streak;
}

export function useAchievements() {
  const { sessions, papers, notes } = useExamData();
  const [seen, setSeen] = useLocalStorage<string[]>('exampilot_achievements_seen', []);
  const [activeBadge, setActiveBadge] = useLocalStorage<string | null>('exampilot_active_badge', null);
  const [activeTheme, setActiveTheme] = useLocalStorage<string>('exampilot_active_theme', 'default');

  const metrics: Metrics = useMemo(() => ({
    totalSeconds: sessions.reduce((a, s) => a + s.durationSeconds, 0),
    streak: computeStreak(sessions),
    paperCount: papers.length,
    noteCount: notes.length,
    pomodoroCount: sessions.filter(s => s.type === 'pomodoro').length,
  }), [sessions, papers, notes]);

  const achievements: Achievement[] = useMemo(() =>
    ACHIEVEMENT_DEFS.map(def => ({
      id: def.id,
      name: def.name,
      description: def.description,
      tier: def.tier,
      emoji: def.emoji,
      perk: def.perk,
      perkLabel: def.perkLabel,
      unlocked: def.check(metrics),
      progress: def.progress ? def.progress(metrics) : undefined,
    })),
    [metrics]
  );

  const unlockedIds = useMemo(() => new Set(achievements.filter(a => a.unlocked).map(a => a.id)), [achievements]);

  const unlockedPerks = useMemo(() => {
    const perks = new Set<string>();
    for (const a of achievements) {
      if (a.unlocked) perks.add(a.perk);
    }
    return perks;
  }, [achievements]);

  const hasDarkMode = unlockedPerks.has('dark_mode');
  const unlockedThemes = useMemo(() =>
    [...unlockedPerks].filter(p => p.startsWith('theme_')),
    [unlockedPerks]
  );
  const unlockedBadges = useMemo(() =>
    [...unlockedPerks].filter(p => p.startsWith('badge_')),
    [unlockedPerks]
  );

  const newAchievements = useMemo(() =>
    achievements.filter(a => a.unlocked && !seen.includes(a.id)),
    [achievements, seen]
  );

  function markSeen(id: string) {
    setSeen(prev => prev.includes(id) ? prev : [...prev, id]);
  }

  function markAllSeen() {
    setSeen(achievements.filter(a => a.unlocked).map(a => a.id));
  }

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;

  const sorted = useMemo(() => [...achievements].sort((a, b) => {
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    return TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier);
  }), [achievements]);

  return {
    achievements: sorted,
    metrics,
    unlockedIds,
    unlockedPerks,
    hasDarkMode,
    unlockedThemes,
    unlockedBadges,
    newAchievements,
    markSeen,
    markAllSeen,
    unlockedCount,
    totalCount,
    activeBadge: unlockedBadges.includes(activeBadge ?? '') ? activeBadge : (unlockedBadges[0] ?? null),
    setActiveBadge,
    activeTheme: unlockedThemes.includes(activeTheme) || activeTheme === 'default' ? activeTheme : 'default',
    setActiveTheme,
    BADGE_LABELS,
    THEME_LABELS,
    TIER_STYLE,
  };
}
