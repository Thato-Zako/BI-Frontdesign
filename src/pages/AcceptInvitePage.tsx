import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { useAuthStore } from "../store/authStore";

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [form, setForm] = useState({
    full_name: "",
    password: "",
    confirm: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [inviteInfo, setInviteInfo] = useState<{
    email: string;
    tenant_name: string;
    role: string;
  } | null>(null);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      return;
    }
    api
      .get(`/auth/invite-info?token=${token}`)
      .then((res) => {
        setInviteInfo(res.data);
        setTokenValid(true);
      })
      .catch(() => setTokenValid(false));
  }, [token]);

  const set = (f: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [f]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/accept-invite", {
        token,
        full_name: form.full_name,
        password: form.password,
      });
      setAuth(data.access_token, data.refresh_token, data.user);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to accept invitation.");
    } finally {
      setLoading(false);
    }
  };

  const roleLabel: Record<string, string> = {
    admin: "Administrator",
    manager: "Manager",
    viewer: "Viewer",
  };

  const roleColor: Record<string, string> = {
    admin: "#00d4a8",
    manager: "#a78bfa",
    viewer: "#4a9eff",
  };

  if (tokenValid === null) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#080c14",
        }}
      >
        <div className="cv-spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (tokenValid === false) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#080c14",
          flexDirection: "column",
          gap: 16,
          textAlign: "center",
          padding: 24,
        }}
      >
        <div style={{ fontSize: 48 }}>🔗</div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: "#f0f4ff",
          }}
        >
          Invalid or Expired Invite Link
        </div>
        <div
          style={{
            fontSize: 14,
            color: "#4a5568",
            maxWidth: 360,
          }}
        >
          This invitation link is invalid or has expired. Ask your administrator
          to send a new invite.
        </div>
        <button className="cv-btn-primary" onClick={() => navigate("/login")}>
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="cv-login-root">
      <div className="cv-login-grid-bg" />
      <div className="cv-login-glow" />

      {/* LEFT */}
      <div className="cv-login-left">
        <div className="cv-brand">
          <img
            src="/logo.jpg"
            alt="Codevault"
            style={{ width: 180, objectFit: "contain" }}
          />
        </div>
        <div className="cv-login-hero">
          <h1 className="cv-hero-title">
            You've been
            <br />
            <span className="cv-hero-accent">invited</span>
            <br />
            to join
          </h1>
          {inviteInfo && (
            <div
              style={{
                marginTop: 24,
                padding: "16px 20px",
                background: "rgba(0,212,168,0.08)",
                border: "1px solid rgba(0,212,168,0.2)",
                borderRadius: 12,
              }}
            >
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#f0f4ff",
                  marginBottom: 6,
                }}
              >
                🏢 {inviteInfo.tenant_name}
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "#8892a4",
                  marginBottom: 8,
                }}
              >
                Invited as:
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  padding: "4px 12px",
                  borderRadius: 20,
                  background: `${roleColor[inviteInfo.role] || "#4a9eff"}18`,
                  color: roleColor[inviteInfo.role] || "#4a9eff",
                }}
              >
                {roleLabel[inviteInfo.role] || inviteInfo.role}
              </span>
            </div>
          )}
        </div>
        <div className="cv-compliance-bar">
          {[
            "POPIA Compliant",
            "SARS Ready",
            "BEE Analytics",
            "Load Shedding Resilient",
          ].map((c) => (
            <span key={c} className="cv-compliance-pill">
              <span className="cv-pill-dot" />
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* RIGHT */}
      <div className="cv-login-right">
        <div className="cv-login-card">
          <div className="cv-card-header">
            <img
              src="/logo.jpg"
              alt="Codevault"
              style={{ width: 140, objectFit: "contain", marginBottom: 16 }}
            />
            <h2 className="cv-card-title">Activate your account</h2>
            {inviteInfo && (
              <p className="cv-card-sub">
                Joining as <strong>{inviteInfo.email}</strong>
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="cv-form">
            <div className="cv-field">
              <label className="cv-label">Your full name *</label>
              <div className="cv-input-wrap">
                <input
                  type="text"
                  className="cv-input"
                  style={{ paddingLeft: 14 }}
                  placeholder="Arnold Ferdinand"
                  value={form.full_name}
                  onChange={set("full_name")}
                  required
                />
              </div>
            </div>
            <div className="cv-field">
              <label className="cv-label">Create password *</label>
              <div className="cv-input-wrap">
                <input
                  type="password"
                  className="cv-input"
                  style={{ paddingLeft: 14 }}
                  placeholder="Min 8 characters"
                  value={form.password}
                  onChange={set("password")}
                  required
                  minLength={8}
                />
              </div>
            </div>
            <div className="cv-field">
              <label className="cv-label">Confirm password *</label>
              <div className="cv-input-wrap">
                <input
                  type="password"
                  className="cv-input"
                  style={{ paddingLeft: 14 }}
                  placeholder="Repeat password"
                  value={form.confirm}
                  onChange={set("confirm")}
                  required
                />
              </div>
            </div>
            {error && <div className="cv-error">{error}</div>}
            <button type="submit" className="cv-btn-primary" disabled={loading}>
              {loading ? (
                <span className="cv-spinner" />
              ) : (
                <>
                  Activate Account <span className="cv-btn-arrow">→</span>
                </>
              )}
            </button>
          </form>
          <p className="cv-card-footer">
            Codevault BAaaS · POPIA Compliant · South Africa
          </p>
        </div>
      </div>
    </div>
  );
}
