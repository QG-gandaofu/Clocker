use crate::db::models::{CreateQueueInput, QueueExercise, WorkoutQueue};
use crate::db::Database;
use chrono::Utc;
use tauri::State;
use uuid::Uuid;

#[tauri::command]
pub fn list_queues(db: State<Database>) -> Result<Vec<WorkoutQueue>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, name, created_at FROM workout_queues ORDER BY created_at DESC")
        .map_err(|e| e.to_string())?;

    let mut queues: Vec<WorkoutQueue> = stmt
        .query_map([], |row| {
            Ok(WorkoutQueue {
                id: row.get(0)?,
                name: row.get(1)?,
                created_at: row.get(2)?,
                exercises: Vec::new(),
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    for q in &mut queues {
        let mut estmt = conn
            .prepare(
                "SELECT qe.id, qe.queue_id, qe.exercise_id, qe.rest_after_seconds, qe.sort_order, e.name
                 FROM queue_exercises qe
                 JOIN exercises e ON e.id = qe.exercise_id
                 WHERE qe.queue_id = ?1
                 ORDER BY qe.sort_order",
            )
            .map_err(|e| e.to_string())?;

        let exercises: Vec<QueueExercise> = estmt
            .query_map(rusqlite::params![q.id], |row| {
                Ok(QueueExercise {
                    id: row.get(0)?,
                    queue_id: row.get(1)?,
                    exercise_id: row.get(2)?,
                    rest_after_seconds: row.get(3)?,
                    sort_order: row.get(4)?,
                    exercise_name: row.get(5)?,
                })
            })
            .map_err(|e| e.to_string())?
            .filter_map(|r| r.ok())
            .collect();

        q.exercises = exercises;
    }

    Ok(queues)
}

#[tauri::command]
pub fn create_queue(db: State<Database>, input: CreateQueueInput) -> Result<WorkoutQueue, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    conn.execute(
        "INSERT INTO workout_queues (id, name, created_at) VALUES (?1, ?2, ?3)",
        rusqlite::params![id, input.name, now],
    )
    .map_err(|e| e.to_string())?;

    let mut exercises = Vec::new();
    for item in &input.items {
        let qe_id = Uuid::new_v4().to_string();
        conn.execute(
            "INSERT INTO queue_exercises (id, queue_id, exercise_id, rest_after_seconds, sort_order) VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![qe_id, id, item.exercise_id, item.rest_after_seconds, item.sort_order],
        )
        .map_err(|e| e.to_string())?;

        // Fetch exercise name
        let ex_name: String = conn
            .query_row(
                "SELECT name FROM exercises WHERE id = ?1",
                rusqlite::params![item.exercise_id],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?;

        exercises.push(QueueExercise {
            id: qe_id,
            queue_id: id.clone(),
            exercise_id: item.exercise_id.clone(),
            rest_after_seconds: item.rest_after_seconds,
            sort_order: item.sort_order,
            exercise_name: ex_name,
        });
    }

    Ok(WorkoutQueue {
        id,
        name: input.name,
        created_at: now,
        exercises,
    })
}

#[tauri::command]
pub fn delete_queue(db: State<Database>, id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM workout_queues WHERE id = ?1", rusqlite::params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
