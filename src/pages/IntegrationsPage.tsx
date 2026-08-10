import { useState, useEffect } from "react";
import { CheckCircle, RefreshCw, AlertCircle, X, Clock } from "lucide-react";
import { api } from "../services/api";
import { useAuthStore } from "../store/authStore";

const card: React.CSSProperties = { background: "var(--bg-card)", border: "1px solid var(--border-light)", borderRadius: 14 };
const label: React.CSSProperties = { fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted,#4a5568)", marginBottom: 6 };
const muted: React.CSSProperties = { fontSize: 12, color: "var(--text-muted,#4a5568)" };

type Integration = {
  key: string; name: string; category: string; desc: string;
  color: string; icon: string;
  is_connected: boolean; connected_at: string | null; last_sync_at: string | null;
  has_oauth: boolean;
};

function timeAgo(iso: string | null): string {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function IntegrationsPage() {
  const { can } = useAuthStore();
  const canManage = can("integrations:manage");

  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading]           = useState(true);
  const [connecting, setConnecting]     = useState<string | null>(null);
  const [syncing, setSyncing]           = useState<string | null>(null);
  const [catFilter, setCatFilter]       = useState("All");
  const [error, setError]               = useState("");
  const [toast, setToast]               = useState("");

  const categories = ["All", "Accounting", "CRM", "Payroll", "Banking"];

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/integrations/");
      setIntegrations(data);
    } catch {
      setError("Could not load integrations. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const connect = async (key: string, name: string) => {
    if (!canManage) { setError("Only Admins and Managers can connect integrations."); return; }
    setConnecting(key);
    setError("");
    try {
      const { data } = await api.post("/integrations/connect", { key });

      if (data.redirect_required) {
        window.location.href = data.oauth_url;
        return;
      }

      setIntegrations((prev) => prev.map((i) => i.key === key
        ? { ...i, is_connected: true, connected_at: data.connected_at, last_sync_at: data.connected_at }
        : i));
      setToast(`${name} connected successfully`);
      setTimeout(() => setToast(""), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || `Failed to connect ${name}.`);
    } finally {
      setConnecting(null);
    }
  };

  const disconnect = async (key: string, name: string) => {
    if (!canManage) { setError("Only Admins and Managers can disconnect integrations."); return; }
    if (!confirm(`Disconnect ${name}? Your dashboards will stop receiving live updates from this source.`)) return;
    try {
      await api.post(`/integrations/${key}/disconnect`);
      setIntegrations((prev) => prev.map((i) => i.key === key
        ? { ...i, is_connected: false, connected_at: null, last_sync_at: null }
        : i));
      setToast(`${name} disconnected`);
      setTimeout(() => setToast(""), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || `Failed to disconnect ${name}.`);
    }
  };

  const sync = async (key: string, name: string) => {
    setSyncing(key);
    try {
      const { data } = await api.post(`/integrations/${key}/sync`);
      setIntegrations((prev) => prev.map((i) => i.key === key ? { ...i, last_sync_at: data.last_sync_at } : i));
      setToast(`${name} synced`);
      setTimeout(() => setToast(""), 2500);
    } catch (err: any) {
      setError(err.response?.data?.detail || `Failed to sync ${name}.`);
    } finally {
      setSyncing(null);
    }
  };

  const visible    = catFilter === "All" ? integrations : integrations.filter((i) => i.category === catFilter);
  const connCount  = integrations.filter((i) => i.is_connected).length;
  const lastSync   = integrations.filter((i) => i.last_sync_at).sort((a, b) => new Date(b.last_sync_at!).getTime() - new Date(a.last_sync_at!).getTime())[0]?.last_sync_at;

  const kpis = [
    { label: "Available",    value: String(integrations.length), sub: "More coming soon",         color: "#00d4a8" },
    { label: "Connected",    value: String(connCount),           sub: connCount ? "Active syncs" : "Connect first app", color: connCount ? "#22c55e" : "#4a5568" },
    { label: "Data Sources", value: String(connCount),           sub: "Feeding dashboard",         color: "#a78bfa" },
    { label: "Last Sync",    value: lastSync ? timeAgo(lastSync) : "—", sub: lastSync ? "Streaming" : "Not yet synced", color: "#4a9eff" },
  ];

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 className="cv-page-title">Integrations</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>Connect your business tools to unlock real-time analytics</p>
        </div>
        <button onClick={load} style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 9, border: "1px solid var(--border-light,rgba(255,255,255,0.07))", background: "rgba(255,255,255,0.03)", color: "var(--text-muted,#4a5568)", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {!canManage && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "rgba(245,166,35,0.08)", border: "1px solid rgba(245,166,35,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13, color: "#f5a623" }}>
          <AlertCircle size={15} /> You have view-only access. Contact an Administrator to connect or manage integrations.
        </div>
      )}

      {toast && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13, color: "#4ade80" }}>
          <CheckCircle size={15} /> {toast}
        </div>
      )}
      {error && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 16px", background: "rgba(255,77,109,0.1)", border: "1px solid rgba(255,77,109,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13, color: "#ff4d6d" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}><AlertCircle size={15} /> {error}</span>
          <button onClick={() => setError("")} style={{ background: "none", border: "none", cursor: "pointer", color: "#ff4d6d" }}><X size={14} /></button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
        {kpis.map((k) => (
          <div key={k.label} style={{ ...card, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg,${k.color},transparent)` }} />
            <div style={label}>{k.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", letterSpacing: "-0.5px", lineHeight: 1, marginBottom: 6 }}>{k.value}</div>
            <div style={muted}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        {categories.map((c) => (
          <button key={c} onClick={() => setCatFilter(c)} style={{ padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 500, border: "1px solid var(--border-light,rgba(255,255,255,0.07))", cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s", background: catFilter === c ? "rgba(0,212,168,0.12)" : "var(--cv-card-bg,#111827)", color: catFilter === c ? "#00d4a8" : "var(--text-muted,#4a5568)" }}>
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 60, display: "flex", justifyContent: "center" }}><div className="cv-spinner" /></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
          {visible.map((intg) => (
            <div key={intg.key} style={{ ...card, padding: 20, display: "flex", flexDirection: "column", gap: 14, transition: "all 0.2s", borderColor: intg.is_connected ? `${intg.color}40` : "var(--border-light,rgba(255,255,255,0.07))" }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = intg.is_connected ? `${intg.color}60` : "rgba(0,212,168,0.25)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = intg.is_connected ? `${intg.color}40` : "var(--border-light,rgba(255,255,255,0.07))")}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: intg.color + "20", border: `1px solid ${intg.color}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: intg.color }}>
                    {intg.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary,#f0f4ff)" }}>{intg.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted,#4a5568)" }}>{intg.category}</div>
                  </div>
                </div>
                {intg.is_connected && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 600, color: "#4ade80", padding: "3px 8px", background: "rgba(34,197,94,0.1)", borderRadius: 20, border: "1px solid rgba(34,197,94,0.2)" }}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} /> Live
                  </div>
                )}
              </div>

              <div style={{ fontSize: 12, color: "var(--text-secondary,#8892a4)", lineHeight: 1.5 }}>{intg.desc}</div>

              {intg.is_connected ? (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--text-muted,#4a5568)" }}>
                    <Clock size={11} /> Synced {timeAgo(intg.last_sync_at)}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => sync(intg.key, intg.name)} disabled={syncing === intg.key} style={{ flex: 1, padding: "8px 12px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 8, fontSize: 12, color: "#4ade80", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", fontFamily: "inherit" }}>
                      {syncing === intg.key ? <RefreshCw size={12} style={{ animation: "spin 1s linear infinite" }} /> : <CheckCircle size={12} />}
                      {syncing === intg.key ? "Syncing…" : "Sync Now"}
                    </button>
                    <button onClick={() => disconnect(intg.key, intg.name)} disabled={!canManage} style={{ padding: "8px 12px", background: "rgba(255,77,109,0.08)", border: "1px solid rgba(255,77,109,0.2)", borderRadius: 8, color: "#ff4d6d", fontSize: 12, cursor: canManage ? "pointer" : "not-allowed", fontFamily: "inherit", opacity: canManage ? 1 : 0.5 }}>
                      Disconnect
                    </button>
                  </div>
                </>
              ) : (
                <button onClick={() => connect(intg.key, intg.name)} disabled={connecting === intg.key || !canManage}
                  style={{ padding: "9px 16px", background: connecting === intg.key ? "rgba(0,212,168,0.08)" : "rgba(0,212,168,0.1)", border: "1px solid rgba(0,212,168,0.25)", borderRadius: 8, color: "#00d4a8", fontSize: 12, fontWeight: 600, cursor: canManage ? "pointer" : "not-allowed", fontFamily: "inherit", transition: "all 0.15s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: canManage ? 1 : 0.5 }}
                >
                  {connecting === intg.key ? <><RefreshCw size={12} style={{ animation: "spin 1s linear infinite" }} /> Connecting…</> : "Connect →"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
