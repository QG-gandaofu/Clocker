import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exercises as api, queues as queuesApi } from "../lib/commands";
import type { Exercise, WorkoutQueue } from "../lib/commands";
import EmptyState from "../components/EmptyState";

function ExerciseForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Exercise;
  onSave: (data: { name: string; note: string; weight: string; reps_per_set: number; num_sets: number; rest_seconds: number }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [weight, setWeight] = useState(initial?.weight ?? "");
  const [reps, setReps] = useState(String(initial?.reps_per_set ?? ""));
  const [sets, setSets] = useState(String(initial?.num_sets ?? ""));
  const [rest, setRest] = useState(String(initial?.rest_seconds ?? ""));

  const handleSave = () => {
    if (!name.trim() || !reps || !sets || !rest) return;
    onSave({
      name: name.trim(),
      note: note.trim(),
      weight: weight.trim(),
      reps_per_set: parseInt(reps),
      num_sets: parseInt(sets),
      rest_seconds: parseInt(rest),
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 16 }}>
      <h2 style={{ fontSize: 18, fontWeight: 500 }}>
        {initial ? "编辑运动" : "添加运动"}
      </h2>

      <md-outlined-text-field
        label="运动名称"
        value={name}
        onInput={(e: any) => setName(e.target.value)}
        style={{ width: "100%" }}
      />

      <md-outlined-text-field
        label="重量（可选）"
        value={weight}
        onInput={(e: any) => setWeight(e.target.value)}
        style={{ width: "100%" }}
        supportingText="例如 20kg, 50lbs"
      />

      <md-outlined-text-field
        label="备注（可选）"
        value={note}
        onInput={(e: any) => setNote(e.target.value)}
        style={{ width: "100%" }}
      />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <md-outlined-text-field
          label="每组个数"
          type="number"
          value={reps}
          onInput={(e: any) => setReps(e.target.value)}
        />
        <md-outlined-text-field
          label="组数"
          type="number"
          value={sets}
          onInput={(e: any) => setSets(e.target.value)}
        />
      </div>

      <md-outlined-text-field
        label="组间休息 (秒)"
        type="number"
        value={rest}
        onInput={(e: any) => setRest(e.target.value)}
        style={{ width: "100%" }}
        supportingText="每组完成后的休息时间"
      />

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
          <md-filled-tonal-button onClick={onCancel} style={{ minWidth: 90 }}>取消</md-filled-tonal-button>
          <md-filled-tonal-button onClick={handleSave} style={{ minWidth: 90 }}>
            {initial ? "保存" : "添加"}
          </md-filled-tonal-button>
        </div>
    </div>
  );
}

function CreateQueueForm({
  exercises,
  onDone,
}: {
  exercises: Exercise[];
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [items, setItems] = useState<{ exercise_id: string; rest_after_seconds: number; sort_order: number }[]>([]);
  const [saving, setSaving] = useState(false);

  const addItem = (exId: string) => {
    const ex = exercises.find((e) => e.id === exId);
    if (!ex) return;
    const prev = items.length > 0 ? items[items.length - 1] : null;
    const prevEx = prev ? exercises.find((e) => e.id === prev.exercise_id) : null;
    // Default rest: same exercise → use its default rest_seconds
    const defaultRest = prevEx?.id === ex.id ? ex.rest_seconds : 60;
    setItems((prev) => [
      ...prev,
      { exercise_id: exId, rest_after_seconds: defaultRest, sort_order: prev.length },
    ]);
  };

  const updateRest = (idx: number, rest: string) => {
    setItems((prev) => prev.map((item, i) =>
      i === idx ? { ...item, rest_after_seconds: parseInt(rest) || 0 } : item
    ));
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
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

  const available = exercises;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 16 }}>
      <h2 style={{ fontSize: 18, fontWeight: 500 }}>新建队列</h2>

      <md-outlined-text-field
        label="队列名称"
        value={name}
        onInput={(e: any) => setName(e.target.value)}
        style={{ width: "100%" }}
      />

      <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>
        按顺序添加每一组训练（每组=1个运动的一次完成），并设置完成后的休息时间
      </div>

      {items.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>训练顺序：</div>
          {items.map((item, idx) => {
            const ex = exercises.find((e) => e.id === item.exercise_id);
            const prev = idx > 0 ? items[idx - 1] : null;
            const prevEx = prev ? exercises.find((e) => e.id === prev.exercise_id) : null;
            const isSameEx = prevEx?.id === ex?.id;
            return (
              <div key={idx} style={{
                padding: "10px 12px", borderRadius: 8,
                background: "var(--md-sys-color-surface-container)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", minWidth: 20 }}>
                    {idx + 1}.
                  </span>
                  <span style={{ flex: 1, fontWeight: 500 }}>{ex?.name}</span>
                  <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
                    {ex?.reps_per_set} 个
                  </span>
                  {idx > 0 && (
                    <md-icon-button onClick={() => moveItem(idx, -1)}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_upward</span>
                    </md-icon-button>
                  )}
                  <md-icon-button onClick={() => removeItem(idx)}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
                  </md-icon-button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 28 }}>
                  <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)", whiteSpace: "nowrap" }}>
                    完成后休息
                  </span>
                  <md-outlined-text-field
                    type="number"
                    value={String(item.rest_after_seconds)}
                    onInput={(e: any) => updateRest(idx, e.target.value)}
                    style={{ width: 80 }}
                  />
                  <span style={{ fontSize: 12 }}>秒</span>
                  {isSameEx && (
                    <span style={{ fontSize: 11, color: "var(--md-sys-color-primary)" }}>
                      默认 {ex?.rest_seconds}秒
                    </span>
                  )}
                  {!isSameEx && prevEx && (
                    <span style={{ fontSize: 11, color: "var(--md-sys-color-on-surface-variant)" }}>
                      切换运动，自定义休息
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>点击添加一组：</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {available.map((ex) => (
            <div
              key={ex.id}
              onClick={() => addItem(ex.id)}
              style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "10px 14px", borderRadius: 8, cursor: "pointer",
                background: "var(--md-sys-color-surface-container)",
                border: "1px solid var(--md-sys-color-outline-variant)",
              }}
            >
              <span style={{ fontWeight: 500 }}>{ex.name}</span>
              <span style={{ fontSize: 12, color: "var(--md-sys-color-on-surface-variant)" }}>
                {ex.reps_per_set} 个 · 组休 {ex.rest_seconds}秒{ex.weight ? ` · ${ex.weight}` : ""}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
        <md-filled-tonal-button onClick={onDone} style={{ minWidth: 90 }}>取消</md-filled-tonal-button>
        <md-filled-tonal-button onClick={create} disabled={!name.trim() || items.length === 0 || saving} style={{ minWidth: 90 }}>
          {saving ? "保存中..." : "保存"}
        </md-filled-tonal-button>
      </div>
    </div>
  );
}

export default function Exercises() {
  const navigate = useNavigate();
  const [list, setList] = useState<Exercise[]>([]);
  const [queueList, setQueueList] = useState<WorkoutQueue[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [showQueueForm, setShowQueueForm] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    api.list().then(setList).catch(console.error);
    queuesApi.list().then(setQueueList).catch(console.error);
  }, []);

  useEffect(load, [load]);

  // Keyboard avoidance for any bottom sheet
  useEffect(() => {
    if (!showForm && !editing && !showQueueForm) return;
    const updatePosition = () => {
      const bridge = (window as any).AndroidInsets;
      const kb = bridge ? bridge.ime() : 0;
      if (overlayRef.current) {
        overlayRef.current.style.paddingBottom = `${kb}px`;
      }
      if (bottomRef.current) {
        bottomRef.current.style.maxHeight = kb > 0
          ? `calc(90dvh - ${kb}px)`
          : "90dvh";
      }
    };
    window.addEventListener("imechange", updatePosition);
    window.addEventListener("resize", updatePosition);
    updatePosition();
    return () => {
      window.removeEventListener("imechange", updatePosition);
      window.removeEventListener("resize", updatePosition);
    };
  }, [showForm, editing, showQueueForm]);

  const closeAll = () => {
    setShowForm(false);
    setEditing(null);
    setShowQueueForm(false);
  };

  const handleCreate = async (data: any) => {
    try {
      await api.create(data);
      setShowForm(false);
      load();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdate = async (data: any) => {
    if (!editing) return;
    try {
      await api.update({ id: editing.id, ...data });
      setEditing(null);
      load();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(id);
      load();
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Exercise section */}
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 500 }}>运动项目</h2>
          <md-filled-tonal-button onClick={() => setShowForm(true)} style={{ minWidth: 90 }}>
            <span slot="icon" className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            添加
          </md-filled-tonal-button>
        </div>

        {list.length === 0 && (
          <EmptyState type="exercise" message="暂无运动项目，添加第一个吧" />
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {list.map((ex) => (
            <div
              key={ex.id}
              style={{
                background: "var(--md-sys-color-surface-container)",
                borderRadius: 12,
                padding: "12px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
                <div>
                  <div style={{ fontWeight: 500 }}>{ex.name}</div>
                  <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)", marginTop: 4 }}>
                    {ex.reps_per_set} 个 × {ex.num_sets} 组 · 休息 {ex.rest_seconds}秒
                    {ex.weight && <span> · 重量 {ex.weight}</span>}
                  </div>
                </div>
              <div style={{ display: "flex", gap: 4 }}>
                <md-icon-button onClick={() => navigate("/stats")}>
                  <span className="material-symbols-outlined">bar_chart</span>
                </md-icon-button>
                <md-icon-button onClick={() => setEditing(ex)}>
                  <span className="material-symbols-outlined">edit</span>
                </md-icon-button>
                <md-icon-button onClick={() => handleDelete(ex.id)}>
                  <span className="material-symbols-outlined">delete</span>
                </md-icon-button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Queue section */}
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 500 }}>运动队列</h2>
          <md-filled-tonal-button onClick={() => setShowQueueForm(true)} disabled={list.length === 0} style={{ minWidth: 110 }}>
            <span slot="icon" className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            新建队列
          </md-filled-tonal-button>
        </div>

        {queueList.length === 0 ? (
          <EmptyState
            type="queue"
            message={list.length === 0 ? "请先添加运动项目" : '点击"新建队列"创建训练序列'}
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {queueList.map((q) => (
              <div key={q.id} style={{
                background: "var(--md-sys-color-surface-container)",
                borderRadius: 12, padding: 16,
                display: "flex", flexDirection: "column", gap: 8,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 500 }}>{q.name}</span>
                  <md-icon-button onClick={() => deleteQueue(q.id)}>
                    <span className="material-symbols-outlined">delete</span>
                  </md-icon-button>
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
        )}
      </section>

      {/* Bottom sheet for exercise form or queue form */}
      {(showForm || editing || showQueueForm) && (
        <div
          ref={overlayRef}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "flex-end", zIndex: 100,
          }}
          onClick={closeAll}
        >
          <div
            ref={bottomRef}
            style={{
              background: "var(--md-sys-color-surface)", borderRadius: "16px 16px 0 0",
              width: "100%", maxWidth: 480, margin: "0 auto",
              maxHeight: "90dvh", overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {showQueueForm ? (
              <CreateQueueForm exercises={list} onDone={closeAll} />
            ) : (
              <ExerciseForm
                initial={editing ?? undefined}
                onSave={editing ? handleUpdate : handleCreate}
                onCancel={closeAll}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
