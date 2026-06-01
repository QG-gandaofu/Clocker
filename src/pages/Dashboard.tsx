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
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-value">{formatTimer(todayStats.exercise)}</div>
            <div className="stat-label">今日运动</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{todayStats.sessions}</div>
            <div className="stat-label">今日训练</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{todayStats.sets}</div>
            <div className="stat-label">今日组数</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{formatTimer(todayStats.rest)}</div>
            <div className="stat-label">今日休息</div>
          </div>
        </div>
      </section>

      {/* Mode selection + content */}
      <section>
        {/* Mode selection */}
        {mode === null && (
          <div>
            <div className="section-title" style={{ marginBottom: 12 }}>选择训练模式</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div
                onClick={() => setMode("single")}
                className="card"
                style={{ flexDirection: "column", gap: 8, padding: 20, cursor: "pointer" }}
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
                className="card"
                style={{ flexDirection: "column", gap: 8, padding: 20, cursor: "pointer" }}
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
          <div>
            <div className="section-header">
              <div className="section-title">选择队列</div>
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
              <div className="list-card">
                {queueList.map((q) => (
                  <div key={q.id} className="list-item" onClick={() => goToQueueReady(q.id)}>
                    <div className="list-item-content">
                      <div className="list-item-title">{q.name}</div>
                      <div className="list-item-desc" style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                        {q.exercises.map((ex) => (
                          <span key={ex.id} style={{
                            fontSize: 11, padding: "2px 6px", borderRadius: 4,
                            background: "var(--md-sys-color-primary-container)",
                            color: "var(--md-sys-color-on-primary-container)",
                          }}>
                            {ex.exercise_name}
                          </span>
                        ))}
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

        {/* Single exercise mode */}
        {mode === "single" && (
          <div>
            <div className="section-header">
              <div className="section-title">选择运动项目</div>
              <md-filled-tonal-button onClick={() => setMode(null)} style={{ minWidth: 90 }}>返回</md-filled-tonal-button>
            </div>

            {exerciseList.length === 0 ? (
              <EmptyState
                type="exercise"
                message="还没有运动项目"
                action={{ label: "添加运动项目", onClick: () => navigate("/exercises") }}
              />
            ) : (
              <div className="list-card">
                {exerciseList.map((ex) => (
                  <div key={ex.id} className="list-item" onClick={() => goToReady(ex.id)}>
                    <div className="list-item-content">
                      <div className="list-item-title">{ex.name}</div>
                      <div className="list-item-desc">
                        {ex.reps_per_set} 个 × {ex.num_sets} 组 · 组休 {ex.rest_seconds}秒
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
