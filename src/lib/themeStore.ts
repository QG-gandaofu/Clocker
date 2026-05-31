import { create } from "zustand";

type Theme = "light" | "dark" | "system";

function applyTheme(theme: Theme) {
  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", isDark);
}

const stored = (localStorage.getItem("theme") as Theme) || "system";

export const useThemeStore = create<{
  theme: Theme;
  setTheme: (t: Theme) => void;
  cycleTheme: () => void;
}>((set) => ({
  theme: stored,
  setTheme: (t) => {
    localStorage.setItem("theme", t);
    applyTheme(t);
    set({ theme: t });
  },
  cycleTheme: () => {
    const modes: Theme[] = ["system", "light", "dark"];
    set((prev) => {
      const next = modes[(modes.indexOf(prev.theme) + 1) % modes.length];
      localStorage.setItem("theme", next);
      applyTheme(next);
      return { theme: next };
    });
  },
}));

// Apply on load
applyTheme(stored);
