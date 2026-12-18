import type { ReactNode } from "react";
import { ApiError } from "../api";
import { fmtDate } from "../format";
import type { Alert, AlertType, ValueStatus } from "../types";
import { Gauge } from "./Gauge";

export const alertTypeLabel: Record<AlertType, string> = {
  BELOW_MIN: "Below minimum",
  ABOVE_MAX: "Above maximum",
};

type Tone = "ok" | "hot" | "cold" | "quiet";

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: ValueStatus }) {
  return status === "NORMAL" ? <Badge tone="ok">Within limits</Badge> : <Badge tone="hot">Alert</Badge>;
}

export function AlertTypeBadge({ type }: { type: AlertType }) {
  return <Badge tone={type === "ABOVE_MAX" ? "hot" : "cold"}>{alertTypeLabel[type]}</Badge>;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return active ? <Badge tone="ok">Active</Badge> : <Badge tone="quiet">Inactive</Badge>;
}

/** Shows an API error, including any field-level messages the backend returned. */
export function ErrorNotice({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof ApiError ? error.message : "Something went wrong. Try again.";
  const fields = error instanceof ApiError ? Object.values(error.errors) : [];
  return (
    <div className="notice notice-error" role="alert">
      <p>{message}</p>
      {fields.length > 0 && (
        <ul>
          {fields.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children && <p className="empty-body">{children}</p>}
    </div>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <p className="loading" role="status">
      {label}…
    </p>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function Figures({ items }: { items: { label: string; value: number | string }[] }) {
  return (
    <dl className="figures">
      {items.map((it) => (
        <div className="figure" key={it.label}>
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One alert with its breach drawn on the gauge. `showUser` is for the admin view. */
export function AlertItem({ alert, showUser }: { alert: Alert; showUser?: boolean }) {
  const snap = alert.thresholdSnapshot;
  return (
    <li className="alert-item" data-type={alert.alertType}>
      <div className="alert-head">
        <AlertTypeBadge type={alert.alertType} />
        <span className="alert-metric">{alert.metricName}</span>
        <time className="alert-time" dateTime={alert.createdAt}>
          {fmtDate(alert.createdAt)}
        </time>
      </div>
      <p className="alert-message">{alert.message}</p>
      <Gauge min={snap.minValue} max={snap.maxValue} value={alert.submittedValue} unit={snap.unit} compact />
      {showUser && alert.submittedBy && (
        <p className="alert-meta">Submitted by {alert.submittedBy.name}</p>
      )}
    </li>
  );
}
