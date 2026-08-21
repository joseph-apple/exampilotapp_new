import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";
import { useAchievements, TIER_STYLE, BADGE_LABELS, THEME_LABELS, type AchievementTier } from "@/hooks/use-achievements";
import { useAuth } from "@/hooks/use-auth";

function fmtHours(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

const TIER_ORDER: AchievementTier[] = ['bronze', 'silver', 'gold', 'diamond', 'legendary'];

export default function Achievements() {
  const { user } = useAuth();
  const {
    achievements, metrics, unlockedCount, totalCount,
    activeBadge, setActiveBadge, activeTheme, setActiveTheme,
    unlockedBadges, unlockedThemes, hasDarkMode,
    markAllSeen,
  } = useAchievements();

  useEffect(() => { markAllSeen(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return null;

  const grouped = TIER_ORDER.reduce<Record<AchievementTier, typeof achievements>>((acc, t) => {
    acc[t] = achievements.filter(a => a.tier === t);
    return acc;
  }, { bronze: [], silver: [], gold: [], diamond: [], legendary: [] });

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Achievements</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {unlockedCount} of {totalCount} unlocked
          </p>
        </div>
        <div className="text-right text-sm text-muted-foreground">
          <p className="font-semibold text-foreground">{fmtHours(metrics.totalSeconds)} revised</p>
          <p>{metrics.streak} day streak · {metrics.paperCount} papers</p>
        </div>
      </div>

      <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-400 via-yellow-400 to-purple-500 rounded-full transition-all duration-700"
          style={{ width: `${totalCount ? (unlockedCount / totalCount) * 100 : 0}%` }}
        />
      </div>

      {(unlockedBadges.length > 0 || unlockedThemes.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {unlockedBadges.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Active Badge</CardTitle>
                <p className="text-xs text-muted-foreground">Shown next to your name for friends</p>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveBadge(null)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${!activeBadge ? 'bg-muted border-foreground' : 'border-border hover:border-muted-foreground'}`}
                >None</button>
                {unlockedBadges.map(b => (
                  <button key={b} onClick={() => setActiveBadge(b)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${activeBadge === b ? 'bg-primary/10 border-primary text-primary' : 'border-border hover:border-muted-foreground'}`}>
                    {BADGE_LABELS[b] ?? b}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {unlockedThemes.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Sidebar Theme</CardTitle>
                <p className="text-xs text-muted-foreground">Changes the colour of your sidebar</p>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveTheme('default')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${activeTheme === 'default' ? 'bg-primary/10 border-primary text-primary' : 'border-border hover:border-muted-foreground'}`}>
                  <span className="w-3 h-3 rounded-full bg-[hsl(218,42%,10%)] border" />
                  Default
                </button>
                {unlockedThemes.map(t => {
                  const colors: Record<string, string> = {
                    theme_amethyst: 'bg-purple-800',
                    theme_forest:   'bg-green-800',
                    theme_slate:    'bg-blue-700',
                    theme_crimson:  'bg-red-900',
                    theme_ocean:    'bg-teal-800',
                    theme_pomodoro: 'bg-orange-800',
                  };
                  return (
                    <button key={t} onClick={() => setActiveTheme(t)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${activeTheme === t ? 'bg-primary/10 border-primary text-primary' : 'border-border hover:border-muted-foreground'}`}>
                      <span className={`w-3 h-3 rounded-full ${colors[t] ?? 'bg-muted'} border`} />
                      {THEME_LABELS[t] ?? t}
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {!hasDarkMode && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-dashed text-sm text-muted-foreground">
          <Lock className="w-4 h-4 shrink-0" />
          <span>Complete your <strong>first study session</strong> to unlock Dark Mode.</span>
        </div>
      )}

      {TIER_ORDER.map(tier => {
        const items = grouped[tier];
        if (!items.length) return null;
        const style = TIER_STYLE[tier];
        return (
          <div key={tier} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className={`text-sm font-bold uppercase tracking-wider ${style.color}`}>{style.label}</span>
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">{items.filter(a => a.unlocked).length}/{items.length}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map(a => (
                <div key={a.id}
                  className={`relative p-4 rounded-xl border-2 transition-all ${
                    a.unlocked ? `${style.bg} ${style.border}` : 'bg-muted/20 border-border opacity-60'
                  }`}>
                  {!a.unlocked && <Lock className="absolute top-3 right-3 w-3.5 h-3.5 text-muted-foreground/50" />}
                  <div className="flex items-start gap-3">
                    <span className={`text-2xl ${!a.unlocked ? 'grayscale opacity-40' : ''}`}>{a.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{a.name}</p>
                        {a.unlocked && (
                          <Badge variant="secondary" className={`text-[10px] h-4 px-1.5 ${style.text}`}>✓ Unlocked</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{a.description}</p>
                      <p className={`text-xs mt-1.5 font-medium ${a.unlocked ? style.text : 'text-muted-foreground/60'}`}>
                        🎁 {a.perkLabel}
                      </p>
                      {!a.unlocked && a.progress && (
                        <div className="mt-2">
                          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${style.color.replace('text-', 'bg-')}`}
                              style={{ width: `${(a.progress.current / a.progress.max) * 100}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {a.progress.current} / {a.progress.max}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
