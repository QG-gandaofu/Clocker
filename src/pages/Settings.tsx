import { useThemeStore } from "../lib/themeStore";
import { useNavigate } from "react-router-dom";

export default function Settings() {
  const navigate = useNavigate();
  const { theme, setTheme } = useThemeStore();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <md-icon-button onClick={() => navigate(-1)}>
          <span className="material-symbols-outlined">arrow_back</span>
        </md-icon-button>
        <h2 style={{ fontSize: 18, fontWeight: 500 }}>设置</h2>
      </div>

      <div style={{
        background: "var(--md-sys-color-surface-container)",
        borderRadius: 12, padding: 16,
        display: "flex", flexDirection: "column", gap: 12,
      }}>
        <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)", marginBottom: 4 }}>
          颜色主题
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["system", "light", "dark"] as const).map((t) => {
            const icons: Record<string, string> = { system: "contrast", light: "light_mode", dark: "dark_mode" };
            const labels: Record<string, string> = { system: "跟随系统", light: "浅色", dark: "深色" };
            const isActive = theme === t;
            return (
              <div
                key={t}
                onClick={() => setTheme(t)}
                style={{
                  flex: 1, padding: "16px 0", borderRadius: 8, cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                  background: isActive ? "var(--md-sys-color-primary-container)" : "var(--md-sys-color-surface)",
                  color: isActive ? "var(--md-sys-color-on-primary-container)" : "var(--md-sys-color-on-surface-variant)",
                  fontSize: 13,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 24 }}>{icons[t]}</span>
                <span>{labels[t]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
