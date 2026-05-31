import { create } from "zustand";

interface WorkoutStore {
  isActive: boolean;
  setActive: (v: boolean) => void;
}

export const useWorkoutStore = create<WorkoutStore>((set) => ({
  isActive: false,
  setActive: (v) => set({ isActive: v }),
}));
