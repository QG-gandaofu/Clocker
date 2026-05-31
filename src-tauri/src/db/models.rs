use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Exercise {
    pub id: String,
    pub name: String,
    pub note: String,
    pub weight: String,
    pub reps_per_set: i64,
    pub num_sets: i64,
    pub rest_seconds: i64,
    pub sort_order: i64,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateExercise {
    pub name: String,
    pub note: Option<String>,
    pub weight: Option<String>,
    pub reps_per_set: i64,
    pub num_sets: i64,
    pub rest_seconds: i64,
}

#[derive(Debug, Deserialize)]
pub struct UpdateExercise {
    pub id: String,
    pub name: Option<String>,
    pub note: Option<String>,
    pub weight: Option<String>,
    pub reps_per_set: Option<i64>,
    pub num_sets: Option<i64>,
    pub rest_seconds: Option<i64>,
    pub sort_order: Option<i64>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorkoutSession {
    pub id: String,
    pub started_at: String,
    pub completed_at: Option<String>,
    pub status: String,
    pub total_exercise_seconds: i64,
    pub total_rest_seconds: i64,
    pub created_at: String,
    pub exercises: Vec<SessionExercise>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SessionExercise {
    pub id: String,
    pub session_id: String,
    pub exercise_id: String,
    pub exercise_name: String,
    pub reps_per_set: i64,
    pub num_sets: i64,
    pub rest_seconds: i64,
    pub sort_order: i64,
    pub status: String,
    pub sets: Vec<WorkoutSet>,
    pub custom_rest_seconds: Option<i64>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorkoutSet {
    pub id: String,
    pub session_exercise_id: String,
    pub set_number: i64,
    pub exercise_started_at: Option<String>,
    pub exercise_completed_at: Option<String>,
    pub rest_started_at: Option<String>,
    pub rest_completed_at: Option<String>,
    pub duration_seconds: Option<i64>,
    pub rest_seconds_actual: Option<i64>,
    pub status: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SessionSummary {
    pub id: String,
    pub started_at: String,
    pub completed_at: Option<String>,
    pub status: String,
    pub total_exercise_seconds: i64,
    pub total_rest_seconds: i64,
    pub exercise_count: i64,
    pub set_count: i64,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ExerciseStats {
    pub exercise_id: String,
    pub exercise_name: String,
    pub total_sessions: i64,
    pub total_sets: i64,
    pub total_exercise_seconds: i64,
    pub total_rest_seconds: i64,
}

#[derive(Debug, Deserialize)]
pub struct CreateWorkoutSession {
    pub exercise_ids: Vec<String>,
}

// Queue models

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorkoutQueue {
    pub id: String,
    pub name: String,
    pub created_at: String,
    pub exercises: Vec<QueueExercise>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct QueueExercise {
    pub id: String,
    pub queue_id: String,
    pub exercise_id: String,
    pub rest_after_seconds: i64,
    pub sort_order: i64,
    pub exercise_name: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateQueueInput {
    pub name: String,
    pub items: Vec<CreateQueueItem>,
}

#[derive(Debug, Deserialize)]
pub struct CreateQueueItem {
    pub exercise_id: String,
    pub rest_after_seconds: i64,
    pub sort_order: i64,
}
