import { create } from "zustand";
import type { Exercise, WorkoutSession } from "../lib/commands";

interface WorkoutStore {
  exercises: Exercise[];
  currentSession: WorkoutSession | null;
  setExercises: (exercises: Exercise[]) => void;
  addExercise: (exercise: Exercise) => void;
  removeExercise: (id: string) => void;
  updateExercise: (id: string, updates: Partial<Exercise>) => void;
  setCurrentSession: (session: WorkoutSession | null) => void;
}

export const useWorkoutStore = create<WorkoutStore>((set) => ({
  exercises: [],
  currentSession: null,
  setExercises: (exercises) => set({ exercises }),
  addExercise: (exercise) =>
    set((state) => ({ exercises: [...state.exercises, exercise] })),
  removeExercise: (id) =>
    set((state) => ({
      exercises: state.exercises.filter((e) => e.id !== id),
    })),
  updateExercise: (id, updates) =>
    set((state) => ({
      exercises: state.exercises.map((e) =>
        e.id === id ? { ...e, ...updates } : e
      ),
    })),
  setCurrentSession: (session) => set({ currentSession: session }),
}));
