import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { workouts } from "../lib/commands";
import type { ExerciseStats } from "../lib/commands";
import { formatDuration } from "../lib/utils";
import EmptyState from "../components/EmptyState";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";

export default function Stats() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ExerciseStats[]>([]);
  const [chartTab, setChartTab] = useState<"duration" | "count">("duration");

  useEffect(() => {
    workouts.getExerciseStats().then(setStats).catch(console.error);
  }, []);

  const chartData = stats.map((s) => ({
    name: s.exercise_name,
    value: chartTab === "duration" ? s.total_exercise_seconds : s.total_sets,
    label: chartTab === "duration" ? formatDuration(s.total_exercise_seconds) : `${s.total_sets} 组`,
    sets: s.total_sets,
    sessions: s.total_sessions,
    rest: s.total_rest_seconds,
  }));

  const colors = [
    "var(--md-sys-color-primary)",
    "var(--md-sys-color-tertiary)",
    "var(--md-sys-color-secondary)",
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header with settings link */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ fontSize: 18, fontWeight: 500 }}>运动统计</h2>
        <button
          onClick={() => navigate("/settings")}
          style={{
            background: "none", border: "none", cursor: "pointer",
            color: "var(--md-sys-color-on-surface-variant)",
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 36, height: 36, borderRadius: "50%",
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 24 }}>settings</span>
        </button>
      </div>

      {stats.length === 0 && (
        <EmptyState
          type="stats"
          message="还没有训练数据，开始训练吧"
          action={{ label: "开始训练", onClick: () => navigate("/") }}
        />
      )}

      {stats.length > 0 && (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        <div style={{
          background: "var(--md-sys-color-surface-container)", borderRadius: 12, padding: 12, textAlign: "center",
        }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{stats.length}</div>
          <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>运动种类</div>
        </div>
        <div style={{
          background: "var(--md-sys-color-surface-container)", borderRadius: 12, padding: 12, textAlign: "center",
        }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {stats.reduce((s, c) => s + c.total_sessions, 0)}
          </div>
          <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>总训练次数</div>
        </div>
        <div style={{
          background: "var(--md-sys-color-surface-container)", borderRadius: 12, padding: 12, textAlign: "center",
        }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {formatDuration(stats.reduce((s, c) => s + c.total_exercise_seconds, 0))}
          </div>
          <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>总运动时长</div>
        </div>
      </div>
      )}

      {/* Chart */}
      {stats.length > 0 && (
        <div style={{ background: "var(--md-sys-color-surface-container)", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <md-outlined-button
              style={{ flex: 1 }}
              onClick={() => setChartTab("duration")}
            >
              运动时长
            </md-outlined-button>
            <md-outlined-button
              style={{ flex: 1 }}
              onClick={() => setChartTab("count")}
            >
              完成组数
            </md-outlined-button>
          </div>

          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--md-sys-color-outline-variant)" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "var(--md-sys-color-on-surface-variant)" }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "var(--md-sys-color-on-surface-variant)" }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--md-sys-color-surface)",
                  border: "1px solid var(--md-sys-color-outline-variant)",
                  borderRadius: 8,
                  fontSize: 13,
                }}
                formatter={(value: any) => {
                  if (chartTab === "duration") return [formatDuration(value), "运动时长"];
                  return [value, "组数"];
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {chartData.map((_, idx) => (
                  <Cell key={idx} fill={colors[idx % colors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Detail list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--md-sys-color-on-surface-variant)" }}>
          各项目详情
        </h3>
        {stats.map((s, idx) => {
          const avgDurationPerSet = s.total_sets > 0 ? Math.round(s.total_exercise_seconds / s.total_sets) : 0;
          const avgRestPerSet = s.total_sets > 0 ? Math.round(s.total_rest_seconds / s.total_sets) : 0;
          return (
          <div key={s.exercise_id} style={{
            background: "var(--md-sys-color-surface-container)",
            borderRadius: 12, padding: 12,
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                width: 4, height: 32, borderRadius: 2,
                background: colors[idx % colors.length],
              }} />
              <div>
                <div style={{ fontWeight: 500 }}>{s.exercise_name}</div>
                <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
                  {s.total_sessions} 次训练 · {s.total_sets} 组完成
                </div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 500, fontSize: 14 }}>
                {formatDuration(s.total_exercise_seconds)}
              </div>
              <div style={{ fontSize: 11, color: "var(--md-sys-color-on-surface-variant)", lineHeight: 1.4 }}>
                均组 {formatDuration(avgDurationPerSet)}<br />
                均休 {formatDuration(avgRestPerSet)}
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
