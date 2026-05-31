use crate::db::models::{CreateExercise, Exercise, UpdateExercise};
use crate::db::Database;
use chrono::Utc;
use tauri::State;
use uuid::Uuid;

#[tauri::command]
pub fn list_exercises(db: State<Database>) -> Result<Vec<Exercise>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, name, note, weight, reps_per_set, num_sets, rest_seconds, sort_order, created_at, updated_at FROM exercises ORDER BY sort_order, created_at")
        .map_err(|e| e.to_string())?;
    let exercises = stmt
        .query_map([], |row| {
            Ok(Exercise {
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
    Ok(exercises)
}

#[tauri::command]
pub fn create_exercise(db: State<Database>, input: CreateExercise) -> Result<Exercise, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let note = input.note.unwrap_or_default();
    let weight = input.weight.unwrap_or_default();

    conn.execute(
        "INSERT INTO exercises (id, name, note, weight, reps_per_set, num_sets, rest_seconds, sort_order, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
        rusqlite::params![id, input.name, note, weight, input.reps_per_set, input.num_sets, input.rest_seconds, 0, now, now],
    )
    .map_err(|e| e.to_string())?;

    Ok(Exercise {
        id,
        name: input.name,
        note,
        weight,
        reps_per_set: input.reps_per_set,
        num_sets: input.num_sets,
        rest_seconds: input.rest_seconds,
        sort_order: 0,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub fn update_exercise(db: State<Database>, input: UpdateExercise) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let now = Utc::now().to_rfc3339();

    if let Some(name) = &input.name {
        conn.execute("UPDATE exercises SET name = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![name, now, input.id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(note) = &input.note {
        conn.execute("UPDATE exercises SET note = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![note, now, input.id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(weight) = &input.weight {
        conn.execute("UPDATE exercises SET weight = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![weight, now, input.id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(reps) = input.reps_per_set {
        conn.execute("UPDATE exercises SET reps_per_set = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![reps, now, input.id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(nums) = input.num_sets {
        conn.execute("UPDATE exercises SET num_sets = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![nums, now, input.id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(rest) = input.rest_seconds {
        conn.execute("UPDATE exercises SET rest_seconds = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![rest, now, input.id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(order) = input.sort_order {
        conn.execute("UPDATE exercises SET sort_order = ?1, updated_at = ?2 WHERE id = ?3", rusqlite::params![order, now, input.id])
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

#[tauri::command]
pub fn delete_exercise(db: State<Database>, id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM exercises WHERE id = ?1", rusqlite::params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
