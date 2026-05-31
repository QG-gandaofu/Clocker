use crate::db::Database;
use serde::Serialize;
use tauri::State;

#[derive(Serialize)]
pub struct ExportData {
    pub version: String,
    pub exported_at: String,
    pub exercises: Vec<crate::db::models::Exercise>,
    pub sessions: Vec<crate::db::models::WorkoutSession>,
}

#[tauri::command]
pub fn export_data(db: State<Database>) -> Result<String, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = chrono::Utc::now().to_rfc3339();

    let mut stmt = conn
        .prepare("SELECT id, name, note, reps_per_set, num_sets, rest_seconds, sort_order, created_at, updated_at FROM exercises ORDER BY sort_order")
        .map_err(|e| e.to_string())?;
    let exercises: Vec<crate::db::models::Exercise> = stmt
        .query_map([], |row| {
            Ok(crate::db::models::Exercise {
                id: row.get(0)?,
                name: row.get(1)?,
                note: row.get(2)?,
                reps_per_set: row.get(3)?,
                num_sets: row.get(4)?,
                rest_seconds: row.get(5)?,
                sort_order: row.get(6)?,
                created_at: row.get(7)?,
                updated_at: row.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let mut stmt = conn
        .prepare("SELECT id, started_at, completed_at, status, total_exercise_seconds, total_rest_seconds, created_at FROM workout_sessions ORDER BY created_at")
        .map_err(|e| e.to_string())?;

    let session_ids: Vec<(String, String)> = stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(3)?,
            ))
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let mut sessions = Vec::new();
    for (sid, _status) in &session_ids {
        let session = crate::commands::workouts::get_session_by_id_internal(&conn, sid)?;
        sessions.push(session);
    }

    let export = ExportData {
        version: "1.0".to_string(),
        exported_at: now,
        exercises,
        sessions,
    };

    serde_json::to_string_pretty(&export).map_err(|e| e.to_string())
}
