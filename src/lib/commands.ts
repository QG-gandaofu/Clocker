import { invoke } from "@tauri-apps/api/core";

export interface Exercise {
  id: string;
  name: string;
  note: string;
  weight: string;
  reps_per_set: number;
  num_sets: number;
  rest_seconds: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateExerciseInput {
  name: string;
  note?: string;
  weight?: string;
  reps_per_set: number;
  num_sets: number;
  rest_seconds: number;
}

export interface UpdateExerciseInput {
  id: string;
  name?: string;
  note?: string;
  weight?: string;
  reps_per_set?: number;
  num_sets?: number;
  rest_seconds?: number;
  sort_order?: number;
}

export interface WorkoutSet {
  id: string;
  session_exercise_id: string;
  set_number: number;
  exercise_started_at: string | null;
  exercise_completed_at: string | null;
  rest_started_at: string | null;
  rest_completed_at: string | null;
  duration_seconds: number | null;
  rest_seconds_actual: number | null;
  status: string;
}

export interface SessionExercise {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_name: string;
  reps_per_set: number;
  num_sets: number;
  rest_seconds: number;
  sort_order: number;
  status: string;
  sets: WorkoutSet[];
  custom_rest_seconds: number | null;
}

export interface WorkoutSession {
  id: string;
  started_at: string;
  completed_at: string | null;
  status: string;
  total_exercise_seconds: number;
  total_rest_seconds: number;
  created_at: string;
  exercises: SessionExercise[];
}

export interface SessionSummary {
  id: string;
  started_at: string;
  completed_at: string | null;
  status: string;
  total_exercise_seconds: number;
  total_rest_seconds: number;
  exercise_count: number;
  set_count: number;
  created_at: string;
}

export interface ExerciseStats {
  exercise_id: string;
  exercise_name: string;
  total_sessions: number;
  total_sets: number;
  total_exercise_seconds: number;
  total_rest_seconds: number;
}

export interface WorkoutQueue {
  id: string;
  name: string;
  created_at: string;
  exercises: QueueExercise[];
}

export interface QueueExercise {
  id: string;
  queue_id: string;
  exercise_id: string;
  rest_after_seconds: number;
  sort_order: number;
  exercise_name: string;
}

export interface CreateQueueInput {
  name: string;
  items: { exercise_id: string; rest_after_seconds: number; sort_order: number }[];
}

export const exercises = {
  list: () => invoke<Exercise[]>("list_exercises"),
  create: (input: CreateExerciseInput) => invoke<Exercise>("create_exercise", { input }),
  update: (input: UpdateExerciseInput) => invoke<void>("update_exercise", { input }),
  delete: (id: string) => invoke<void>("delete_exercise", { id }),
};

export const workouts = {
  createSession: (exerciseIds: string[]) =>
    invoke<WorkoutSession>("create_workout_session", { input: { exercise_ids: exerciseIds } }),
  createSessionFromQueue: (queueId: string) =>
    invoke<WorkoutSession>("create_workout_session_from_queue", { queueId }),
  startSet: (setId: string) => invoke<void>("start_set", { setId }),
  completeSet: (setId: string) => invoke<void>("complete_set", { setId }),
  startRest: (setId: string) => invoke<void>("start_rest", { setId }),
  completeRest: (setId: string) => invoke<void>("complete_rest", { setId }),
  completeSession: (sessionId: string) => invoke<WorkoutSession>("complete_session", { sessionId }),
  getSession: (sessionId: string) => invoke<WorkoutSession>("get_session", { sessionId }),
  listSessions: () => invoke<SessionSummary[]>("list_sessions"),
  getExerciseStats: () => invoke<ExerciseStats[]>("get_exercise_stats"),
  deleteSession: (id: string) => invoke<void>("delete_session", { sessionId: id }),
};

export const queues = {
  list: () => invoke<WorkoutQueue[]>("list_queues"),
  create: (input: CreateQueueInput) => invoke<WorkoutQueue>("create_queue", { input }),
  delete: (id: string) => invoke<void>("delete_queue", { id }),
};

export const exportData = {
  all: (start_date?: string, end_date?: string) => invoke<string>("export_data", { startDate: start_date ?? null, endDate: end_date ?? null }),
};
