import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';

export type TimerKind = 'pomodoro' | 'countdown' | 'stopwatch';

export interface TimerState {
  kind: TimerKind;
  label: string;
  isRunning: boolean;
  seconds: number;
  totalSeconds: number;
}

interface TimerContextType {
  timer: TimerState | null;
  startTimer: (kind: TimerKind, label: string, seconds: number, totalSeconds: number) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => void;
  updateTimer: (updates: Partial<TimerState>) => void;
  setOnFinish: (cb: (() => void) | null) => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function playRing() {
  try {
    const ctx = new window.AudioContext();
    const freqs = [880, 1100, 880];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.28;
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  } catch {
    // AudioContext may be blocked before user gesture — silent fail
  }
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<TimerState | null>(null);
  const onFinishRef = useRef<(() => void) | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearMyInterval = () => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    if (!timer?.isRunning) {
      clearMyInterval();
      return;
    }

    intervalRef.current = setInterval(() => {
      setTimer(prev => {
        if (!prev || !prev.isRunning) return prev;

        if (prev.kind === 'stopwatch') {
          return { ...prev, seconds: prev.seconds + 1 };
        }

        if (prev.seconds <= 1) {
          playRing();
          setTimeout(() => onFinishRef.current?.(), 50);
          return { ...prev, seconds: 0, isRunning: false };
        }

        return { ...prev, seconds: prev.seconds - 1 };
      });
    }, 1000);

    return clearMyInterval;
  }, [timer?.isRunning, timer?.kind]);

  const startTimer = useCallback((kind: TimerKind, label: string, seconds: number, totalSeconds: number) => {
    clearMyInterval();
    setTimer({ kind, label, isRunning: true, seconds, totalSeconds });
  }, []);

  const pauseTimer = useCallback(() => setTimer(p => p ? { ...p, isRunning: false } : null), []);
  const resumeTimer = useCallback(() => setTimer(p => p ? { ...p, isRunning: true } : null), []);
  const stopTimer = useCallback(() => { clearMyInterval(); setTimer(null); }, []);
  const updateTimer = useCallback((updates: Partial<TimerState>) => setTimer(p => p ? { ...p, ...updates } : null), []);
  const setOnFinish = useCallback((cb: (() => void) | null) => { onFinishRef.current = cb; }, []);

  return (
    <TimerContext.Provider value={{ timer, startTimer, pauseTimer, resumeTimer, stopTimer, updateTimer, setOnFinish }}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
}
