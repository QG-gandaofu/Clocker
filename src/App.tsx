import { useEffect } from "react";
import { BrowserRouter, NavLink, useLocation } from "react-router-dom";
import AppRouter from "./router";
import { useWorkoutStore } from "./lib/workoutStore";

function AppHeader() {
  const location = useLocation();
  const showTitle = location.pathname === "/";

  return (
    <header className="app-header">
      {showTitle && <h1>Clocker</h1>}
      <div className="app-header-actions" style={{ marginLeft: showTitle ? undefined : "auto" }} />
    </header>
  );
}

function App() {
  const workoutActive = useWorkoutStore((s) => s.isActive);

  useEffect(() => {
    const updateSafeArea = () => {
      const top = document.documentElement.style.getPropertyValue("--status-bar-height");
      if (top) {
        document.documentElement.style.setProperty("--safe-area-top", top);
      }
    };
    updateSafeArea();
  }, []);

  return (
    <BrowserRouter>
      <div className="app-container">
        <AppHeader />
        <main className="app-content">
          <AppRouter />
        </main>
        {!workoutActive && (
          <nav className="app-nav">
            <NavLink to="/" end>
              <span className="material-symbols-outlined">home</span>
              <span>首页</span>
            </NavLink>
            <NavLink to="/exercises">
              <span className="material-symbols-outlined">list_alt</span>
              <span>项目</span>
            </NavLink>
            <NavLink to="/history">
              <span className="material-symbols-outlined">history</span>
              <span>记录</span>
            </NavLink>
            <NavLink to="/stats">
              <span className="material-symbols-outlined">bar_chart</span>
              <span>统计</span>
            </NavLink>
          </nav>
        )}
      </div>
    </BrowserRouter>
  );
}

export default App;
