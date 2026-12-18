import { useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useAsync } from "../hooks";
import { AlertItem, EmptyState, ErrorNotice, Loading, PageHeader } from "../components/ui";
import type { AlertType } from "../types";

export function AlertsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [type, setType] = useState<AlertType | "">("");
  const [metricInput, setMetricInput] = useState("");
  const [metric, setMetric] = useState("");

  const { data, error, loading } = useAsync(
    () =>
      isAdmin
        ? api.alerts.all({ alertType: type || undefined, metricName: metric.trim() || undefined })
        : api.alerts.mine(type || undefined),
    [type, metric, isAdmin],
  );

  const filtered = type !== "" || metric !== "";

  function applyMetric(e: FormEvent) {
    e.preventDefault();
    setMetric(metricInput);
  }

  function clear() {
    setType("");
    setMetric("");
    setMetricInput("");
  }

  return (
    <>
      <PageHeader
        title={isAdmin ? "All alerts" : "My alerts"}
        description={
          isAdmin
            ? "Every alert raised across the system. Alerts are created automatically and can’t be edited."
            : "Alerts raised by your own readings. They’re created automatically and can’t be edited."
        }
      />

      <form className="toolbar" onSubmit={applyMetric}>
        <label className="inline-field">
          <span>Type</span>
          <select value={type} onChange={(e) => setType(e.target.value as AlertType | "")}>
            <option value="">All types</option>
            <option value="ABOVE_MAX">Above maximum</option>
            <option value="BELOW_MIN">Below minimum</option>
          </select>
        </label>
        {isAdmin && (
          <label className="inline-field">
            <span>Metric</span>
            <input
              type="text"
              value={metricInput}
              placeholder="TEMPERATURE"
              onChange={(e) => setMetricInput(e.target.value)}
              onBlur={() => setMetric(metricInput)}
            />
          </label>
        )}
        {filtered && (
          <button type="button" className="btn btn-quiet" onClick={clear}>
            Clear filters
          </button>
        )}
      </form>

      <ErrorNotice error={error} />
      {loading && !data && <Loading />}

      {data && data.length === 0 && (
        <EmptyState title={filtered ? "No alerts match these filters" : "No alerts yet"}>
          {filtered
            ? "Try a different type or metric."
            : isAdmin
              ? "Alerts appear here when an operator submits a reading outside a rule’s limits."
              : "You’ll see an alert here when one of your readings falls outside its limits."}
        </EmptyState>
      )}

      {data && data.length > 0 && (
        <ul className="alert-list" aria-busy={loading}>
          {data.map((a) => (
            <AlertItem key={a.id} alert={a} showUser={isAdmin} />
          ))}
        </ul>
      )}
    </>
  );
}
