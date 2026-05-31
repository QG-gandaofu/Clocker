mod commands;
mod db;

use db::Database;
use std::path::PathBuf;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let app_dir: PathBuf = app
                .path()
                .app_data_dir()
                .expect("failed to get app data dir");
            let database =
                Database::new(&app_dir).expect("failed to initialize database");
            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::exercises::list_exercises,
            commands::exercises::create_exercise,
            commands::exercises::update_exercise,
            commands::exercises::delete_exercise,
            commands::workouts::create_workout_session,
            commands::workouts::create_workout_session_from_queue,
            commands::workouts::start_set,
            commands::workouts::complete_set,
            commands::workouts::start_rest,
            commands::workouts::complete_rest,
            commands::workouts::complete_session,
            commands::workouts::get_session,
            commands::workouts::list_sessions,
            commands::workouts::get_exercise_stats,
            commands::workouts::delete_session,
            commands::export::export_data,
            commands::queues::list_queues,
            commands::queues::create_queue,
            commands::queues::delete_queue,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
