import { Route, Routes } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Exercises from "./pages/Exercises";
import WorkoutSessionPage from "./pages/WorkoutSession";
import History from "./pages/History";
import Stats from "./pages/Stats";
import Settings from "./pages/Settings";

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/exercises" element={<Exercises />} />
      <Route path="/workout/start" element={<WorkoutSessionPage />} />
      <Route path="/workout/:sessionId" element={<WorkoutSessionPage />} />
      <Route path="/history" element={<History />} />
      <Route path="/stats" element={<Stats />} />
      <Route path="/settings" element={<Settings />} />
    </Routes>
  );
}
