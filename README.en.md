# Clocker · 打卡器

A workout tracking app for Android, built with [Tauri](https://tauri.app) v2 + React + Rust.

Track your exercises, create workout queues, and monitor your progress.

## Features

- **Exercise Library** — Create exercises with reps, sets, rest time, and optional weight
- **Single Exercise Mode** — Pick one exercise and complete all your sets
- **Queue Mode** — Chain multiple exercises together into a workout routine
- **Rest Timer** — Automatic countdown between sets with skip support
- **Workout History** — Review past sessions, drill into per-set details, delete records
- **Export Data** — Export all workouts as JSON with optional date range filter
- **Statistics** — Bar charts and summaries for total exercise time, sets completed, sessions count, and per-exercise averages
- **Child Lock** — Long-press to unlock before exiting a workout (prevents accidental taps)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile Shell | [Tauri v2](https://v2.tauri.app) (Android) |
| Frontend | React 19, TypeScript, Vite |
| Backend | Rust (Tauri commands) |
| Database | SQLite via `rusqlite` |
| Charts | Recharts |
| UI | Material Web Components (`md-*`) |

## Project Structure

```
clocker/
├── src/                    # React frontend
│   ├── components/         # Shared components (EmptyState, etc.)
│   ├── hooks/              # Custom hooks (useTimer, useWakeLock)
│   ├── lib/                # API commands, utils, stores
│   └── pages/              # Route pages (Dashboard, Exercises, History, Stats, …)
├── src-tauri/              # Rust backend
│   └── src/
│       ├── commands/       # Tauri commands (exercises, workouts, queues, export)
│       └── db/             # Database models & migrations
└── README.md
```

## Screenshots

*(add screenshots here)*

## Build from Source

Prerequisites: [Tauri v2 Android setup](https://v2.tauri.app/start/prerequisites/)

```bash
cd clocker

# Install JS dependencies
npm install

# Build Android APK
npx tauri android build --target aarch64

# Install to connected device
adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk
```

## License

MIT
