import { ChangeEvent, FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useAuthStore } from "../store/authStore";

export default function RegisterPage() {
  const [form, setForm] = useState({
    company_name: "",
    full_name: "",
    email: "",
    password: "",
    industry: "",
    vat_number: "",
  });
  const [step, setStep] = useState(1); // 2-step form
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const set =
    (field: string) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      setStep(2);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/register", form);
      setAuth(data.access_token, data.refresh_token, data.user);
      navigate("/dashboard");
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { paddingLeft: 14 };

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
            Join Africa's
            <br />
            <span className="cv-hero-accent">Intelligence</span>
            <br />
            Platform
          </h1>
          <p className="cv-hero-sub">
            Set up your company in under 2 minutes. Connect your accounting
            software, get instant analytics.
          </p>

          {/* Step indicator */}
          <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
            {[
              { n: 1, label: "Company details" },
              { n: 2, label: "Your account" },
            ].map((s) => (
              <div
                key={s.n}
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    background:
                      step >= s.n
                        ? "var(--teal, #00d4a8)"
                        : "rgba(255,255,255,0.1)",
                    color: step >= s.n ? "#080c14" : "rgba(255,255,255,0.4)",
                  }}
                >
                  {step > s.n ? "✓" : s.n}
                </div>
                <span
                  style={{
                    fontSize: 13,
                    color:
                      step >= s.n
                        ? "rgba(255,255,255,0.9)"
                        : "rgba(255,255,255,0.3)",
                  }}
                >
                  {s.label}
                </span>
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

      {/* RIGHT */}
      <div className="cv-login-right">
        <div className="cv-login-card">
          <div className="cv-card-header">
            <img
              src="/logo.jpg"
              alt="Codevault"
              style={{ width: 140, objectFit: "contain", marginBottom: 16 }}
            />
            <h2 className="cv-card-title">
              {step === 1 ? "Create your company" : "Set up your account"}
            </h2>
            <p className="cv-card-sub">
              {step === 1
                ? "Step 1 of 2 — Company details"
                : "Step 2 of 2 — Your login details"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="cv-form">
            {/* STEP 1 — Company */}
            {step === 1 && (
              <>
                <div className="cv-field">
                  <label className="cv-label">Company name *</label>
                  <div className="cv-input-wrap">
                    <input
                      type="text"
                      className="cv-input"
                      style={inputStyle}
                      placeholder="Acme Pty Ltd"
                      value={form.company_name}
                      onChange={set("company_name")}
                      required
                    />
                  </div>
                </div>

                <div className="cv-field">
                  <label className="cv-label">Industry</label>
                  <div className="cv-input-wrap">
                    <select
                      className="cv-input"
                      style={{ ...inputStyle, appearance: "none" }}
                      value={form.industry}
                      onChange={set("industry")}
                    >
                      <option value="">Select industry…</option>
                      {[
                        "Technology",
                        "Finance & Banking",
                        "Retail",
                        "Healthcare",
                        "Manufacturing",
                        "Consulting",
                        "Construction",
                        "Mining",
                        "Agriculture",
                        "Other",
                      ].map((i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="cv-field">
                  <label className="cv-label">
                    VAT Number{" "}
                    <span
                      style={{
                        color: "var(--text-muted,#4a5568)",
                        fontWeight: 400,
                      }}
                    >
                      (optional)
                    </span>
                  </label>
                  <div className="cv-input-wrap">
                    <input
                      type="text"
                      className="cv-input"
                      style={inputStyle}
                      placeholder="4123456789"
                      value={form.vat_number}
                      onChange={set("vat_number")}
                    />
                  </div>
                </div>
              </>
            )}

            {/* STEP 2 — Account */}
            {step === 2 && (
              <>
                <div
                  style={{
                    padding: "10px 14px",
                    background: "rgba(0,212,168,0.08)",
                    border: "1px solid rgba(0,212,168,0.2)",
                    borderRadius: 9,
                    fontSize: 13,
                    color: "#00d4a8",
                    marginBottom: 4,
                  }}
                >
                  🏢 {form.company_name}
                  {form.industry && (
                    <span
                      style={{ color: "rgba(255,255,255,0.4)", marginLeft: 8 }}
                    >
                      · {form.industry}
                    </span>
                  )}
                </div>

                <div className="cv-field">
                  <label className="cv-label">Your full name *</label>
                  <div className="cv-input-wrap">
                    <input
                      type="text"
                      className="cv-input"
                      style={inputStyle}
                      placeholder="Arnold Ferdinand"
                      value={form.full_name}
                      onChange={set("full_name")}
                      required
                    />
                  </div>
                </div>

                <div className="cv-field">
                  <label className="cv-label">Work email *</label>
                  <div className="cv-input-wrap">
                    <input
                      type="email"
                      className="cv-input"
                      style={inputStyle}
                      placeholder="you@company.co.za"
                      value={form.email}
                      onChange={set("email")}
                      required
                    />
                  </div>
                </div>

                <div className="cv-field">
                  <label className="cv-label">Password *</label>
                  <div className="cv-input-wrap">
                    <input
                      type="password"
                      className="cv-input"
                      style={inputStyle}
                      placeholder="Min 8 characters"
                      value={form.password}
                      onChange={set("password")}
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 12,
                    color: "var(--text-muted,#4a5568)",
                    marginTop: -4,
                  }}
                >
                  You will be the{" "}
                  <strong style={{ color: "var(--text-secondary,#8892a4)" }}>
                    Administrator
                  </strong>{" "}
                  of your company account. You can invite team members after
                  setup.
                </div>
              </>
            )}

            {error && <div className="cv-error">{error}</div>}

            <button type="submit" className="cv-btn-primary" disabled={loading}>
              {loading ? (
                <span className="cv-spinner" />
              ) : step === 1 ? (
                <>
                  Next — Account Setup <span className="cv-btn-arrow">→</span>
                </>
              ) : (
                <>
                  Create Company Account <span className="cv-btn-arrow">→</span>
                </>
              )}
            </button>

            {step === 2 && (
              <button
                type="button"
                className="cv-btn-secondary"
                onClick={() => setStep(1)}
                style={{ marginTop: 4 }}
              >
                ← Back
              </button>
            )}
          </form>

          <div className="cv-divider">
            <span>already have an account?</span>
          </div>
          <button
            className="cv-btn-secondary"
            onClick={() => navigate("/login")}
          >
            Sign in
          </button>
          <p className="cv-card-footer">
            Codevault BAaaS · POPIA Compliant · South Africa
          </p>
        </div>
      </div>
    </div>
  );
}
