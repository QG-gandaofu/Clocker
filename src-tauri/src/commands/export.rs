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
pub fn export_data(db: State<Database>, start_date: Option<String>, end_date: Option<String>) -> Result<String, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = chrono::Utc::now().to_rfc3339();

    let mut stmt = conn
        .prepare("SELECT id, name, note, weight, reps_per_set, num_sets, rest_seconds, sort_order, created_at, updated_at FROM exercises ORDER BY sort_order")
        .map_err(|e| e.to_string())?;
    let exercises: Vec<crate::db::models::Exercise> = stmt
        .query_map([], |row| {
            Ok(crate::db::models::Exercise {
                id: row.get(0)?,
                name: row.get(1)?,
                note: row.get(2)?,
                weight: row.get(3)?,
                reps_per_set: row.get(4)?,
                num_sets: row.get(5)?,
                rest_seconds: row.get(6)?,
                sort_order: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    // Build session query with optional date filter on started_at
    let mut sql = String::from("SELECT id, started_at, completed_at, status, total_exercise_seconds, total_rest_seconds, created_at FROM workout_sessions WHERE 1=1");
    let mut params: Vec<Box<dyn rusqlite::types::ToSql>> = Vec::new();
    if let Some(ref start) = start_date {
        params.push(Box::new(format!("{}T00:00:00+00:00", start)));
        sql.push_str(&format!(" AND started_at >= ?{}", params.len()));
    }
    if let Some(ref end) = end_date {
        params.push(Box::new(format!("{}T23:59:59+00:00", end)));
        sql.push_str(&format!(" AND started_at <= ?{}", params.len()));
    }
    sql.push_str(" ORDER BY created_at");

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let param_refs: Vec<&dyn rusqlite::types::ToSql> = params.iter().map(|p| p.as_ref()).collect();
    let session_ids: Vec<String> = stmt
        .query_map(param_refs.as_slice(), |row| {
            row.get::<_, String>(0)
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let mut sessions = Vec::new();
    for sid in &session_ids {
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
