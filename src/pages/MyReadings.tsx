import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAsync } from "../hooks";
import { fmtDate, fmtNumber } from "../format";
import { EmptyState, ErrorNotice, Loading, PageHeader, StatusBadge } from "../components/ui";
import type { ValueStatus } from "../types";

export function MyReadingsPage() {
  const [status, setStatus] = useState<ValueStatus | "">("");
  const { data, error, loading } = useAsync(async () => {
    const [values, rules] = await Promise.all([api.values.mine(), api.thresholds.list()]);
    return { values, rules };
  }, []);

  const shown = data?.values.filter((v) => !status || v.status === status) ?? [];

  return (
    <>
      <PageHeader
        title="My readings"
        description="Every reading you’ve submitted. Readings can’t be edited or removed."
        actions={
          <Link to="/submit" className="btn btn-primary">
            Submit a reading
          </Link>
        }
      />

      <div className="toolbar">
        <label className="inline-field">
          <span>Show</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as ValueStatus | "")}>
            <option value="">All readings</option>
            <option value="NORMAL">Within limits</option>
            <option value="ALERT">Alerts only</option>
          </select>
        </label>
      </div>

      <ErrorNotice error={error} />
      {loading && !data && <Loading />}

      {data && data.values.length === 0 && (
        <EmptyState title="No readings yet">Submit your first reading and it will show up here.</EmptyState>
      )}
      {data && data.values.length > 0 && shown.length === 0 && (
        <EmptyState title="No readings match this filter" />
      )}

      {shown.length > 0 && data && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Submitted</th>
                <th scope="col">Metric</th>
                <th scope="col" className="num">
                  Reading
                </th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((v) => {
                const unit = data.rules.find((r) => r.id === v.thresholdId)?.unit ?? "";
                return (
                  <tr key={v.id}>
                    <td className="cell-nowrap">{fmtDate(v.submittedAt)}</td>
                    <td className="cell-strong">{v.metricName}</td>
                    <td className="num cell-nowrap">
                      {fmtNumber(v.value)} {unit}
                    </td>
                    <td>
                      <StatusBadge status={v.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
