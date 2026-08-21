import { useState, useEffect, useCallback } from 'react';

// Custom event name for cross-component sync (same tab)
const LS_EVENT = 'exampilot-ls-change';

type LsEvent = CustomEvent<{ key: string; value: unknown }>;

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  // Listen for changes made by OTHER component instances with the same key
  useEffect(() => {
    const handler = (e: Event) => {
      const { key: changedKey, value } = (e as LsEvent).detail;
      if (changedKey === key) {
        setStoredValue(value as T);
      }
    };
    window.addEventListener(LS_EVENT, handler);
    return () => window.removeEventListener(LS_EVENT, handler);
  }, [key]);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue(prev => {
        const next = value instanceof Function ? value(prev) : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
          // Broadcast to every other component using this key
          window.dispatchEvent(
            new CustomEvent(LS_EVENT, { detail: { key, value: next } })
          );
        } catch (err) {
          console.error('useLocalStorage write error', err);
        }
        return next;
      });
    },
    [key]
  );

  return [storedValue, setValue] as const;
}
