import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { api } from "../services/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setAuth(data.access_token, data.refresh_token, data.user);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cv-login-root">
      <div className="cv-login-grid-bg" />
      <div className="cv-login-glow" />

      {/* LEFT — Hero */}
      <div className="cv-login-left">
        <div className="cv-brand">
          <img
            src="/logo.jpg"
            alt="Codevault"
            style={{ width: 180, objectFit: "contain" }}
          />
        </div>

        <div className="cv-login-hero">
          <div className="cv-ticker-strip">
            {[
              "REVENUE +14.7%",
              "CASHFLOW +8.1%",
              "CLIENTS 247",
              "POPIA ✓",
              "SARS VAT ✓",
              "BEE READY ✓",
            ].map((t, i) => (
              <span key={i} className="cv-ticker-item">
                {t}
              </span>
            ))}
          </div>
          <h1 className="cv-hero-title">
            Africa's
            <br />
            <span className="cv-hero-accent">Intelligence</span>
            <br />
            Platform
          </h1>
          <p className="cv-hero-sub">
            Real-time business analytics for South African companies — from SMME
            to Enterprise. POPIA compliant, load-shedding resilient.
          </p>
          <div className="cv-stat-row">
            {[
              { label: "Data Sources", value: "12+" },
              { label: "SA Clients", value: "247" },
              { label: "Uptime", value: "99.9%" },
            ].map((s) => (
              <div key={s.label} className="cv-stat-card">
                <div className="cv-stat-value">{s.value}</div>
                <div className="cv-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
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

      {/* RIGHT — Form */}
      <div className="cv-login-right">
        <div className="cv-login-card">
          <div className="cv-card-header">
            <img
              src="/logo.jpg"
              alt="Codevault"
              style={{ width: 140, objectFit: "contain", marginBottom: 16 }}
            />
            <h2 className="cv-card-title">Sign in</h2>
            <p className="cv-card-sub">Access your analytics dashboard</p>
          </div>

          <form onSubmit={handleLogin} className="cv-form">
            <div className="cv-field">
              <label className="cv-label">Email address</label>
              <div className="cv-input-wrap">
                <svg
                  className="cv-input-icon"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="M2 4l6 5 6-5M2 4h12v8H2V4z"
                    stroke="#4A5568"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
                <input
                  type="email"
                  className="cv-input"
                  placeholder="you@company.co.za"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="cv-field">
              <label className="cv-label">Password</label>
              <div className="cv-input-wrap">
                <svg
                  className="cv-input-icon"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <rect
                    x="3"
                    y="7"
                    width="10"
                    height="7"
                    rx="1.5"
                    stroke="#4A5568"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M5 7V5a3 3 0 016 0v2"
                    stroke="#4A5568"
                    strokeWidth="1.5"
                  />
                </svg>
                <input
                  type={showPassword ? "text" : "password"}
                  className="cv-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="cv-toggle-pw"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && <div className="cv-error">{error}</div>}

            <button type="submit" className="cv-btn-primary" disabled={loading}>
              {loading ? (
                <span className="cv-spinner" />
              ) : (
                <>
                  Sign in <span className="cv-btn-arrow">→</span>
                </>
              )}
            </button>
          </form>

          <div className="cv-divider">
            <span>or</span>
          </div>

          <button
            className="cv-btn-secondary"
            onClick={() => navigate("/register")}
          >
            Create new company account
          </button>

          <p className="cv-card-footer">
            Codevault BAaaS · POPIA Compliant · South Africa
          </p>
        </div>
      </div>
    </div>
  );
}
