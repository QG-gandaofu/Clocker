import { useCallback, useEffect, useState } from "react";
import { workouts, exportData } from "../lib/commands";
import type { SessionSummary, WorkoutSession } from "../lib/commands";
import { formatDuration, formatDate, formatDateTime } from "../lib/utils";
import EmptyState from "../components/EmptyState";

export default function History() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [selectedSession, setSelectedSession] = useState<WorkoutSession | null>(null);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [exportStart, setExportStart] = useState("");
  const [exportEnd, setExportEnd] = useState("");
  const [showDateFilter, setShowDateFilter] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await workouts.listSessions();
      setSessions(list);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const showDetail = async (id: string) => {
    try {
      const s = await workouts.getSession(id);
      setSelectedSession(s);
    } catch (e) {
      console.error(e);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      // Show date filter if not already shown
      if (!showDateFilter) {
        const alreadyHasFilter = exportStart || exportEnd;
        if (!alreadyHasFilter) {
          setShowDateFilter(true);
          setExporting(false);
          return;
        }
      }
      const json = await exportData.all(
        exportStart || undefined,
        exportEnd || undefined,
      );
      const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
      const a = document.createElement("a");
      a.href = dataUrl;
      const dateStr = exportStart && exportEnd
        ? `${exportStart}_${exportEnd}`
        : exportStart || exportEnd || new Date().toISOString().slice(0, 10);
      a.download = `clocker-export-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setShowDateFilter(false);
      setExportStart("");
      setExportEnd("");
    } catch (e) {
      console.error(e);
    }
    setExporting(false);
  };

  const handleDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`确认删除 ${selected.size} 条训练记录？`)) return;
    try {
      for (const id of selected) {
        await workouts.deleteSession(id);
      }
      setSelected(new Set());
      setEditing(false);
      load();
    } catch (e) {
      console.error(e);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ fontSize: 18, fontWeight: 500 }}>训练记录</h2>
        <div style={{ display: "flex", gap: 8 }}>
          {editing ? (
            <>
              <md-filled-tonal-button onClick={() => { setEditing(false); setSelected(new Set()); }} style={{ minWidth: 90 }}>
                取消
              </md-filled-tonal-button>
              <md-filled-tonal-button onClick={handleDelete} disabled={selected.size === 0} style={{ minWidth: 90 }}>
                删除 ({selected.size})
              </md-filled-tonal-button>
            </>
          ) : (
            <>
              <md-filled-tonal-button onClick={() => setEditing(true)} style={{ minWidth: 90 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, marginRight: 4 }}>edit</span>
                编辑
              </md-filled-tonal-button>
              <md-filled-tonal-button onClick={handleExport} disabled={exporting} style={{ minWidth: 90 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, marginRight: 4 }}>download</span>
                导出
              </md-filled-tonal-button>
            </>
          )}
        </div>
      </div>

      {sessions.length === 0 && <EmptyState type="history" message="暂无训练记录" />}

      {(showDateFilter || exportStart || exportEnd) && (
        <div style={{
          background: "var(--md-sys-color-surface-container)",
          borderRadius: 12, padding: 16,
          display: "flex", flexDirection: "column", gap: 12,
        }}>
          <div style={{ display: "flex", gap: 12 }}>
            <md-outlined-text-field
              label="开始日期"
              type="date"
              value={exportStart}
              onInput={(e: any) => setExportStart(e.target.value)}
              style={{ flex: 1 }}
            />
            <md-outlined-text-field
              label="结束日期"
              type="date"
              value={exportEnd}
              onInput={(e: any) => setExportEnd(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <md-filled-tonal-button onClick={() => {
              setShowDateFilter(false);
              setExportStart("");
              setExportEnd("");
            }} style={{ minWidth: 90 }}>
              取消
            </md-filled-tonal-button>
            <md-filled-tonal-button onClick={handleExport} disabled={exporting || (!exportStart && !exportEnd)} style={{ minWidth: 90 }}>
              {exporting ? "导出中..." : "确认导出"}
            </md-filled-tonal-button>
          </div>
        </div>
      )}

      {!editing ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => showDetail(s.id)}
              style={{
                background: "var(--md-sys-color-surface-container)",
                borderRadius: 12,
                padding: 14,
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: 500 }}>
                  {formatDateTime(s.started_at)}
                </div>
                <div style={{
                  fontSize: 11, padding: "2px 8px", borderRadius: 8,
                  background: s.status === "completed"
                    ? "var(--md-sys-color-primary-container)"
                    : "var(--md-sys-color-surface-container)",
                  color: s.status === "completed"
                    ? "var(--md-sys-color-on-primary-container)"
                    : "var(--md-sys-color-on-surface-variant)",
                }}>
                  {s.status === "completed" ? "已完成" : "未完成"}
                </div>
              </div>
              <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)", marginTop: 4 }}>
                {s.exercise_count} 项 · {s.set_count} 组 ·
                运动 {formatDuration(s.total_exercise_seconds)} ·
                休息 {formatDuration(s.total_rest_seconds)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sessions.length === 0 ? (
            <EmptyState type="history" message="暂无训练记录" />
          ) : (
            sessions.map((s) => {
              const isSelected = selected.has(s.id);
              return (
                <div
                  key={s.id}
                  onClick={() => toggleSelect(s.id)}
                  style={{
                    background: isSelected
                      ? "var(--md-sys-color-primary-container)"
                      : "var(--md-sys-color-surface-container)",
                    borderRadius: 12,
                    padding: 14,
                    cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 12,
                  }}
                >
                  <md-checkbox checked={isSelected} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>
                      {formatDateTime(s.started_at)}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)", marginTop: 4 }}>
                      {s.exercise_count} 项 · {s.set_count} 组 ·
                      运动 {formatDuration(s.total_exercise_seconds)} ·
                      休息 {formatDuration(s.total_rest_seconds)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {selectedSession && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "flex-end", zIndex: 100,
          }}
          onClick={() => setSelectedSession(null)}
        >
          <div
            style={{
              background: "var(--md-sys-color-surface)",
              borderRadius: "16px 16px 0 0",
              width: "100%", maxWidth: 480, margin: "0 auto",
              maxHeight: "70vh", overflow: "auto",
              padding: 20,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 16 }}>
              训练详情 · {formatDate(selectedSession.started_at)}
            </h3>

            {selectedSession.exercises.map((ex) => (
              <div key={ex.id} style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 500, marginBottom: 8 }}>{ex.exercise_name}</div>
                <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>
                  {ex.reps_per_set} 个/组 · {ex.sets.map((set) => (
                    <div key={set.id} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                      <span>第 {set.set_number} 组</span>
                      <span>
                        {set.duration_seconds != null ? `${set.duration_seconds}秒` : "-"}
                        {set.rest_seconds_actual != null && ` / 休息${set.rest_seconds_actual}秒`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div style={{ textAlign: "right", marginTop: 8 }}>
              <md-outlined-button onClick={() => setSelectedSession(null)}>
                关闭
              </md-outlined-button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
