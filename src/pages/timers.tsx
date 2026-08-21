import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Pause, RotateCcw, Settings2, Flag, ChevronDown } from "lucide-react";
import { useTimer } from "@/context/timer-context";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useAuth } from "@/hooks/use-auth";
import { useExamData, type StudySession } from "@/hooks/use-exam-data";

type PomPhase = 'focus' | 'shortBreak' | 'longBreak';

const PHASE_LABEL: Record<PomPhase, string> = {
  focus: 'Focus',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
};

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

function fmtLong(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

const RADIUS = 120;
const CIRC = RADIUS * 2 * Math.PI;

function Ring({ progress, color = 'stroke-primary', children }: { progress: number; color?: string; children: React.ReactNode }) {
  const offset = CIRC - (progress / 100) * CIRC;
  return (
    <div className="relative w-72 h-72 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90">
        <circle cx="144" cy="144" r={RADIUS} className="stroke-muted fill-none" strokeWidth="12" />
        <circle
          cx="144" cy="144" r={RADIUS}
          className={`fill-none transition-all duration-1000 ease-linear ${color}`}
          strokeWidth="12"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center">{children}</div>
    </div>
  );
}

export default function Timers() {
  const { timer, startTimer, pauseTimer, resumeTimer, stopTimer, setOnFinish } = useTimer();
  const { user } = useAuth();
  const { addSession } = useExamData();

  const [studySubject, setStudySubject] = useLocalStorage('exampilot_study_subject', '');
  const studySubjectRef = useRef(studySubject);
  useEffect(() => { studySubjectRef.current = studySubject; }, [studySubject]);

  const addSessionRef = useRef(addSession);
  useEffect(() => { addSessionRef.current = addSession; }, [addSession]);

  const subjects = user?.subjects ?? [];

  const [pomSettings, setPomSettings] = useLocalStorage('exampilot_pomodoro_settings', {
    focusMin: 25,
    shortMin: 5,
    longMin: 15,
    sessionsBeforeLong: 4,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pomPhase, setPomPhase] = useState<PomPhase>('focus');
  const [pomSession, setPomSession] = useState(1);
  const advancePomRef = useRef<() => void>(() => {});

  const getPhaseSecs = useCallback((phase: PomPhase, s = pomSettings) => {
    if (phase === 'focus') return s.focusMin * 60;
    if (phase === 'shortBreak') return s.shortMin * 60;
    return s.longMin * 60;
  }, [pomSettings]);

  useEffect(() => {
    advancePomRef.current = () => {
      if (pomPhase === 'focus' && studySubjectRef.current) {
        const session: StudySession = {
          id: Date.now().toString(),
          subject: studySubjectRef.current,
          durationSeconds: getPhaseSecs('focus'),
          date: new Date().toISOString(),
          type: 'pomodoro',
        };
        addSessionRef.current(session);
      }

      let nextPhase: PomPhase;
      let nextSess: number;
      if (pomPhase === 'focus') {
        if (pomSession >= pomSettings.sessionsBeforeLong) {
          nextPhase = 'longBreak'; nextSess = 1;
        } else {
          nextPhase = 'shortBreak'; nextSess = pomSession + 1;
        }
      } else {
        nextPhase = 'focus';
        nextSess = pomPhase === 'longBreak' ? 1 : pomSession;
      }
      setPomPhase(nextPhase);
      setPomSession(nextSess);
      const secs = getPhaseSecs(nextPhase);
      startTimer('pomodoro', PHASE_LABEL[nextPhase], secs, secs);
    };
  }, [pomPhase, pomSession, pomSettings, getPhaseSecs, startTimer]);

  useEffect(() => {
    setOnFinish(() => advancePomRef.current());
    return () => setOnFinish(null);
  }, [setOnFinish]);

  const pomIsActive = timer?.kind === 'pomodoro';
  const pomSecs = pomIsActive ? timer!.seconds : getPhaseSecs(pomPhase);
  const pomTotal = pomIsActive ? timer!.totalSeconds : getPhaseSecs(pomPhase);
  const pomProgress = pomTotal > 0 ? ((pomTotal - pomSecs) / pomTotal) * 100 : 0;
  const pomColor = pomPhase === 'focus' ? 'stroke-primary' : pomPhase === 'shortBreak' ? 'stroke-green-500' : 'stroke-orange-500';

  const startPomodoro = () => {
    const secs = getPhaseSecs(pomPhase);
    startTimer('pomodoro', PHASE_LABEL[pomPhase], secs, secs);
  };

  const resetPomodoro = () => {
    stopTimer();
    setPomPhase('focus');
    setPomSession(1);
  };

  const [cdH, setCdH] = useState(0);
  const [cdM, setCdM] = useState(10);
  const [cdS, setCdS] = useState(0);

  const cdIsActive = timer?.kind === 'countdown';
  const cdSecs = cdIsActive ? timer!.seconds : cdH * 3600 + cdM * 60 + cdS;
  const cdTotal = cdIsActive ? timer!.totalSeconds : cdH * 3600 + cdM * 60 + cdS;
  const cdProgress = cdTotal > 0 ? ((cdTotal - cdSecs) / cdTotal) * 100 : 0;

  const cdSavedRef = useRef(false);
  useEffect(() => {
    if (timer?.kind === 'countdown' && timer.seconds === 0 && !timer.isRunning) {
      if (!cdSavedRef.current && timer.totalSeconds > 0 && studySubjectRef.current) {
        cdSavedRef.current = true;
        addSessionRef.current({
          id: Date.now().toString(),
          subject: studySubjectRef.current,
          durationSeconds: timer.totalSeconds,
          date: new Date().toISOString(),
          type: 'countdown',
        });
      }
    } else if (timer?.kind === 'countdown' && timer.isRunning) {
      cdSavedRef.current = false;
    }
  }, [timer]);

  const startCountdown = () => {
    const total = cdH * 3600 + cdM * 60 + cdS;
    if (total > 0) {
      cdSavedRef.current = false;
      startTimer('countdown', 'Timer', total, total);
    }
  };

  const [laps, setLaps] = useState<{ lapTime: number; total: number }[]>([]);

  const swIsActive = timer?.kind === 'stopwatch';
  const swSecs = swIsActive ? timer!.seconds : 0;
  const lastLapTotal = laps.length > 0 ? laps[laps.length - 1].total : 0;

  const addLap = () => {
    if (!swIsActive) return;
    setLaps(prev => [...prev, { lapTime: swSecs - lastLapTotal, total: swSecs }]);
  };

  const resetStopwatch = () => {
    if (swIsActive && swSecs > 0 && studySubjectRef.current) {
      addSessionRef.current({
        id: Date.now().toString(),
        subject: studySubjectRef.current,
        durationSeconds: swSecs,
        date: new Date().toISOString(),
        type: 'stopwatch',
      });
    }
    stopTimer();
    setLaps([]);
  };

  const ControlBtn = ({ kind, onStart, onResume }: { kind: string; onStart: () => void; onResume?: () => void }) => {
    const isKind = timer?.kind === kind;
    if (isKind && timer?.isRunning) {
      return (
        <Button size="lg" className="rounded-full w-16 h-16 p-0" onClick={pauseTimer}>
          <Pause className="w-6 h-6 fill-current" />
        </Button>
      );
    }
    return (
      <Button size="lg" className="rounded-full w-16 h-16 p-0" onClick={isKind ? (onResume ?? resumeTimer) : onStart}>
        <Play className="w-6 h-6 fill-current ml-1" />
      </Button>
    );
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-3xl font-bold">Timers</h1>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">Studying:</span>
          <Select value={studySubject} onValueChange={setStudySubject}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select a subject…" />
            </SelectTrigger>
            <SelectContent>
              {subjects.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {studySubject && (
            <Button variant="ghost" size="sm" className="text-muted-foreground px-2"
              onClick={() => setStudySubject('')}>Clear</Button>
          )}
        </div>
      </div>

      {!studySubject && (
        <p className="text-sm text-muted-foreground -mt-4">
          Select a subject above to have your sessions counted in Subject Progress on the Dashboard.
        </p>
      )}

      <Tabs defaultValue="pomodoro" className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto">
          <TabsTrigger value="pomodoro">Pomodoro</TabsTrigger>
          <TabsTrigger value="countdown">Timer</TabsTrigger>
          <TabsTrigger value="stopwatch">Stopwatch</TabsTrigger>
        </TabsList>

        <TabsContent value="pomodoro" className="mt-8 space-y-4">
          <Card className="border-none shadow-none bg-transparent">
            <CardContent className="flex flex-col items-center py-8">
              <Ring progress={pomProgress} color={pomColor}>
                <span className="text-6xl font-bold tracking-tight tabular-nums">{fmt(pomSecs)}</span>
                <span className="text-muted-foreground mt-2 font-medium">{PHASE_LABEL[pomPhase]}</span>
                <span className="text-xs text-muted-foreground mt-0.5">
                  Session {pomSession} of {pomSettings.sessionsBeforeLong}
                </span>
              </Ring>
              <div className="flex gap-4 mt-8">
                <ControlBtn kind="pomodoro" onStart={startPomodoro} />
                <Button size="lg" variant="outline" className="rounded-full w-16 h-16 p-0" onClick={resetPomodoro}>
                  <RotateCcw className="w-6 h-6" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full gap-2 text-muted-foreground hover:text-foreground justify-center">
                <Settings2 className="w-4 h-4" />
                Pomodoro Settings
                <ChevronDown className={`w-4 h-4 transition-transform ${settingsOpen ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Card className="mt-2">
                <CardContent className="p-6 grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Focus duration (min)</Label>
                    <Input type="number" min="1" max="120" value={pomSettings.focusMin}
                      onChange={e => setPomSettings(s => ({ ...s, focusMin: Math.max(1, parseInt(e.target.value) || 25) }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Short break (min)</Label>
                    <Input type="number" min="1" max="60" value={pomSettings.shortMin}
                      onChange={e => setPomSettings(s => ({ ...s, shortMin: Math.max(1, parseInt(e.target.value) || 5) }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Long break (min)</Label>
                    <Input type="number" min="1" max="120" value={pomSettings.longMin}
                      onChange={e => setPomSettings(s => ({ ...s, longMin: Math.max(1, parseInt(e.target.value) || 15) }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Sessions before long break</Label>
                    <Input type="number" min="1" max="10" value={pomSettings.sessionsBeforeLong}
                      onChange={e => setPomSettings(s => ({ ...s, sessionsBeforeLong: Math.max(1, parseInt(e.target.value) || 4) }))} />
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        </TabsContent>

        <TabsContent value="countdown" className="mt-8">
          <Card className="border-none shadow-none bg-transparent">
            <CardContent className="flex flex-col items-center py-8">
              {cdIsActive ? (
                <Ring progress={cdProgress}>
                  <span className="text-6xl font-bold tracking-tight tabular-nums">{fmtLong(cdSecs)}</span>
                  <span className="text-muted-foreground mt-2 font-medium">Timer</span>
                </Ring>
              ) : (
                <div className="flex items-end gap-2 mb-4">
                  {[{ label: 'HH', val: cdH, set: setCdH, max: 23 }, { label: 'MM', val: cdM, set: setCdM, max: 59 }, { label: 'SS', val: cdS, set: setCdS, max: 59 }].map((field, i) => (
                    <>
                      {i > 0 && <span key={`sep-${i}`} className="text-4xl font-bold mb-2 text-muted-foreground">:</span>}
                      <div key={field.label} className="flex flex-col items-center gap-1">
                        <span className="text-xs text-muted-foreground font-medium">{field.label}</span>
                        <Input
                          type="number" min="0" max={field.max}
                          className="w-24 text-center text-4xl font-mono h-16"
                          value={field.val.toString().padStart(2, '0')}
                          onChange={e => field.set(Math.max(0, Math.min(field.max, parseInt(e.target.value) || 0)))}
                        />
                      </div>
                    </>
                  ))}
                </div>
              )}
              <div className={`flex gap-4 ${cdIsActive ? 'mt-8' : 'mt-6'}`}>
                <ControlBtn kind="countdown" onStart={startCountdown} />
                <Button size="lg" variant="outline" className="rounded-full w-16 h-16 p-0" onClick={stopTimer}>
                  <RotateCcw className="w-6 h-6" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stopwatch" className="mt-8">
          <Card className="border-none shadow-none bg-transparent">
            <CardContent className="flex flex-col items-center py-8">
              <div className="text-8xl font-bold tracking-tight tabular-nums mb-10">{fmtLong(swSecs)}</div>
              <div className="flex gap-4 mb-8">
                <ControlBtn kind="stopwatch" onStart={() => startTimer('stopwatch', 'Stopwatch', 0, 0)} />
                {swIsActive && (
                  <Button size="lg" variant="secondary" className="rounded-full w-16 h-16 p-0" onClick={addLap}>
                    <Flag className="w-5 h-5" />
                  </Button>
                )}
                <Button size="lg" variant="outline" className="rounded-full w-16 h-16 p-0" onClick={resetStopwatch}>
                  <RotateCcw className="w-6 h-6" />
                </Button>
              </div>
              {laps.length > 0 && (
                <div className="w-full max-w-sm border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
                      <tr>
                        <th className="px-4 py-2 text-left">Lap</th>
                        <th className="px-4 py-2 text-right">Lap time</th>
                        <th className="px-4 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...laps].reverse().map((lap, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-4 py-2 font-medium">{laps.length - i}</td>
                          <td className="px-4 py-2 text-right font-mono">{fmtLong(lap.lapTime)}</td>
                          <td className="px-4 py-2 text-right font-mono text-muted-foreground">{fmtLong(lap.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
