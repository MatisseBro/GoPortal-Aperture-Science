import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

async function fetchJSON(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.error || res.statusText || "Request failed";
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  return data;
}

function StatusPill({ healthy }) {
  return (
    <span className="status-pill">
      <span className={`dot ${healthy ? "dot-green" : "dot-red"}`} />
      {healthy ? "API en ligne" : "API indisponible"}
    </span>
  );
}

function StatCard({ label, value, subtle }) {
  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className={`stat-value ${subtle ? "stat-value-subtle" : ""}`}>{value}</p>
    </div>
  );
}

function SessionList({ sessions }) {
  if (!sessions?.length) {
    return <p className="muted">Aucune session pour le moment.</p>;
  }
  return (
    <div className="sessions">
      {sessions.map((s) => (
        <div key={s.id} className="session-card">
          <div>
            <div className="session-title">{s.chamberId}</div>
            <div className="session-sub">Subject: {s.subjectId}</div>
          </div>
          <div className="session-time">
            {new Date(s.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} →{" "}
            {new Date(s.endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      ))}
    </div>
  );
}

function SessionForm({ onCreated, setError }) {
  const [chamberId, setChamberId] = useState("CH-01");
  const [subjectId, setSubjectId] = useState("TS-2000");
  const [startAt, setStartAt] = useState("2026-02-02T10:00");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const payload = {
        chamberId,
        subjectId,
        startAt: new Date(startAt).toISOString(),
        durationMinutes: Number(durationMinutes),
      };
      const created = await fetchJSON("/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      onCreated(created);
    } catch (err) {
      setError(err.message || "Erreur lors de la création");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field">
        <label>Chamber ID</label>
        <input value={chamberId} onChange={(e) => setChamberId(e.target.value)} required />
      </div>
      <div className="field">
        <label>Subject ID</label>
        <input value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required />
      </div>
      <div className="field">
        <label>Début</label>
        <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} required />
      </div>
      <div className="field">
        <label>Durée (minutes)</label>
        <input
          type="number"
          min="1"
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
          required
        />
      </div>
      <div className="actions">
        <button type="submit" disabled={busy}>
          {busy ? "En cours..." : "Planifier une session"}
        </button>
      </div>
    </form>
  );
}

export default function App() {
  const [healthy, setHealthy] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const data = await fetchJSON("/sessions");
      setSessions(data);
    } catch (err) {
      setError(err.message || "Impossible de charger les sessions");
    }
  };

  useEffect(() => {
    Promise.all([
      fetchJSON("/health").then(() => setHealthy(true)).catch(() => setHealthy(false)),
      refresh(),
    ]).finally(() => setLoading(false));
  }, []);

  const handleCreated = (session) => {
    setSessions((prev) => [session, ...prev]);
  };

  const headline = useMemo(() => {
    const count = sessions?.length ?? 0;
    return count > 0 ? `${count} session(s) planifiée(s)` : "Aucune session planifiée";
  }, [sessions]);

  return (
    <div className="page">
      <div className="hero">
        <div>
          <p className="eyebrow">Aperture Labs</p>
          <h1>GoPortal Sessions</h1>
          <p className="lead">
            Planifie, visualise et valide les sessions de test en chambre. Front React, API Fastify, en mémoire.
          </p>
          <StatusPill healthy={healthy} />
        </div>
        <div className="badge">npm run dev</div>
      </div>

      <div className="stats">
        <StatCard label="Sessions" value={sessions?.length || 0} />
        <StatCard label="Statut API" value={healthy ? "En ligne" : "Hors ligne"} />
        <StatCard label="Port" value="3001" subtle />
      </div>

      <div className="grid">
        <div className="card">
          <div className="card-header">
            <div>
              <p className="eyebrow subtle">Planning</p>
              <p className="card-title">{headline}</p>
            </div>
            {loading && <span className="muted small">Chargement...</span>}
          </div>
          <SessionList sessions={sessions} />
        </div>

        <div className="card">
          <p className="eyebrow subtle">Nouvelle session</p>
          <p className="card-title">Planifier</p>
          <SessionForm onCreated={handleCreated} setError={setError} />
          {error && <div className="error">{error}</div>}
        </div>
      </div>
    </div>
  );
}
