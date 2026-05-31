import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { workouts, exercises } from "../lib/commands";
import type { WorkoutSession as WSession, Exercise } from "../lib/commands";
import { useTimer } from "../hooks/useTimer";
import { useWakeLock } from "../hooks/useWakeLock";
import { playRestEnd } from "../lib/sound";
import { formatTimer } from "../lib/utils";
import { useWorkoutStore } from "../lib/workoutStore";

type Phase = "exercising" | "resting" | "finished";

export default function WorkoutSessionPage() {
  const { sessionId: paramSessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const timer = useTimer();
  const wakeLock = useWakeLock();

  const [localSessionId, setLocalSessionId] = useState<string | null>(null);
  const sessionId = paramSessionId || localSessionId;

  const locationState = location.state as { exerciseIds?: string[]; queueId?: string } | null;
  const [readyExerciseIds] = useState<string[] | null>(locationState?.exerciseIds ?? null);
  const [readyQueueId] = useState<string | null>(locationState?.queueId ?? null);
  const [showReady, setShowReady] = useState((readyExerciseIds !== null || readyQueueId !== null) && !paramSessionId);
  const [readyEx, setReadyEx] = useState<Exercise | null>(null);
  const [readyQueue, setReadyQueue] = useState<{ name: string; exercises: { name: string; reps: number; rest: number }[] } | null>(null);

  // Fetch single exercise info for ready phase
  useEffect(() => {
    if (!showReady) return;
    if (readyExerciseIds && readyExerciseIds.length > 0 && !readyEx) {
      exercises.list().then((all) => {
        const found = all.find((ex) => ex.id === readyExerciseIds[0]);
        if (found) setReadyEx(found);
      });
    }
    if (readyQueueId && !readyQueue) {
      import("../lib/commands").then(({ queues }) =>
        queues.list().then((all) => {
          const q = all.find((x) => x.id === readyQueueId);
          if (q) {
            setReadyQueue({
              name: q.name,
              exercises: q.exercises.map((e) => ({
                name: e.exercise_name,
                reps: 0,
                rest: e.rest_after_seconds,
              })),
            });
          }
        })
      );
    }
  }, [showReady, readyExerciseIds, readyEx, readyQueueId, readyQueue]);

  const [session, setSession] = useState<WSession | null>(null);
  const [currentExIdx, setCurrentExIdx] = useState(0);
  const [currentSetIdx, setCurrentSetIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("exercising");
  const [exerciseTimer, setExerciseTimer] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [childLocked, setChildLocked] = useState(true);
  const [fillProgress, setFillProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pausedRestRemaining, setPausedRestRemaining] = useState(0);
  const [progressWidth, setProgressWidth] = useState(0);
  const [setInfo, setSetInfo] = useState<{ exerciseName: string; repsPerSet: number; setNumber: number; duration: number; restActual?: number } | null>(null);

  const exerciseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const beepedRef = useRef(false);
  const restEndRef = useRef(0);

  useEffect(() => {
    if (!sessionId) return;
    loadSession(sessionId);
  }, [sessionId]);

  // Hide nav during ready phase and active workout
  useEffect(() => {
    if ((!loading && session) || showReady) {
      useWorkoutStore.getState().setActive(true);
      if (!loading && session) wakeLock.request();
    }
    return () => {
      wakeLock.release();
      useWorkoutStore.getState().setActive(false);
    };
  }, [loading, session, showReady]);

  // Disable scroll on workout page
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".app-content");
    if (el) {
      el.style.overflow = "hidden";
      el.style.touchAction = "none";
    }
    return () => {
      if (el) {
        el.style.overflow = "";
        el.style.touchAction = "";
      }
    };
  }, []);

  // Back button prevention when child-locked
  useEffect(() => {
    if (phase === "finished" || !childLocked || showReady) return;
    window.history.pushState(null, "", window.location.href);
    const handler = () => {
      window.history.pushState(null, "", window.location.href);
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, [phase, childLocked, showReady]);

  // Fill-based unlock (water ripple) + auto-lock
  const fillTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearFillTimer = () => {
    if (fillTimerRef.current) {
      clearInterval(fillTimerRef.current);
      fillTimerRef.current = null;
    }
  };

  const startUnlockFill = () => {
    clearFillTimer();
    setFillProgress(0);
    const start = Date.now();
    fillTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const p = Math.min(elapsed / 1500, 1);
      setFillProgress(p);
      if (p >= 1) {
        clearFillTimer();
        setChildLocked(false);
        // Begin auto-lock unfill after a brief pause
        setTimeout(() => {
          const lockStart = Date.now();
          fillTimerRef.current = setInterval(() => {
            const elapsed = Date.now() - lockStart;
            const p = Math.max(1 - elapsed / 5000, 0);
            setFillProgress(p);
            if (p <= 0) {
              clearFillTimer();
              setChildLocked(true);
            }
          }, 50);
        }, 200);
      }
    }, 50);
  };

  const cancelFill = () => {
    clearFillTimer();
    setFillProgress(0);
  };

  const loadSession = async (id: string) => {
    try {
      let s = await workouts.getSession(id);
      if (!s.exercises.length) {
        // First load - create or re-fetch
        s = await workouts.getSession(id);
      }
      setSession(s);
      // Find first uncompleted exercise/set
      for (let ei = 0; ei < s.exercises.length; ei++) {
        const ex = s.exercises[ei];
        for (let si = 0; si < ex.sets.length; si++) {
          const set = ex.sets[si];
          if (set.status === "pending") {
            setCurrentExIdx(ei);
            setCurrentSetIdx(si);
            setPhase("exercising");
            setLoading(false);
            return;
          }
          if (set.status === "active" && !set.exercise_completed_at) {
            // Resuming mid-exercise
            setCurrentExIdx(ei);
            setCurrentSetIdx(si);
            setPhase("exercising");
            if (set.exercise_started_at) {
              const elapsed = Math.round((Date.now() - new Date(set.exercise_started_at).getTime()) / 1000);
              setExerciseTimer(elapsed);
            }
            setLoading(false);
            return;
          }
          if (set.status === "completed" && !set.rest_completed_at && set.rest_started_at) {
            // Resuming during rest
            const elapsed = Math.round((Date.now() - new Date(set.rest_started_at).getTime()) / 1000);
            const restSecs = ex.rest_seconds;
            const remaining = Math.max(0, restSecs - elapsed);
            setCurrentExIdx(ei);
            setCurrentSetIdx(si);
            setPhase("resting");
            timer.start(remaining, handleRestEnd);
            if (remaining > 0) beepedRef.current = false;
            setLoading(false);
            return;
          }
        }
      }
      // All complete
      setPhase("finished");
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const currentEx = session?.exercises[currentExIdx];
  const currentSet = currentEx?.sets[currentSetIdx];

  // Exercise timer (counts up)
  useEffect(() => {
    if (phase === "exercising" && !paused) {
      exerciseTimerRef.current = setInterval(() => {
        setExerciseTimer((t) => t + 1);
      }, 1000);
    } else {
      if (exerciseTimerRef.current) {
        clearInterval(exerciseTimerRef.current);
        exerciseTimerRef.current = null;
      }
    }
    return () => {
      if (exerciseTimerRef.current) {
        clearInterval(exerciseTimerRef.current);
      }
    };
  }, [phase, paused]);

  // Smooth rest progress via rAF (60fps)
  useEffect(() => {
    if (phase !== "resting" || paused || restTotal === 0) {
      setProgressWidth(0);
      return;
    }
    if (restEndRef.current === 0) {
      restEndRef.current = Date.now() + restTotal * 1000;
    }
    let raf: number;
    const animate = () => {
      const remaining = Math.max(0, restEndRef.current - Date.now());
      const elapsed = restTotal * 1000 - remaining;
      setProgressWidth(Math.min(elapsed / (restTotal * 1000), 1));
      if (remaining > 0) {
        raf = requestAnimationFrame(animate);
      }
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [phase, restTotal, paused]);

  const handleRestEnd = useCallback(() => {
    playRestEnd();
    beepedRef.current = true;
  }, []);

  const completeCurrentSet = async () => {
    if (!currentSet || !session) return;
    try {
      await workouts.completeSet(currentSet.id);
      // Refresh session to update progress display
      const refreshed = await workouts.getSession(session.id);
      setSession(refreshed);

      // Last set of the last exercise — no rest, finish directly
      if (currentSetIdx + 1 >= (currentEx?.num_sets ?? 0) &&
          currentExIdx + 1 >= refreshed.exercises.length) {
        const updated = await workouts.completeSession(session.id);
        setSession(updated);
        setPhase("finished");
        useWorkoutStore.getState().setActive(false);
        return;
      }

      await workouts.startRest(currentSet.id);
      // Queue sessions: use custom_rest_seconds for the last set of each exercise
      const isLastSet = currentSetIdx + 1 >= (currentEx?.num_sets ?? 0);
      const restSeconds = isLastSet && currentEx?.custom_rest_seconds != null
        ? currentEx.custom_rest_seconds
        : (currentEx?.rest_seconds ?? 60);
      setRestTotal(restSeconds);
      restEndRef.current = Date.now() + restSeconds * 1000;
      beepedRef.current = false;
      timer.start(restSeconds, handleRestEnd);
      setPhase("resting");
    } catch (e) {
      console.error(e);
    }
  };

  const nextSet = async () => {
    if (!currentSet || !session) return;
    try {
      await workouts.completeRest(currentSet.id);

      // Check if there are more sets in this exercise
      if (currentSetIdx + 1 < (currentEx?.num_sets ?? 0)) {
        // Handle the next set
        const nextSetData = currentEx?.sets[currentSetIdx + 1];
        if (nextSetData) {
          await workouts.startSet(nextSetData.id);
        }
        setCurrentSetIdx((i) => i + 1);
        setExerciseTimer(0);
        setPhase("exercising");
        return;
      }

      // Check if there are more exercises
      if (currentExIdx + 1 < (session?.exercises.length ?? 0)) {
        const nextExIdx = currentExIdx + 1;
        const nextEx = session?.exercises[nextExIdx];
        if (nextEx) {
          const firstSet = nextEx.sets[0];
          if (firstSet) {
            await workouts.startSet(firstSet.id);
          }
        }
        setCurrentExIdx(nextExIdx);
        setCurrentSetIdx(0);
        setExerciseTimer(0);
        setPhase("exercising");
        return;
      }

      // All done
      const updated = await workouts.completeSession(session.id);
      setSession(updated);
      setPhase("finished");
      useWorkoutStore.getState().setActive(false);
    } catch (e) {
      console.error(e);
    }
  };

  const skipRest = () => {
    timer.stop();
    nextSet();
  };

  const togglePause = () => {
    setPaused((prev) => {
      if (prev) {
        // Resuming
        if (phase === "resting" && pausedRestRemaining > 0) {
          restEndRef.current = Date.now() + pausedRestRemaining * 1000;
          timer.start(pausedRestRemaining, handleRestEnd);
        }
        return false;
      } else {
        // Pausing
        if (phase === "resting") {
          setPausedRestRemaining(timer.remaining);
          restEndRef.current = 0;
          timer.stop();
        }
        return true;
      }
    });
  };

  const finishSession = async () => {
    if (!session) return;
    try {
      await workouts.completeSession(session.id);
    } catch (e) {
      console.error(e);
    }
    useWorkoutStore.getState().setActive(false);
    wakeLock.release();
    navigate("/history");
  };

  if (!showReady && loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <md-circular-progress indeterminate />
      </div>
    );
  }

  if (!showReady && (!session || !currentEx || !currentSet)) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "var(--md-sys-color-on-surface-variant)" }}>
        <p>无法加载训练会话</p>
        <md-outlined-button onClick={() => navigate("/")} style={{ marginTop: 16 }}>
          返回首页
        </md-outlined-button>
      </div>
    );
  }

  if (!showReady && phase === "finished") {
    const totalSets = session!.exercises.reduce((s, e) => s + e.sets.length, 0);
    return (
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        minHeight: "calc(100dvh - 80px)", padding: "24px",
      }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginTop: 20 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: "var(--md-sys-color-primary)" }}>
            check_circle
          </span>
          <h2 style={{ fontSize: 26, fontWeight: 600 }}>训练完成!</h2>
          <p style={{ color: "var(--md-sys-color-on-surface-variant)", fontSize: 14 }}>
            运动 {formatTimer(session!.total_exercise_seconds)} · 休息 {formatTimer(session!.total_rest_seconds)} · 共{totalSets}组
          </p>
        </div>

        {/* Exercise breakdown */}
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8, marginTop: 24 }}>
          {session!.exercises.map((ex) => {
            const completed = ex.sets.filter(st => st.status === "completed");
            const avgDuration = completed.length > 0
              ? Math.round(completed.reduce((s, st) => s + (st.duration_seconds ?? 0), 0) / completed.length)
              : 0;
            const avgRest = completed.length > 0
              ? Math.round(completed.reduce((s, st) => s + (st.rest_seconds_actual ?? 0), 0) / completed.length)
              : 0;
            return (
              <div key={ex.id} style={{
                background: "var(--md-sys-color-surface-container)",
                borderRadius: 12, padding: "12px 16px",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 500 }}>{ex.exercise_name}</span>
                  <span style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>
                    {completed.length}/{ex.num_sets} 组
                  </span>
                </div>
                <div style={{ display: "flex", gap: 16, marginTop: 6, fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
                  {avgDuration > 0 && <span>平均 {avgDuration}秒/组</span>}
                  {avgRest > 0 && <span>平均休息 {avgRest}秒</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{
          width: "100%", flex: 1, display: "flex", flexDirection: "column",
          justifyContent: "flex-end", gap: 12,
          paddingBottom: "calc(16px + env(safe-area-inset-bottom))", marginTop: 24,
        }}>
          <md-filled-button
            style={{ width: "100%", height: 56, fontSize: 18, borderRadius: 28 }}
            onClick={finishSession}
          >
            查看记录
          </md-filled-button>
          <md-outlined-button
            style={{ width: "100%", height: 56, fontSize: 18, borderRadius: 28 }}
            onClick={() => { useWorkoutStore.getState().setActive(false); navigate("/"); }}
          >
            返回首页
          </md-outlined-button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "center", minHeight: "calc(100dvh - 80px)", paddingTop: 20, paddingBottom: 330 }}>
      {/* Exercise info */}
      {showReady && readyQueue ? (
        <div style={{
          width: "100%",
          background: "var(--md-sys-color-surface-container)",
          borderRadius: 16,
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>{readyQueue.name}</h2>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
              {readyQueue.exercises.length} 项
            </div>
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {readyQueue.exercises.map((ex, i) => (
              <span key={i} style={{
                fontSize: 12, padding: "2px 8px", borderRadius: 4,
                background: "var(--md-sys-color-primary-container)",
                color: "var(--md-sys-color-on-primary-container)",
              }}>
                {ex.name}{i < readyQueue.exercises.length - 1 ? ` → 休${ex.rest}s` : ""}
              </span>
            ))}
          </div>
        </div>
      ) : showReady && readyEx ? (
        <div style={{
          width: "100%",
          background: "var(--md-sys-color-surface-container)",
          borderRadius: 16,
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h2 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>{readyEx.name}</h2>
          </div>
          <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ fontSize: 20, fontWeight: 600, color: "var(--md-sys-color-primary)" }}>
              {readyEx.reps_per_set} 个
            </div>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
              {readyEx.num_sets} 组 · 组休 {readyEx.rest_seconds}秒
            </div>
          </div>
        </div>
      ) : session && currentEx ? (
        <div style={{
          width: "100%",
          background: "var(--md-sys-color-surface-container)",
          borderRadius: 16,
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
              第 {currentExIdx + 1}/{session.exercises.length} 项 · 第 {currentSetIdx + 1}/{currentEx.num_sets} 组
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>{currentEx.exercise_name}</h2>
          </div>
          <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ fontSize: 20, fontWeight: 600, color: "var(--md-sys-color-primary)" }}>
              {currentEx.reps_per_set} 个
            </div>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
              组休 {currentEx.rest_seconds}秒
            </div>
          </div>
        </div>
      ) : null}

      {/* Timer + progress fixed-height container */}
      <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 24, minHeight: 290, justifyContent: "center" }}>
        {showReady && (
          <div style={{
            width: 200, height: 200, borderRadius: "50%",
            background: "var(--md-sys-color-primary-container)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexDirection: "column",
          }}>
            <span style={{ fontSize: 48, fontWeight: 700, color: "var(--md-sys-color-on-primary-container)" }}>
              00:00
            </span>
            <span style={{ fontSize: 13, color: "var(--md-sys-color-on-primary-container)", opacity: 0.7 }}>
              等待开始
            </span>
          </div>
        )}

        {!showReady && phase === "exercising" && (
          <div style={{
            width: 200, height: 200, borderRadius: "50%",
            background: "var(--md-sys-color-primary-container)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexDirection: "column",
          }}>
            <span style={{ fontSize: 48, fontWeight: 700, color: "var(--md-sys-color-on-primary-container)" }}>
              {formatTimer(exerciseTimer)}
            </span>
            <span style={{ fontSize: 13, color: "var(--md-sys-color-on-primary-container)", opacity: 0.7 }}>
              运动中
            </span>
          </div>
        )}

        {!showReady && phase === "resting" && (
          <>
            <div style={{
              width: 200, height: 200, borderRadius: "50%",
              background: "var(--md-sys-color-secondary-container)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexDirection: "column",
            }}>
              <span style={{ fontSize: 48, fontWeight: 700, color: "var(--md-sys-color-on-secondary-container)" }}>
                {formatTimer(timer.remaining)}
              </span>
              <span style={{ fontSize: 13, color: "var(--md-sys-color-on-secondary-container)", opacity: 0.7 }}>
                组间休息
              </span>
            </div>

            {/* Smooth progress bar (rAF 60fps) */}
            <div style={{ width: "80%", height: 4, borderRadius: 2, background: "var(--md-sys-color-outline-variant)", overflow: "hidden" }}>
              <div style={{
                width: `${progressWidth * 100}%`,
                height: "100%",
                background: "var(--md-sys-color-primary)",
                borderRadius: 2,
              }} />
            </div>
          </>
        )}
      </div>

      {/* Overall progress */}
      {showReady && readyQueue && (
        <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {readyQueue.exercises.map((_, si) => (
            <div key={si} style={{
              width: 28, height: 24, borderRadius: 6,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, fontWeight: 600,
              background: "var(--md-sys-color-surface-container)",
              color: "var(--md-sys-color-on-surface-variant)",
            }}>
              {si + 1}
            </div>
          ))}
        </div>
      )}
      {showReady && readyEx && (
        <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {Array.from({ length: readyEx.num_sets }).map((_, si) => (
            <div key={si} style={{
              width: 28, height: 24, borderRadius: 6,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, fontWeight: 600,
              background: "var(--md-sys-color-surface-container)",
              color: "var(--md-sys-color-on-surface-variant)",
            }}>
              {si + 1}
            </div>
          ))}
        </div>
      )}
      {!showReady && session && (
        <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {session.exercises.map((ex, ei) => (
            <div key={ex.id} style={{
              display: "flex", alignItems: "center", gap: 4,
            }}>
              {Array.from({ length: ex.num_sets }).map((_, si) => {
                const set = ex.sets[si];
                let bg = "var(--md-sys-color-surface-container)";
                let fg = "var(--md-sys-color-on-surface-variant)";
                if (set?.status === "completed") {
                  bg = "var(--md-sys-color-primary)";
                  fg = "var(--md-sys-color-on-primary)";
                }
                if (ei === currentExIdx && si === currentSetIdx) {
                  bg = "var(--md-sys-color-tertiary)";
                  fg = "var(--md-sys-color-on-tertiary)";
                }
                return <div key={si} style={{
                  width: 28, height: 24, borderRadius: 6,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 600, cursor: "pointer",
                  background: bg, color: fg,
                }} onClick={() => {
                  if (set?.duration_seconds != null) {
                    setSetInfo({ exerciseName: ex.exercise_name, repsPerSet: ex.reps_per_set, setNumber: si + 1, duration: set.duration_seconds, restActual: set.rest_seconds_actual ?? undefined });
                  }
                }}>
                  {si + 1}
                </div>;
              })}
            </div>
          ))}
        </div>
      )}

      {/* Fixed bottom bar */}
      {showReady ? (
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0,
          padding: "8px 16px", paddingBottom: "calc(8px + env(safe-area-inset-bottom))",
          background: "var(--md-sys-color-surface)",
        }}>
          <div
            onClick={async () => {
              try {
                const session = readyQueueId
                  ? await workouts.createSessionFromQueue(readyQueueId)
                  : readyExerciseIds
                    ? await workouts.createSession(readyExerciseIds)
                    : null;
                if (!session) return;
                setLocalSessionId(session.id);
                setShowReady(false);
              } catch (e) {
                console.error(e);
              }
            }}
            style={{
              width: "100%", height: 288, borderRadius: 28, cursor: "pointer",
              background: "var(--md-sys-color-primary-container)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              fontSize: 24, fontWeight: 500, color: "var(--md-sys-color-on-primary-container)",
              userSelect: "none", WebkitUserSelect: "none",
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 32 }}>fitness_center</span>
            <span>开始训练</span>
          </div>
        </div>
      ) : (
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0,
          padding: "8px 16px", paddingBottom: "calc(8px + env(safe-area-inset-bottom))",
          background: "var(--md-sys-color-surface)",
          display: "flex", flexDirection: "column", gap: 8,
          userSelect: "none", WebkitUserSelect: "none",
        }}>
          {/* Queue position indicator */}
          {session && currentEx && (
            <div style={{
              textAlign: "center", fontSize: 12,
              color: "var(--md-sys-color-on-surface-variant)",
              paddingBottom: 4,
            }}>
              第 {currentExIdx + 1}/{session.exercises.length} 项 · 第 {currentSetIdx + 1}/{currentEx.num_sets} 组
            </div>
          )}
          {/* Row 1: unlock + pause */}
          <div style={{ display: "flex", gap: 8 }}>
            {/* Unlock button */}
            <div
              onClick={() => {
                if (!childLocked) {
                  useWorkoutStore.getState().setActive(false);
                  navigate("/");
                }
              }}
              onTouchStart={childLocked ? startUnlockFill : undefined}
              onTouchEnd={childLocked ? cancelFill : undefined}
              onTouchCancel={childLocked ? cancelFill : undefined}
              onMouseDown={childLocked ? startUnlockFill : undefined}
              onMouseUp={childLocked ? cancelFill : undefined}
              onMouseLeave={childLocked ? cancelFill : undefined}
              style={{
                flex: 1, height: 140, borderRadius: 28, overflow: "hidden",
                position: "relative",
                background: "var(--md-sys-color-surface-container)",
                cursor: "pointer", userSelect: "none", WebkitUserSelect: "none",
              }}
            >
              {/* Fill overlay */}
              {fillProgress > 0 && (
                <div style={{
                  position: "absolute", left: 0, top: 0, bottom: 0,
                  width: `${fillProgress * 100}%`,
                  background: "var(--md-sys-color-primary-container)",
                  transition: "width 50ms linear",
                }} />
              )}
              {/* Content */}
              <div style={{
                position: "relative", zIndex: 1,
                width: "100%", height: "100%",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                fontSize: 20, color: childLocked ? "var(--md-sys-color-on-surface-variant)" : "var(--md-sys-color-tertiary)",
              }}>
                {childLocked ? (
                  <>
                    <span className="material-symbols-outlined" style={{ fontSize: 24 }}>lock</span>
                    <span>长按解锁</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined" style={{ fontSize: 24 }}>lock_open</span>
                    <span>退出训练</span>
                  </>
                )}
              </div>
            </div>

            {/* Pause / Continue button */}
            <div
              onClick={togglePause}
              style={{
                flex: 1, height: 140, borderRadius: 28,
                background: "var(--md-sys-color-surface-container)",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                cursor: "pointer", userSelect: "none", WebkitUserSelect: "none",
                fontSize: 20, color: "var(--md-sys-color-on-surface-variant)",
              }}
            >
              {paused ? (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 24 }}>play_arrow</span>
                  <span>继续</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 24 }}>pause</span>
                  <span>暂停</span>
                </>
              )}
            </div>
          </div>

          {/* Row 2: action button or paused indicator */}
          {paused ? (
            <div style={{
              width: "100%", height: 140, borderRadius: 28,
              background: "var(--md-sys-color-surface-container)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              fontSize: 22, color: "var(--md-sys-color-on-surface-variant)",
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 28 }}>pause_circle</span>
              <span>已暂停</span>
            </div>
          ) : (
            <div
              onClick={phase === "exercising" ? completeCurrentSet : (timer.remaining > 0 ? skipRest : nextSet)}
              style={{
                width: "100%", height: 140, borderRadius: 28,
                background: "var(--md-sys-color-primary-container)",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                cursor: "pointer", userSelect: "none", WebkitUserSelect: "none",
                fontSize: 24, fontWeight: 500, color: "var(--md-sys-color-on-primary-container)",
              }}
            >
              {phase === "exercising" && (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 28 }}>fitness_center</span>
                  <span>完成本组</span>
                </>
              )}
              {phase === "resting" && timer.remaining > 0 && (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 28 }}>skip_next</span>
                  <span>跳过休息</span>
                </>
              )}
              {phase === "resting" && timer.remaining === 0 && (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 28 }}>play_arrow</span>
                  <span>开始下一组</span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Set info popup */}
      {setInfo && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200,
        }} onClick={() => setSetInfo(null)}>
          <div style={{
            background: "var(--md-sys-color-surface)", borderRadius: 16,
            padding: "24px 28px", maxWidth: 280, width: "90%",
            boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 12 }}>
              {setInfo.exerciseName} · 第{setInfo.setNumber}组
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--md-sys-color-on-surface-variant)" }}>个数</span>
                <span style={{ fontWeight: 500 }}>{setInfo.repsPerSet} 个</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--md-sys-color-on-surface-variant)" }}>用时</span>
                <span style={{ fontWeight: 500 }}>{formatTimer(setInfo.duration)}</span>
              </div>
              {setInfo.restActual != null && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--md-sys-color-on-surface-variant)" }}>休息</span>
                  <span style={{ fontWeight: 500 }}>{formatTimer(setInfo.restActual)}</span>
                </div>
              )}
            </div>
            <div style={{ marginTop: 16, textAlign: "center" }}>
              <md-filled-tonal-button onClick={() => setSetInfo(null)} style={{ minWidth: 90 }}>关闭</md-filled-tonal-button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
