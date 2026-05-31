const illustrations = {
  exercise: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <rect x="10" y="30" width="12" height="24" rx="4" fill="currentColor" opacity="0.3" />
      <rect x="26" y="20" width="12" height="44" rx="4" fill="currentColor" opacity="0.45" />
      <rect x="42" y="16" width="12" height="52" rx="4" fill="currentColor" opacity="0.6" />
      <rect x="58" y="24" width="12" height="36" rx="4" fill="currentColor" opacity="0.45" />
      <circle cx="40" cy="68" r="4" fill="currentColor" opacity="0.25" />
    </svg>
  ),
  queue: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <rect x="14" y="14" width="52" height="14" rx="4" fill="currentColor" opacity="0.25" />
      <rect x="14" y="34" width="40" height="14" rx="4" fill="currentColor" opacity="0.4" />
      <rect x="14" y="54" width="46" height="14" rx="4" fill="currentColor" opacity="0.3" />
      <circle cx="66" cy="41" r="3" fill="currentColor" opacity="0.3" />
    </svg>
  ),
  history: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="24" stroke="currentColor" strokeWidth="2" opacity="0.3" fill="none" />
      <path d="M40 28v12l8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.45" fill="none" />
      <circle cx="40" cy="40" r="3" fill="currentColor" opacity="0.45" />
    </svg>
  ),
  stats: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <rect x="14" y="46" width="12" height="20" rx="3" fill="currentColor" opacity="0.3" />
      <rect x="34" y="32" width="12" height="34" rx="3" fill="currentColor" opacity="0.5" />
      <rect x="54" y="20" width="12" height="46" rx="3" fill="currentColor" opacity="0.4" />
      <circle cx="70" cy="18" r="3" fill="currentColor" opacity="0.3" />
    </svg>
  ),
  general: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="35" r="14" stroke="currentColor" strokeWidth="2" opacity="0.3" fill="none" />
      <path d="M30 56c0-6 4.5-10 10-10s10 4 10 10" stroke="currentColor" strokeWidth="2" opacity="0.25" fill="none" />
      <path d="M22 24l4 4M58 24l-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.2" />
    </svg>
  ),
};

export default function EmptyState({
  type = "general",
  message,
  action,
}: {
  type?: keyof typeof illustrations;
  message: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      padding: "40px 20px", gap: 16,
      color: "var(--md-sys-color-on-surface-variant)",
    }}>
      <div style={{ opacity: 0.6 }}>
        {illustrations[type] ?? illustrations.general}
      </div>
      <p style={{ margin: 0, fontSize: 14 }}>{message}</p>
      {action && (
        <md-filled-tonal-button onClick={action.onClick} style={{ minWidth: 120 }}>
          {action.label}
        </md-filled-tonal-button>
      )}
    </div>
  );
}
