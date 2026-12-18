import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { useAsync } from "../hooks";
import { fmtDate, fmtNumber } from "../format";
import {
  AlertItem,
  EmptyState,
  ErrorNotice,
  Figures,
  Loading,
  PageHeader,
  StatusBadge,
} from "../components/ui";

export function Dashboard() {
  const { user } = useAuth();
  return user?.role === "ADMIN" ? <AdminOverview name={user.name} /> : <OperatorOverview name={user?.name ?? ""} />;
}

function AdminOverview({ name }: { name: string }) {
  const { data, error, loading } = useAsync(
    async () => {
      const [rules, alerts] = await Promise.all([api.thresholds.list(), api.alerts.all()]);
      return { rules, alerts };
    },
    [],
  );

  return (
    <>
      <PageHeader
        title="Overview"
        description={`Signed in as ${name}.`}
        actions={
          <Link to="/thresholds" className="btn btn-primary">
            Manage rules
          </Link>
        }
      />
      <ErrorNotice error={error} />
      {loading && !data && <Loading />}
      {data && (
        <>
          <Figures
            items={[
              { label: "Active rules", value: data.rules.filter((r) => r.active).length },
              { label: "Alerts in total", value: data.alerts.length },
              { label: "Above maximum", value: data.alerts.filter((a) => a.alertType === "ABOVE_MAX").length },
              { label: "Below minimum", value: data.alerts.filter((a) => a.alertType === "BELOW_MIN").length },
            ]}
          />
          <section className="section">
            <div className="section-head">
              <h2>Latest alerts</h2>
              {data.alerts.length > 0 && <Link to="/alerts">See all alerts</Link>}
            </div>
            {data.alerts.length === 0 ? (
              <EmptyState title="No alerts yet">
                Alerts appear here when an operator submits a reading outside a rule’s limits.
              </EmptyState>
            ) : (
              <ul className="alert-list">
                {data.alerts.slice(0, 5).map((a) => (
                  <AlertItem key={a.id} alert={a} showUser />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}

function OperatorOverview({ name }: { name: string }) {
  const { data, error, loading } = useAsync(
    async () => {
      const [values, alerts, rules] = await Promise.all([
        api.values.mine(),
        api.alerts.mine(),
        api.thresholds.list(),
      ]);
      return { values, alerts, rules };
    },
    [],
  );

  return (
    <>
      <PageHeader
        title="Overview"
        description={`Signed in as ${name}.`}
        actions={
          <Link to="/submit" className="btn btn-primary">
            Submit a reading
          </Link>
        }
      />
      <ErrorNotice error={error} />
      {loading && !data && <Loading />}
      {data && (
        <>
          <Figures
            items={[
              { label: "Readings submitted", value: data.values.length },
              { label: "Within limits", value: data.values.filter((v) => v.status === "NORMAL").length },
              { label: "Alerts raised", value: data.alerts.length },
              { label: "Active rules", value: data.rules.filter((r) => r.active).length },
            ]}
          />
          <section className="section">
            <div className="section-head">
              <h2>Latest readings</h2>
              {data.values.length > 0 && <Link to="/readings">See all readings</Link>}
            </div>
            {data.values.length === 0 ? (
              <EmptyState title="You haven’t submitted a reading yet">
                Pick a metric and enter its current value. It’s checked against the rule straight away.
              </EmptyState>
            ) : (
              <ul className="reading-list">
                {data.values.slice(0, 5).map((v) => {
                  const unit = data.rules.find((r) => r.id === v.thresholdId)?.unit ?? "";
                  return (
                    <li key={v.id} className="reading-item">
                      <span className="reading-metric">{v.metricName}</span>
                      <span className="reading-value">
                        {fmtNumber(v.value)} {unit}
                      </span>
                      <StatusBadge status={v.status} />
                      <time className="reading-time" dateTime={v.submittedAt}>
                        {fmtDate(v.submittedAt)}
                      </time>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
