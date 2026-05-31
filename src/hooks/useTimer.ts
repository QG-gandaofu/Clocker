import { useCallback, useEffect, useRef, useState } from "react";

export function useTimer() {
  const [remaining, setRemaining] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const endTimeRef = useRef<number>(0);
  const onEndRef = useRef<(() => void) | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback((seconds: number, onEnd?: () => void) => {
    clearTimer();
    setRemaining(seconds);
    setIsRunning(true);
    endTimeRef.current = Date.now() + seconds * 1000;
    onEndRef.current = onEnd ?? null;

    intervalRef.current = setInterval(() => {
      const left = Math.max(0, Math.round((endTimeRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearTimer();
        setIsRunning(false);
        onEndRef.current?.();
      }
    }, 100);
  }, [clearTimer]);

  const stop = useCallback(() => {
    clearTimer();
    setIsRunning(false);
    setRemaining(0);
  }, [clearTimer]);

  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  return { remaining, isRunning, start, stop };
}
