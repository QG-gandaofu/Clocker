import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exercises as api, queues as queuesApi, workouts } from "../lib/commands";
import type { Exercise, WorkoutQueue } from "../lib/commands";
import EmptyState from "../components/EmptyState";

function CreateQueueForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [exerciseList, setExerciseList] = useState<Exercise[]>([]);
  const [items, setItems] = useState<{ exercise_id: string; rest_after_seconds: number; sort_order: number }[]>([]);
  const [addExerciseId, setAddExerciseId] = useState("");
  const [addRest, setAddRest] = useState("60");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.list().then(setExerciseList).catch(console.error);
  }, []);

  const addItem = () => {
    if (!addExerciseId) return;
    setItems((prev) => [
      ...prev,
      { exercise_id: addExerciseId, rest_after_seconds: parseInt(addRest) || 60, sort_order: prev.length },
    ]);
    setAddExerciseId("");
    setAddRest("60");
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const create = async () => {
    if (!name.trim() || items.length === 0) return;
    setSaving(true);
    try {
      await queuesApi.create({ name: name.trim(), items });
      onDone();
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  };

  const available = exerciseList.filter((ex) => !items.some((i) => i.exercise_id === ex.id));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <md-outlined-text-field
        label="队列名称"
        value={name}
        onInput={(e: any) => setName(e.target.value)}
        style={{ width: "100%" }}
      />

      <div style={{ fontSize: 14, fontWeight: 500 }}>运动顺序</div>

      {items.length === 0 && (
        <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)", padding: 8 }}>
          还没有添加运动，请从下方选择
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item, idx) => {
          const ex = exerciseList.find((e) => e.id === item.exercise_id);
          return (
            <div key={idx} style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 12px", borderRadius: 8,
              background: "var(--md-sys-color-surface-container)",
            }}>
              <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", minWidth: 20 }}>
                {idx + 1}.
              </span>
              <span style={{ flex: 1, fontWeight: 500 }}>{ex?.name ?? "?"}</span>
              <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
                休息 {item.rest_after_seconds}秒
              </span>
              <md-icon-button onClick={() => removeItem(idx)}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
              </md-icon-button>
            </div>
          );
        })}
      </div>

      {available.length > 0 && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <md-outlined-select
            style={{ flex: 1, minWidth: 140 }}
            value={addExerciseId}
            onInput={(e: any) => setAddExerciseId(e.target.value)}
          >
            <md-select-option value="" headline="选择运动" disabled></md-select-option>
            {available.map((ex) => (
              <md-select-option key={ex.id} value={ex.id} headline={ex.name}></md-select-option>
            ))}
          </md-outlined-select>
          <md-outlined-text-field
            label="休息(秒)"
            type="number"
            value={addRest}
            onInput={(e: any) => setAddRest(e.target.value)}
            style={{ width: 100 }}
          />
          <md-icon-button onClick={addItem}>
            <span className="material-symbols-outlined">add</span>
          </md-icon-button>
        </div>
      )}

      <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
        <md-filled-tonal-button onClick={onDone} style={{ minWidth: 90 }}>取消</md-filled-tonal-button>
        <md-filled-tonal-button onClick={create} disabled={!name.trim() || items.length === 0 || saving} style={{ minWidth: 90 }}>
          {saving ? "保存中..." : "保存"}
        </md-filled-tonal-button>
      </div>
    </div>
  );
}

export default function QueueManage() {
  const navigate = useNavigate();
  const [queueList, setQueueList] = useState<WorkoutQueue[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(() => {
    queuesApi.list().then(setQueueList).catch(console.error);
  }, []);

  useEffect(load, [load]);

  const startFromQueue = async (queueId: string) => {
    try {
      const session = await workouts.createSessionFromQueue(queueId);
      navigate(`/workout/${session.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const deleteQueue = async (id: string) => {
    if (!confirm("确认删除这个队列？")) return;
    try {
      await queuesApi.delete(id);
      load();
    } catch (e) {
      console.error(e);
    }
  };

  if (showCreate) {
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <md-icon-button onClick={() => setShowCreate(false)}>
            <span className="material-symbols-outlined">arrow_back</span>
          </md-icon-button>
          <h2 style={{ fontSize: 18, fontWeight: 500 }}>新建运动队列</h2>
        </div>
        <CreateQueueForm onDone={() => { setShowCreate(false); load(); }} />
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="section-header">
        <div className="section-title">运动队列</div>
        <md-filled-tonal-button onClick={() => setShowCreate(true)} style={{ minWidth: 110 }}>
          <span slot="icon" className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          新建队列
        </md-filled-tonal-button>
      </div>

      {queueList.length === 0 && (
        <EmptyState type="queue" message="暂无运动队列，创建一个队列来按顺序做多个运动" />
      )}

      <div className="list-card">
        {queueList.map((q) => (
          <div key={q.id} style={{ borderBottom: queueList.indexOf(q) < queueList.length - 1 ? "1px solid var(--md-sys-color-outline-variant)" : "none" }}>
            <div className="list-item" style={{ cursor: "default" }}>
              <div className="list-item-content">
                <div className="list-item-title">{q.name}</div>
                <div className="list-item-desc" style={{ marginTop: 4, display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {q.exercises.map((ex) => (
                    <span key={ex.id} style={{
                      fontSize: 11, padding: "1px 6px", borderRadius: 4,
                      background: "var(--md-sys-color-primary-container)",
                      color: "var(--md-sys-color-on-primary-container)",
                    }}>
                      {ex.exercise_name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="list-item-actions">
                <md-filled-button onClick={() => startFromQueue(q.id)} style={{ minWidth: 80, height: 36 }}>
                  开始
                </md-filled-button>
                <md-icon-button onClick={() => deleteQueue(q.id)}>
                  <span className="material-symbols-outlined">delete</span>
                </md-icon-button>
              </div>
            </div>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {q.exercises.map((ex, i) => (
                <span key={ex.id} style={{
                  fontSize: 12, padding: "2px 8px", borderRadius: 4,
                  background: "var(--md-sys-color-primary-container)",
                  color: "var(--md-sys-color-on-primary-container)",
                }}>
                  {ex.exercise_name}{i < q.exercises.length - 1 ? ` → 休${ex.rest_after_seconds}s` : ""}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
