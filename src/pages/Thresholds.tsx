import { useState, type FormEvent } from "react";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";
import { useAsync } from "../hooks";
import { Gauge } from "../components/Gauge";
import { fmtDate } from "../format";
import {
  ActiveBadge,
  EmptyState,
  ErrorNotice,
  Field,
  Loading,
  PageHeader,
} from "../components/ui";
import type { Threshold } from "../types";

type Filter = "all" | "active" | "inactive";

export function ThresholdsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Threshold | "new" | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>();

  const { data, error, loading, reload } = useAsync(
    () => api.thresholds.list(filter === "all" ? undefined : filter === "active"),
    [filter],
  );

  async function run(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setActionError(undefined);
    try {
      await action();
      setConfirmId(null);
      reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyId(null);
    }
  }

  const reactivate = (r: Threshold) =>
    run(r.id, () =>
      api.thresholds.update(r.id, {
        metricName: r.metricName,
        unit: r.unit,
        minValue: r.minValue,
        maxValue: r.maxValue,
        active: true,
      }),
    );

  return (
    <>
      <PageHeader
        title="Threshold rules"
        description={
          isAdmin
            ? "Each metric has one active rule. Readings outside its limits raise an alert."
            : "The limits your readings are checked against."
        }
        actions={
          isAdmin && editing === null ? (
            <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
              New rule
            </button>
          ) : undefined
        }
      />

      {isAdmin && editing !== null && (
        <RuleForm
          key={editing === "new" ? "new" : editing.id}
          rule={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Filter rules">
          {(["all", "active", "inactive"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              className="segment"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f === "active" ? "Active" : "Inactive"}
            </button>
          ))}
        </div>
      </div>

      <ErrorNotice error={error ?? actionError} />
      {loading && !data && <Loading />}

      {data && data.length === 0 && (
        <EmptyState title={filter === "all" ? "No rules yet" : `No ${filter} rules`}>
          {isAdmin
            ? "Create a rule to set the limits for a metric. Operators can submit readings once a rule is active."
            : "An admin needs to create a rule before you can submit readings."}
        </EmptyState>
      )}

      {data && data.length > 0 && (
        <div className="table-wrap" aria-busy={loading}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <th scope="col">Allowed range</th>
                <th scope="col">Status</th>
                <th scope="col">Updated</th>
                {isAdmin && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="cell-strong">{r.metricName}</span>
                    {r.createdBy && <span className="cell-sub">Created by {r.createdBy.name}</span>}
                  </td>
                  <td className="cell-gauge">
                    <Gauge min={r.minValue} max={r.maxValue} unit={r.unit} compact />
                  </td>
                  <td>
                    <ActiveBadge active={r.active} />
                  </td>
                  <td className="cell-nowrap">{fmtDate(r.updatedAt)}</td>
                  {isAdmin && (
                    <td>
                      {confirmId === r.id ? (
                        <div className="confirm">
                          <p>Operators will no longer be able to submit readings for {r.metricName}.</p>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={busyId === r.id}
                              onClick={() => run(r.id, () => api.thresholds.deactivate(r.id))}
                            >
                              Deactivate rule
                            </button>
                            <button type="button" className="btn btn-quiet" onClick={() => setConfirmId(null)}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="row-actions">
                          <button type="button" className="btn btn-quiet" onClick={() => setEditing(r)}>
                            Edit
                          </button>
                          {r.active ? (
                            <button type="button" className="btn btn-quiet" onClick={() => setConfirmId(r.id)}>
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-quiet"
                              disabled={busyId === r.id}
                              onClick={() => reactivate(r)}
                            >
                              Reactivate
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function RuleForm({
  rule,
  onSaved,
  onCancel,
}: {
  rule: Threshold | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [metricName, setMetricName] = useState(rule?.metricName ?? "");
  const [unit, setUnit] = useState(rule?.unit ?? "");
  const [min, setMin] = useState(rule ? String(rule.minValue) : "");
  const [max, setMax] = useState(rule ? String(rule.maxValue) : "");
  const [active, setActive] = useState(rule?.active ?? true);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);

    const minValue = Number(min);
    const maxValue = Number(max);
    if (min.trim() === "" || max.trim() === "" || !Number.isFinite(minValue) || !Number.isFinite(maxValue)) {
      setError(new ApiError("Enter a minimum and a maximum as numbers.", 400));
      return;
    }
    if (minValue >= maxValue) {
      setError(new ApiError("The minimum must be lower than the maximum.", 400));
      return;
    }

    const input = { metricName: metricName.trim(), unit: unit.trim(), minValue, maxValue };
    setBusy(true);
    try {
      if (rule) await api.thresholds.update(rule.id, { ...input, active });
      else await api.thresholds.create(input);
      onSaved();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const fieldErrors = error instanceof ApiError ? error.errors : {};

  return (
    <form className="panel form form-grid" onSubmit={onSubmit} noValidate>
      <h2 className="form-title">{rule ? `Edit ${rule.metricName}` : "New threshold rule"}</h2>
      <div className="form-full">
        <ErrorNotice error={error} />
      </div>
      <Field label="Metric name" error={fieldErrors.metricName} hint="Saved in capitals, for example TEMPERATURE.">
        <input type="text" value={metricName} onChange={(e) => setMetricName(e.target.value)} maxLength={60} required />
      </Field>
      <Field label="Unit" error={fieldErrors.unit} hint="For example °C or bar.">
        <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={20} required />
      </Field>
      <Field label="Minimum" error={fieldErrors.minValue}>
        <input type="number" step="any" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} required />
      </Field>
      <Field label="Maximum" error={fieldErrors.maxValue}>
        <input type="number" step="any" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} required />
      </Field>
      {rule && (
        <label className="check form-full">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span>Active. Operators can submit readings for this metric.</span>
        </label>
      )}
      <div className="form-actions form-full">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : rule ? "Save changes" : "Create rule"}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
