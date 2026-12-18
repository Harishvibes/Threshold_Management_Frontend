import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api";
import { useAuth } from "../auth";
import { AuthArt } from "../components/AuthArt";
import { ErrorNotice, Field } from "../components/ui";
import type { Role } from "../types";

const POINTS = [
  "Set safe ranges for any metric you track",
  "Log readings in seconds, from anywhere",
  "Be alerted the instant a limit is crossed",
  "Keep a complete record of every breach",
];

function AuthMark() {
  return (
    <svg className="auth-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" className="auth-mark-ring" />
      <path d="M16 6.5 25 22H7Z" className="auth-mark-tri" />
      <circle cx="16" cy="17" r="2.2" className="auth-mark-dot" />
    </svg>
  );
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="auth">
      <section className="auth-aside">
        <div className="auth-brand">
          <AuthMark />
          <span className="auth-brand-name">Threshold Alerts</span>
        </div>
        <AuthArt />
        <div className="auth-copy">
          <h2 className="auth-headline">Every limit watched.<br />Every breach recorded.</h2>
          <ul className="auth-points">
            {POINTS.map((text) => (
              <li key={text}>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="auth-main">
        <div className="auth-card">
          <header className="auth-head">
            <p className="auth-eyebrow">Threshold Alerts</p>
            <h1>{title}</h1>
            <p className="auth-sub">{subtitle}</p>
          </header>
          {children}
        </div>
      </section>
    </div>
  );
}

export function LoginPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const fieldErrors = error instanceof ApiError ? error.errors : {};

  return (
    <AuthShell title="Sign in" subtitle="Welcome back. Your limits are being watched.">
      <form onSubmit={onSubmit} className="form" noValidate>
        <ErrorNotice error={error} />
        <Field label="Email" error={fieldErrors.email}>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password" error={fieldErrors.password}>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { user, signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "OPERATOR" as Role, adminKey: "" });
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await signUp(form);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const fieldErrors = error instanceof ApiError ? error.errors : {};

  return (
    <AuthShell title="Create an account" subtitle="Set up access in under a minute.">
      <form onSubmit={onSubmit} className="form" noValidate>
        <ErrorNotice error={error} />
        <Field label="Name" error={fieldErrors.name}>
          <input type="text" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} required />
        </Field>
        <Field label="Email" error={fieldErrors.email}>
          <input type="email" autoComplete="username" value={form.email} onChange={(e) => set("email", e.target.value)} required />
        </Field>
        <Field label="Password" error={fieldErrors.password} hint="8 to 72 characters.">
          <input
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            required
          />
        </Field>
        <Field
          label="Role"
          hint={
            form.role === "OPERATOR"
              ? "Operators submit readings and see their own alerts."
              : "Admins manage threshold rules and see every alert."
          }
        >
          <select value={form.role} onChange={(e) => set("role", e.target.value as Role)}>
            <option value="OPERATOR">Operator</option>
            <option value="ADMIN">Admin</option>
          </select>
        </Field>
        {form.role === "ADMIN" && (
          <Field label="Admin key" hint="The registration key set by whoever runs the backend.">
            <input type="password" value={form.adminKey} onChange={(e) => set("adminKey", e.target.value)} />
          </Field>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="auth-switch">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
