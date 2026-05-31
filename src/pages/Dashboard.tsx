import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exercises, workouts, queues } from "../lib/commands";
import type { Exercise, WorkoutQueue } from "../lib/commands";
import { formatTimer } from "../lib/utils";
import EmptyState from "../components/EmptyState";

type Mode = "queue" | "single" | null;

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const clock = useClock();

  const [mode, setMode] = useState<Mode>(() => {
    const saved = sessionStorage.getItem("workoutMode");
    return saved === "single" || saved === "queue" ? saved : null;
  });
  const [exerciseList, setExerciseList] = useState<Exercise[]>([]);
  const [queueList, setQueueList] = useState<WorkoutQueue[]>([]);
  const [todayStats, setTodayStats] = useState({ exercise: 0, rest: 0, sessions: 0, sets: 0 });

  const load = useCallback(() => {
    exercises.list().then(setExerciseList).catch(console.error);
    queues.list().then(setQueueList).catch(console.error);
    workouts.listSessions().then((sessions) => {
      const today = new Date().toISOString().slice(0, 10);
      const todaySessions = sessions.filter((s) => s.started_at.startsWith(today) && s.status === "completed");
      setTodayStats({
        exercise: todaySessions.reduce((s, c) => s + c.total_exercise_seconds, 0),
        rest: todaySessions.reduce((s, c) => s + c.total_rest_seconds, 0),
        sessions: todaySessions.length,
        sets: todaySessions.reduce((s, c) => s + c.set_count, 0),
      });
    }).catch(console.error);
  }, []);

  useEffect(load, [load]);

  // Clear restored mode marker after mount
  useEffect(() => {
    sessionStorage.removeItem("workoutMode");
  }, []);

  // Intercept system back when mode is active (prevent accidental navigation)
  useEffect(() => {
    if (mode === null) return;
    const handler = () => {
      window.history.pushState(null, "", window.location.href);
      setMode(null);
    };
    window.addEventListener("popstate", handler);
    // Push a state so back pops back here
    window.history.pushState(null, "", window.location.href);
    return () => window.removeEventListener("popstate", handler);
  }, [mode]);

  const goToReady = (exId: string) => {
    sessionStorage.setItem("workoutMode", mode || "");
    navigate("/workout/start", { state: { exerciseIds: [exId] } });
  };

  const goToQueueReady = (queueId: string) => {
    sessionStorage.setItem("workoutMode", mode || "");
    navigate("/workout/start", { state: { queueId } });
  };

  const weekday = ["日", "一", "二", "三", "四", "五", "六"];

  const timeStr = clock.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
  const dateStr = `${clock.getFullYear()}年${clock.getMonth() + 1}月${clock.getDate()}日 星期${weekday[clock.getDay()]}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Time */}
      <section style={{
        background: "linear-gradient(135deg, var(--md-sys-color-primary-container), var(--md-sys-color-tertiary-container))",
        borderRadius: 20, padding: "20px 24px",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 42, fontWeight: 700, lineHeight: 1, color: "var(--md-sys-color-on-primary-container)" }}>
              {timeStr}
            </div>
            <div style={{ fontSize: 14, marginTop: 6, color: "var(--md-sys-color-on-primary-container)", opacity: 0.8 }}>
              {dateStr}
            </div>
          </div>
        </div>
      </section>

      {/* Today stats */}
      <section>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div style={{
            background: "var(--md-sys-color-surface-container)",
            borderRadius: 16, padding: 16,
          }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "var(--md-sys-color-on-surface)" }}>
              {formatTimer(todayStats.exercise)}
            </span>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>
              今日运动
            </div>
          </div>
          <div style={{
            background: "var(--md-sys-color-surface-container)",
            borderRadius: 16, padding: 16,
          }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "var(--md-sys-color-on-surface)" }}>
              {todayStats.sessions}
            </span>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>
              今日训练
            </div>
          </div>
          <div style={{
            background: "var(--md-sys-color-surface-container)",
            borderRadius: 16, padding: 16,
          }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "var(--md-sys-color-on-surface)" }}>
              {todayStats.sets}
            </span>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>
              今日组数
            </div>
          </div>
          <div style={{
            background: "var(--md-sys-color-surface-container)",
            borderRadius: 16, padding: 16,
          }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "var(--md-sys-color-on-surface)" }}>
              {formatTimer(todayStats.rest)}
            </span>
            <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>
              今日休息
            </div>
          </div>
        </div>
      </section>

      {/* Mode selection + content - fixed height container */}
      <section style={{ minHeight: 280 }}>
        {/* Mode selection */}
        {mode === null && (
          <div style={{ minHeight: 280 }}>
            <h2 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>选择训练模式</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div
                onClick={() => setMode("single")}
                style={{
                  background: "var(--md-sys-color-surface-container)",
                  borderRadius: 16, padding: 20, cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  border: "1px solid var(--md-sys-color-outline-variant)",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 36, color: "var(--md-sys-color-primary)" }}>
                  fitness_center
                </span>
                <span style={{ fontWeight: 500, fontSize: 16 }}>单项运动</span>
                <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", textAlign: "center" }}>
                  选择运动项目<br />按顺序完成
                </span>
              </div>
              <div
                onClick={() => { setMode("queue"); load(); }}
                style={{
                  background: "var(--md-sys-color-surface-container)",
                  borderRadius: 16, padding: 20, cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  border: "1px solid var(--md-sys-color-outline-variant)",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 36, color: "var(--md-sys-color-tertiary)" }}>
                  playlist_play
                </span>
                <span style={{ fontWeight: 500, fontSize: 16 }}>队列运动</span>
                <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", textAlign: "center" }}>
                  使用预设队列<br />循环训练
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Queue mode */}
        {mode === "queue" && (
          <div style={{ minHeight: 280 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 500 }}>选择队列</h2>
              <div style={{ display: "flex", gap: 8 }}>
                <md-filled-tonal-button onClick={() => navigate("/exercises")} style={{ minWidth: 90 }}>管理</md-filled-tonal-button>
                <md-filled-tonal-button onClick={() => setMode(null)} style={{ minWidth: 90 }}>返回</md-filled-tonal-button>
              </div>
            </div>

            {queueList.length === 0 ? (
              <EmptyState
                type="queue"
                message="暂无训练队列"
                action={{ label: "新建队列", onClick: () => navigate("/exercises") }}
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {queueList.map((q) => (
                  <div key={q.id} style={{
                    background: "var(--md-sys-color-surface-container)",
                    borderRadius: 12, padding: 16,
                    display: "flex", flexDirection: "column", gap: 8,
                    cursor: "pointer",
                  }} onClick={() => goToQueueReady(q.id)}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 500 }}>{q.name}</span>
                    </div>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {q.exercises.map((ex) => (
                        <span key={ex.id} style={{
                          fontSize: 12, padding: "2px 8px", borderRadius: 4,
                          background: "var(--md-sys-color-primary-container)",
                          color: "var(--md-sys-color-on-primary-container)",
                        }}>
                          {ex.exercise_name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Single exercise mode */}
        {mode === "single" && (
          <div style={{ minHeight: 280 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 500 }}>选择运动项目</h2>
              <md-filled-tonal-button onClick={() => setMode(null)} style={{ minWidth: 90 }}>返回</md-filled-tonal-button>
            </div>

            {exerciseList.length === 0 ? (
              <EmptyState
                type="exercise"
                message="还没有运动项目"
                action={{ label: "添加运动项目", onClick: () => navigate("/exercises") }}
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {exerciseList.map((ex) => (
                  <div
                    key={ex.id}
                    onClick={() => goToReady(ex.id)}
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "14px 16px", borderRadius: 12,
                      background: "var(--md-sys-color-surface-container)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>{ex.name}</div>
                      <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>
                        {ex.reps_per_set} 个 × {ex.num_sets} 组 · 组间休息 {ex.rest_seconds}秒
                      </div>
                    </div>
                    <span className="material-symbols-outlined" style={{ fontSize: 20, color: "var(--md-sys-color-on-surface-variant)" }}>
                      chevron_right
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
