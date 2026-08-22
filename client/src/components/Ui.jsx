export const formatDate = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";
export const formatTime = (value) => value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
export const formatMoney = (value) => value == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

export function PageHeader({ title, description, action }) {
  return <div className="page-heading"><div><p className="section-kicker">Dayflow workspace</p><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}

export function StatGrid({ stats }) {
  return <div className="stat-grid">{stats.map(({ label, value, tone = "green" }) => <div className={`stat-card ${tone}`} key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}

export function Panel({ title, action, children, className = "" }) {
  return <section className={`surface-panel ${className}`}><div className="panel-heading"><h3>{title}</h3>{action}</div>{children}</section>;
}

export function StatusBadge({ status }) {
  return <span className={`status-pill status-${String(status || "unknown").toLowerCase().replaceAll(" ", "-")}`}>{status || "Unknown"}</span>;
}

export function DataState({ loading, error, empty, children, onRetry }) {
  if (loading) return <div className="data-state"><span className="spinner" />Loading your data...</div>;
  if (error) return <div className="data-state error-state"><strong>Something went wrong.</strong><span>{error}</span>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div>;
  if (empty) return <div className="data-state"><strong>{empty}</strong><span>There is nothing to show here yet.</span></div>;
  return children;
}

export function Table({ headers, children }) {
  return <div className="table-scroll"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}