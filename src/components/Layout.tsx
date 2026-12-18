import { NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../auth";
import type { Role } from "../types";

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="6" y="14" width="20" height="4" rx="2" className="brand-track" />
      <circle cx="22" cy="16" r="4.5" className="brand-dot" />
    </svg>
  );
}

const NAV: { to: string; label: string; roles: Role[]; end?: boolean }[] = [
  { to: "/", label: "Overview", roles: ["ADMIN", "OPERATOR"], end: true },
  { to: "/submit", label: "Submit a reading", roles: ["OPERATOR"] },
  { to: "/readings", label: "My readings", roles: ["OPERATOR"] },
  { to: "/alerts", label: "Alerts", roles: ["ADMIN", "OPERATOR"] },
  { to: "/thresholds", label: "Threshold rules", roles: ["ADMIN", "OPERATOR"] },
];

export function Layout() {
  const { user, signOut } = useAuth();
  if (!user) return null;
  const links = NAV.filter((n) => n.roles.includes(user.role));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <BrandMark />
          <span className="brand-name">Threshold Alerts</span>
        </div>
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="nav-link">
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <p className="account-name">{user.name}</p>
          <p className="account-role">{user.role === "ADMIN" ? "Admin" : "Operator"}</p>
          <button type="button" className="btn btn-quiet-dark" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="main" id="main">
        <Outlet />
      </main>
    </div>
  );
}

export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
