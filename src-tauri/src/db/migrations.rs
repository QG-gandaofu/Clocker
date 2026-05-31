use rusqlite::Connection;

pub fn run_migrations(conn: &Connection) -> Result<(), rusqlite::Error> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS exercises (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            reps_per_set INTEGER NOT NULL,
            num_sets INTEGER NOT NULL,
            rest_seconds INTEGER NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS workout_sessions (
            id TEXT PRIMARY KEY,
            started_at TEXT NOT NULL,
            completed_at TEXT,
            status TEXT NOT NULL DEFAULT 'active',
            total_exercise_seconds INTEGER NOT NULL DEFAULT 0,
            total_rest_seconds INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS session_exercises (
            id TEXT PRIMARY KEY,
            session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
            exercise_id TEXT NOT NULL REFERENCES exercises(id),
            exercise_name TEXT NOT NULL,
            reps_per_set INTEGER NOT NULL,
            num_sets INTEGER NOT NULL,
            rest_seconds INTEGER NOT NULL,
            sort_order INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending'
        );

        CREATE TABLE IF NOT EXISTS workout_sets (
            id TEXT PRIMARY KEY,
            session_exercise_id TEXT NOT NULL REFERENCES session_exercises(id) ON DELETE CASCADE,
            set_number INTEGER NOT NULL,
            exercise_started_at TEXT,
            exercise_completed_at TEXT,
            rest_started_at TEXT,
            rest_completed_at TEXT,
            duration_seconds INTEGER,
            rest_seconds_actual INTEGER,
            status TEXT NOT NULL DEFAULT 'pending'
        );

        CREATE TABLE IF NOT EXISTS workout_queues (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS queue_exercises (
            id TEXT PRIMARY KEY,
            queue_id TEXT NOT NULL REFERENCES workout_queues(id) ON DELETE CASCADE,
            exercise_id TEXT NOT NULL REFERENCES exercises(id),
            rest_after_seconds INTEGER NOT NULL,
            sort_order INTEGER NOT NULL
        );
        ",
    )?;

    // Add custom_rest_seconds column if it doesn't exist
    conn.execute_batch(
        "ALTER TABLE session_exercises ADD COLUMN custom_rest_seconds INTEGER;",
    )
    .ok();

    // Add weight column to exercises if it doesn't exist
    conn.execute_batch(
        "ALTER TABLE exercises ADD COLUMN weight TEXT NOT NULL DEFAULT '';",
    )
    .ok();

    Ok(())
}
