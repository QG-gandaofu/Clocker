import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exercises as api, workouts } from "../lib/commands";
import type { Exercise } from "../lib/commands";

export default function WorkoutSetup() {
  const navigate = useNavigate();
  const [exerciseList, setExerciseList] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.list().then((list) => {
      setExerciseList(list);
      if (list.length > 0) {
        setSelected(new Set(list.map((e) => e.id)));
      }
    }).catch(console.error);
  }, []);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const start = async () => {
    if (selected.size === 0) return;
    try {
      const session = await workouts.createSession(Array.from(selected));
      navigate(`/workout/${session.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <h2 style={{ fontSize: 18, fontWeight: 500 }}>选择训练项目</h2>
      <p style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>
        选择本次训练要做的运动，按顺序进行
      </p>

      {exerciseList.length === 0 && (
        <div style={{ textAlign: "center", padding: 40 }}>
          <p style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            还没有运动项目，先去添加吧
          </p>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {exerciseList.map((ex) => {
          const isSelected = selected.has(ex.id);
          return (
            <div
              key={ex.id}
              onClick={() => toggle(ex.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 16px",
                borderRadius: 12,
                background: isSelected
                  ? "var(--md-sys-color-primary-container)"
                  : "var(--md-sys-color-surface-container)",
                cursor: "pointer",
              }}
            >
              <md-checkbox checked={isSelected} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{ex.name}</div>
                <div style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>
                  {ex.reps_per_set} 个 × {ex.num_sets} 组 · 组间休息 {ex.rest_seconds}秒
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selected.size > 0 && (
        <div style={{ position: "sticky", bottom: 16, paddingTop: 8 }}>
          <md-filled-button
            style={{ width: "100%", height: 48 }}
            onClick={start}
          >
            开始训练 ({selected.size} 项)
          </md-filled-button>
        </div>
      )}
    </div>
  );
}
