import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAsync } from "../hooks";
import { Gauge, zoneOf } from "../components/Gauge";
import { fmtNumber } from "../format";
import { EmptyState, ErrorNotice, Field, Loading, PageHeader, StatusBadge } from "../components/ui";
import type { MonitoredValue, Threshold } from "../types";

export function SubmitValuePage() {
  const { data: rules, error, loading } = useAsync(() => api.thresholds.list(true), []);
  const [metric, setMetric] = useState("");
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>();
  const [result, setResult] = useState<{ reading: MonitoredValue; rule: Threshold } | null>(null);

  const selected = rules?.find((r) => r.metricName === metric) ?? rules?.[0];
  const parsed = raw.trim() === "" ? null : Number(raw);
  const liveValue = parsed !== null && Number.isFinite(parsed) ? parsed : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected || liveValue === null) return;
    setBusy(true);
    setSubmitError(undefined);
    try {
      const reading = await api.values.submit(selected.metricName, liveValue);
      setResult({ reading, rule: selected });
      setRaw("");
    } catch (err) {
      setSubmitError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Submit a reading"
        description="Enter the current value of a metric. It’s checked against the active rule straight away."
      />
      <ErrorNotice error={error} />
      {loading && !rules && <Loading />}

      {rules && rules.length === 0 && (
        <EmptyState title="No active rules yet">
          An admin needs to create a threshold rule before you can submit readings.
        </EmptyState>
      )}

      {rules && selected && (
        <form className="panel form" onSubmit={onSubmit} noValidate>
          <ErrorNotice error={submitError} />
          <Field label="Metric">
            <select
              value={selected.metricName}
              onChange={(e) => {
                setMetric(e.target.value);
                setResult(null);
              }}
            >
              {rules.map((r) => (
                <option key={r.id} value={r.metricName}>
                  {r.metricName}
                </option>
              ))}
            </select>
          </Field>

          <Field label={`Reading (${selected.unit})`}>
            <input
              type="number"
              step="any"
              inputMode="decimal"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              required
            />
          </Field>

          <Gauge min={selected.minValue} max={selected.maxValue} value={liveValue} unit={selected.unit} />

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy || liveValue === null}>
              {busy ? "Submitting…" : "Submit reading"}
            </button>
          </div>
        </form>
      )}

      {result && (
        <section className="panel result" aria-live="polite">
          <div className="result-head">
            <h2>
              {result.reading.metricName}: {fmtNumber(result.reading.value)} {result.rule.unit}
            </h2>
            <StatusBadge status={result.reading.status} />
          </div>
          <p>
            {result.reading.status === "NORMAL"
              ? `Within the allowed range of ${fmtNumber(result.rule.minValue)} to ${fmtNumber(result.rule.maxValue)} ${result.rule.unit}.`
              : `${
                  zoneOf(result.reading.value, result.rule.minValue, result.rule.maxValue) === "below"
                    ? `Below the minimum of ${fmtNumber(result.rule.minValue)}`
                    : `Above the maximum of ${fmtNumber(result.rule.maxValue)}`
                } ${result.rule.unit}. An alert was raised.`}
          </p>
          <Gauge
            min={result.rule.minValue}
            max={result.rule.maxValue}
            value={result.reading.value}
            unit={result.rule.unit}
          />
          {result.reading.status === "ALERT" && (
            <p className="result-link">
              <Link to="/alerts">View your alerts</Link>
            </p>
          )}
        </section>
      )}
    </>
  );
}
