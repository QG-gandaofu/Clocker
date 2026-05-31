use crate::db::models::{
    CreateWorkoutSession, SessionExercise, SessionSummary, WorkoutSession, WorkoutSet,
};
use crate::db::Database;
use chrono::Utc;
use tauri::State;
use uuid::Uuid;

#[tauri::command]
pub fn create_workout_session(
    db: State<Database>,
    input: CreateWorkoutSession,
) -> Result<WorkoutSession, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let session_id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    conn.execute(
        "INSERT INTO workout_sessions (id, started_at, status, created_at) VALUES (?1, ?2, 'active', ?3)",
        rusqlite::params![session_id, now, now],
    )
    .map_err(|e| e.to_string())?;

    let mut exercises = Vec::new();
    for (i, eid) in input.exercise_ids.iter().enumerate() {
        let ex: (String, String, i64, i64, i64) = conn
            .query_row(
                "SELECT id, name, reps_per_set, num_sets, rest_seconds FROM exercises WHERE id = ?1",
                rusqlite::params![eid],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?)),
            )
            .map_err(|e| e.to_string())?;

        let se_id = Uuid::new_v4().to_string();
        conn.execute(
            "INSERT INTO session_exercises (id, session_id, exercise_id, exercise_name, reps_per_set, num_sets, rest_seconds, sort_order, status) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'pending')",
            rusqlite::params![se_id, session_id, ex.0, ex.1, ex.2, ex.3, ex.4, i as i64],
        )
        .map_err(|e| e.to_string())?;

        let mut sets = Vec::new();
        for set_num in 1..=ex.3 {
            let set_id = Uuid::new_v4().to_string();
            conn.execute(
                "INSERT INTO workout_sets (id, session_exercise_id, set_number, status) VALUES (?1, ?2, ?3, 'pending')",
                rusqlite::params![set_id, se_id, set_num],
            )
            .map_err(|e| e.to_string())?;
            sets.push(WorkoutSet {
                id: set_id,
                session_exercise_id: se_id.clone(),
                set_number: set_num,
                exercise_started_at: None,
                exercise_completed_at: None,
                rest_started_at: None,
                rest_completed_at: None,
                duration_seconds: None,
                rest_seconds_actual: None,
                status: "pending".to_string(),
            });
        }

        exercises.push(SessionExercise {
            id: se_id,
            session_id: session_id.clone(),
            exercise_id: ex.0,
            exercise_name: ex.1,
            reps_per_set: ex.2,
            num_sets: ex.3,
            rest_seconds: ex.4,
            sort_order: i as i64,
            status: "pending".to_string(),
            sets,
            custom_rest_seconds: None,
        });
    }

    Ok(WorkoutSession {
        id: session_id,
        started_at: now.clone(),
        completed_at: None,
        status: "active".to_string(),
        total_exercise_seconds: 0,
        total_rest_seconds: 0,
        created_at: now,
        exercises,
    })
}

#[tauri::command]
pub fn create_workout_session_from_queue(
    db: State<Database>,
    queue_id: String,
) -> Result<WorkoutSession, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let session_id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    conn.execute(
        "INSERT INTO workout_sessions (id, started_at, status, created_at) VALUES (?1, ?2, 'active', ?3)",
        rusqlite::params![session_id, now, now],
    )
    .map_err(|e| e.to_string())?;

    // Get queue items with exercise details
    let mut stmt = conn
        .prepare(
            "SELECT qe.id, qe.exercise_id, qe.rest_after_seconds, qe.sort_order,
                    e.name, e.reps_per_set, e.num_sets, e.rest_seconds
             FROM queue_exercises qe
             JOIN exercises e ON e.id = qe.exercise_id
             WHERE qe.queue_id = ?1
             ORDER BY qe.sort_order",
        )
        .map_err(|e| e.to_string())?;

    let items: Vec<(String, String, i64, i64, String, i64, i64, i64)> = stmt
        .query_map(rusqlite::params![queue_id], |row| {
            Ok((
                row.get(0)?,
                row.get(1)?,
                row.get(2)?,
                row.get(3)?,
                row.get(4)?,
                row.get(5)?,
                row.get(6)?,
                row.get(7)?,
            ))
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    if items.is_empty() {
        return Err("队列中没有运动项目".to_string());
    }

    let mut exercises = Vec::new();
    for (_qe_id, ex_id, rest_after, sort_order, ex_name, reps, _num_sets, ex_rest) in &items {
        let se_id = Uuid::new_v4().to_string();
        // Each queue item = 1 set, so num_sets = 1
        conn.execute(
            "INSERT INTO session_exercises (id, session_id, exercise_id, exercise_name, reps_per_set, num_sets, rest_seconds, sort_order, status, custom_rest_seconds) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?7, 'pending', ?8)",
            rusqlite::params![se_id, session_id, ex_id, ex_name, reps, ex_rest, sort_order, rest_after],
        )
        .map_err(|e| e.to_string())?;

        let set_id = Uuid::new_v4().to_string();
        conn.execute(
            "INSERT INTO workout_sets (id, session_exercise_id, set_number, status) VALUES (?1, ?2, 1, 'pending')",
            rusqlite::params![set_id, se_id],
        )
        .map_err(|e| e.to_string())?;

        exercises.push(SessionExercise {
            id: se_id.clone(),
            session_id: session_id.clone(),
            exercise_id: ex_id.clone(),
            exercise_name: ex_name.clone(),
            reps_per_set: *reps,
            num_sets: 1,
            rest_seconds: *ex_rest,
            sort_order: *sort_order,
            status: "pending".to_string(),
            sets: vec![WorkoutSet {
                id: set_id,
                session_exercise_id: se_id.clone(),
                set_number: 1,
                exercise_started_at: None,
                exercise_completed_at: None,
                rest_started_at: None,
                rest_completed_at: None,
                duration_seconds: None,
                rest_seconds_actual: None,
                status: "pending".to_string(),
            }],
            custom_rest_seconds: Some(*rest_after),
        });
    }

    Ok(WorkoutSession {
        id: session_id,
        started_at: now.clone(),
        completed_at: None,
        status: "active".to_string(),
        total_exercise_seconds: 0,
        total_rest_seconds: 0,
        created_at: now,
        exercises,
    })
}

#[tauri::command]
pub fn start_set(db: State<Database>, set_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE workout_sets SET exercise_started_at = ?1, status = 'active' WHERE id = ?2",
        rusqlite::params![now, set_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn complete_set(db: State<Database>, set_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();

    let started_at: Option<String> = conn
        .query_row(
            "SELECT exercise_started_at FROM workout_sets WHERE id = ?1",
            rusqlite::params![set_id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    let duration = started_at
        .and_then(|s| {
            let start = chrono::DateTime::parse_from_rfc3339(&s).ok()?;
            let end = chrono::DateTime::parse_from_rfc3339(&now).ok()?;
            Some(0.max((end - start).num_seconds()))
        })
        .unwrap_or(0);

    conn.execute(
        "UPDATE workout_sets SET exercise_completed_at = ?1, duration_seconds = ?2, status = 'completed' WHERE id = ?3",
        rusqlite::params![now, duration, set_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn start_rest(db: State<Database>, set_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE workout_sets SET rest_started_at = ?1 WHERE id = ?2",
        rusqlite::params![now, set_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn complete_rest(db: State<Database>, set_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();

    let started_at: Option<String> = conn
        .query_row(
            "SELECT rest_started_at FROM workout_sets WHERE id = ?1",
            rusqlite::params![set_id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    let rest_actual = started_at
        .and_then(|s| {
            let start = chrono::DateTime::parse_from_rfc3339(&s).ok()?;
            let end = chrono::DateTime::parse_from_rfc3339(&now).ok()?;
            Some(0.max((end - start).num_seconds()))
        })
        .unwrap_or(0);

    conn.execute(
        "UPDATE workout_sets SET rest_completed_at = ?1, rest_seconds_actual = ?2 WHERE id = ?3",
        rusqlite::params![now, rest_actual, set_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn complete_session(db: State<Database>, session_id: String) -> Result<WorkoutSession, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();

    let total_ex: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(duration_seconds), 0) FROM workout_sets WHERE session_exercise_id IN (SELECT id FROM session_exercises WHERE session_id = ?1)",
            rusqlite::params![session_id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    let total_rest: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(rest_seconds_actual), 0) FROM workout_sets WHERE session_exercise_id IN (SELECT id FROM session_exercises WHERE session_id = ?1)",
            rusqlite::params![session_id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    conn.execute(
        "UPDATE workout_sessions SET completed_at = ?1, status = 'completed', total_exercise_seconds = ?2, total_rest_seconds = ?3 WHERE id = ?4",
        rusqlite::params![now, total_ex, total_rest, session_id],
    )
    .map_err(|e| e.to_string())?;

    get_session_by_id_internal(&conn, &session_id)
}

pub(super) fn get_session_by_id_internal(conn: &rusqlite::Connection, session_id: &str) -> Result<WorkoutSession, String> {
    let session = conn
        .query_row(
            "SELECT id, started_at, completed_at, status, total_exercise_seconds, total_rest_seconds, created_at FROM workout_sessions WHERE id = ?1",
            rusqlite::params![session_id],
            |row| {
                Ok(WorkoutSession {
                    id: row.get(0)?,
                    started_at: row.get(1)?,
                    completed_at: row.get(2)?,
                    status: row.get(3)?,
                    total_exercise_seconds: row.get(4)?,
                    total_rest_seconds: row.get(5)?,
                    created_at: row.get(6)?,
                    exercises: Vec::new(),
                })
            },
        )
        .map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, session_id, exercise_id, exercise_name, reps_per_set, num_sets, rest_seconds, sort_order, status, custom_rest_seconds FROM session_exercises WHERE session_id = ?1 ORDER BY sort_order")
        .map_err(|e| e.to_string())?;

    let exercises: Vec<SessionExercise> = stmt
        .query_map(rusqlite::params![session_id], |row| {
            Ok(SessionExercise {
                id: row.get(0)?,
                session_id: row.get(1)?,
                exercise_id: row.get(2)?,
                exercise_name: row.get(3)?,
                reps_per_set: row.get(4)?,
                num_sets: row.get(5)?,
                rest_seconds: row.get(6)?,
                sort_order: row.get(7)?,
                status: row.get(8)?,
                sets: Vec::new(),
                custom_rest_seconds: row.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .map(|mut se| {
            let mut set_stmt = conn
                .prepare("SELECT id, session_exercise_id, set_number, exercise_started_at, exercise_completed_at, rest_started_at, rest_completed_at, duration_seconds, rest_seconds_actual, status FROM workout_sets WHERE session_exercise_id = ?1 ORDER BY set_number")
                .map_err(|e| e.to_string())?;
            let sets: Vec<WorkoutSet> = set_stmt
                .query_map(rusqlite::params![se.id], |row| {
                    Ok(WorkoutSet {
                        id: row.get(0)?,
                        session_exercise_id: row.get(1)?,
                        set_number: row.get(2)?,
                        exercise_started_at: row.get(3)?,
                        exercise_completed_at: row.get(4)?,
                        rest_started_at: row.get(5)?,
                        rest_completed_at: row.get(6)?,
                        duration_seconds: row.get(7)?,
                        rest_seconds_actual: row.get(8)?,
                        status: row.get(9)?,
                    })
                })
                .map_err(|e| e.to_string())?
                .filter_map(|r| r.ok())
                .collect();
            se.sets = sets;
            Ok(se)
        })
        .filter_map(|r: Result<SessionExercise, String>| r.ok())
        .collect();

    Ok(WorkoutSession { exercises, ..session })
}

#[tauri::command]
pub fn get_session(db: State<Database>, session_id: String) -> Result<WorkoutSession, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    get_session_by_id_internal(&conn, &session_id)
}

#[tauri::command]
pub fn list_sessions(db: State<Database>) -> Result<Vec<SessionSummary>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT ws.id, ws.started_at, ws.completed_at, ws.status, ws.total_exercise_seconds, ws.total_rest_seconds,
                    (SELECT COUNT(*) FROM session_exercises WHERE session_id = ws.id) as exercise_count,
                    (SELECT COUNT(*) FROM workout_sets WHERE session_exercise_id IN (SELECT id FROM session_exercises WHERE session_id = ws.id)) as set_count,
                    ws.created_at
             FROM workout_sessions ws ORDER BY ws.created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let sessions = stmt
        .query_map([], |row| {
            Ok(SessionSummary {
                id: row.get(0)?,
                started_at: row.get(1)?,
                completed_at: row.get(2)?,
                status: row.get(3)?,
                total_exercise_seconds: row.get(4)?,
                total_rest_seconds: row.get(5)?,
                exercise_count: row.get(6)?,
                set_count: row.get(7)?,
                created_at: row.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(sessions)
}

#[tauri::command]
pub fn delete_session(db: State<Database>, session_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "DELETE FROM workout_sessions WHERE id = ?1",
        rusqlite::params![session_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn get_exercise_stats(db: State<Database>) -> Result<Vec<crate::db::models::ExerciseStats>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT e.id, e.name,
                    COUNT(DISTINCT se.session_id) as total_sessions,
                    COUNT(ws.id) as total_sets,
                    COALESCE(SUM(ws.duration_seconds), 0) as total_exercise_seconds,
                    COALESCE(SUM(ws.rest_seconds_actual), 0) as total_rest_seconds
             FROM exercises e
             LEFT JOIN session_exercises se ON e.id = se.exercise_id
             LEFT JOIN workout_sets ws ON ws.session_exercise_id = se.id
             GROUP BY e.id
             ORDER BY total_exercise_seconds DESC",
        )
        .map_err(|e| e.to_string())?;

    let stats = stmt
        .query_map([], |row| {
            Ok(crate::db::models::ExerciseStats {
                exercise_id: row.get(0)?,
                exercise_name: row.get(1)?,
                total_sessions: row.get(2)?,
                total_sets: row.get(3)?,
                total_exercise_seconds: row.get(4)?,
                total_rest_seconds: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(stats)
}
