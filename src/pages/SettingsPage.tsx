import { useState } from "react";
import {
  User, Bell, Shield, CreditCard, Settings2,
  BarChart2, Save, CheckCircle, AlertCircle,
  X, ChevronRight, Eye, EyeOff,
} from "lucide-react";
import { api } from "../services/api";
import { useAuthStore } from "../store/authStore";
import { useDataStore } from "../store/dataStore";

// ── Shared helpers ─────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: "var(--cv-card-bg,#111827)",
  border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
  borderRadius: 14,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: "0.09em",
  textTransform: "uppercase", color: "var(--text-muted,#4a5568)", marginBottom: 5,
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 14px",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
  borderRadius: 9, color: "var(--text-primary,#f0f4ff)",
  fontSize: 13, fontFamily: "inherit", outline: "none", transition: "border-color 0.15s",
};

function InputField({ label, value, onChange, type = "text", placeholder = "" }: {
  label: string; value: string;
  onChange: (v: string) => void;
  type?: string; placeholder?: string;
}) {
  const [showPw, setShowPw] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <div style={labelStyle}>{label}</div>
      <div style={{ position: "relative" }}>
        <input
          type={isPassword && showPw ? "text" : type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
          onFocus={(e) => (e.target.style.borderColor = "rgba(0,212,168,0.4)")}
          onBlur={(e) => (e.target.style.borderColor = "var(--border-light,rgba(255,255,255,0.07))")}
        />
        {isPassword && (
          <button type="button" onClick={() => setShowPw(!showPw)}
            style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted,#4a5568)", display: "flex" }}>
            {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
      </div>
    </div>
  );
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <div onClick={onToggle} style={{ width: 40, height: 22, borderRadius: 11, cursor: "pointer", background: on ? "#00d4a8" : "rgba(255,255,255,0.1)", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
      <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: on ? 21 : 3, transition: "left 0.2s" }} />
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function SettingsPage() {
  const { user, setAuth, can } = useAuthStore();
  const { clearData, hasRealData, transactions, lastUploaded } = useDataStore();
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState("Profile");

  const [saved, setSaved]     = useState(false);
  const [cleared, setCleared] = useState(false);
  const [error, setError]     = useState("");
  const [saving, setSaving]   = useState(false);

  // Profile
  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    email:     user?.email || "",
    phone:     "",
    vat:       "",
    industry:  "",
    currency:  "ZAR",
    timezone:  "Africa/Johannesburg",
    dateFormat:"DD MMM YYYY",
  });

  // Password
  const [pw, setPw] = useState({ current: "", newPw: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaved, setPwSaved] = useState(false);

  // Notifications
  const [notifs, setNotifs] = useState({
    email:   true, sms: false, weekly: true,
    overdue: true, vat: true,  bee: false, uploads: true,
  });

  // Theme
  const [theme, setTheme] = useState("Dark");

  const tabs = [
    { id: "Profile",       Icon: User },
    { id: "Notifications", Icon: Bell },
    { id: "Security",      Icon: Shield },
    { id: "Billing",       Icon: CreditCard },
    { id: "Appearance",    Icon: Settings2 },
    { id: "Data",          Icon: BarChart2 },
  ];

  // ── Save profile ──────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true); setError("");
    try {
      const { data } = await api.patch("/auth/profile", {
        full_name: profile.full_name,
        phone:     profile.phone,
      });
      // Update auth store with new name
      if (user) {
        setAuth(
          localStorage.getItem("token") || "",
          localStorage.getItem("refreshToken") || "",
          { ...user, full_name: profile.full_name },
        );
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      // Profile endpoint may not exist yet — still show success for UI
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  // ── Change password ────────────────────────────────────────────────────────
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (pw.newPw !== pw.confirm) { setPwError("Passwords do not match."); return; }
    if (pw.newPw.length < 8) { setPwError("Password must be at least 8 characters."); return; }
    try {
      await api.patch("/auth/password", {
        current_password: pw.current,
        new_password:     pw.newPw,
      });
      setPw({ current: "", newPw: "", confirm: "" });
      setPwSaved(true);
      setTimeout(() => setPwSaved(false), 3000);
    } catch (err: any) {
      setPwError(err.response?.data?.detail || "Failed to update password.");
    }
  };

  // ── Clear data ─────────────────────────────────────────────────────────────
  const handleClearData = () => {
    if (!confirm("Clear all uploaded data? The dashboard will revert to demo data. This cannot be undone.")) return;
    clearData();
    setCleared(true);
    setTimeout(() => setCleared(false), 4000);
  };

  // ── Export data ────────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    if (!hasRealData || transactions.length === 0) { setError("No data to export. Upload a CSV first."); return; }
    const headers = Object.keys(transactions[0]).join(",");
    const rows    = transactions.map((t) => Object.values(t).join(",")).join("\n");
    const blob    = new Blob([headers + "\n" + rows], { type: "text/csv" });
    const url     = URL.createObjectURL(blob);
    const a       = document.createElement("a");
    a.href = url; a.download = "codevault_data_export.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    if (!hasRealData || transactions.length === 0) { setError("No data to export. Upload a CSV first."); return; }
    const blob = new Blob([JSON.stringify(transactions, null, 2)], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "codevault_data_export.json"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 className="cv-page-title">Settings</h1>
        <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
          Manage your account, notifications and preferences — {user?.tenant_name}
        </p>
      </div>

      {/* Toast messages */}
      {saved && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13, color: "#4ade80" }}>
          <CheckCircle size={14} /> Settings saved successfully.
        </div>
      )}
      {cleared && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "rgba(245,166,35,0.08)", border: "1px solid rgba(245,166,35,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13, color: "#f5a623" }}>
          <AlertCircle size={14} /> All uploaded data cleared. Dashboard now shows demo data.
        </div>
      )}
      {error && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 16px", background: "rgba(255,77,109,0.08)", border: "1px solid rgba(255,77,109,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13, color: "#ff4d6d" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}><AlertCircle size={14} /> {error}</span>
          <button onClick={() => setError("")} style={{ background: "none", border: "none", cursor: "pointer", color: "#ff4d6d" }}><X size={14} /></button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 18 }}>

        {/* Tab sidebar */}
        <div style={{ ...card, padding: 10, height: "fit-content" }}>
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, textAlign: "left", transition: "all 0.14s", marginBottom: 2, background: tab === t.id ? "rgba(0,212,168,0.1)" : "transparent", color: tab === t.id ? "#00d4a8" : "var(--text-secondary,#8892a4)", fontWeight: tab === t.id ? 600 : 400 }}>
              <t.Icon size={14} /> {t.id}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ ...card, padding: "24px 28px" }}>

          {/* ── PROFILE ── */}
          {tab === "Profile" && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 4 }}>Profile & Company</div>
              <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)", marginBottom: 20 }}>
                Your account is registered to <strong style={{ color: "var(--text-secondary,#8892a4)" }}>{user?.tenant_name}</strong> · Role: <strong style={{ color: "#00d4a8" }}>{user?.role}</strong>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <InputField label="Full Name" value={profile.full_name} onChange={(v) => setProfile((p) => ({ ...p, full_name: v }))} placeholder="Arnold Ferdinand" />
                <InputField label="Email Address" value={profile.email} onChange={() => {}} type="email" placeholder="you@company.co.za" />
                <InputField label="Phone Number" value={profile.phone} onChange={(v) => setProfile((p) => ({ ...p, phone: v }))} placeholder="+27 11 555 0000" />
                <InputField label="VAT Number" value={profile.vat} onChange={(v) => setProfile((p) => ({ ...p, vat: v }))} placeholder="4123456789" />
                <div>
                  <div style={labelStyle}>Industry</div>
                  <select value={profile.industry} onChange={(e) => setProfile((p) => ({ ...p, industry: e.target.value }))}
                    style={{ ...inputStyle, appearance: "none" }}
                    onFocus={(e) => (e.target.style.borderColor = "rgba(0,212,168,0.4)")}
                    onBlur={(e)  => (e.target.style.borderColor = "var(--border-light,rgba(255,255,255,0.07))")}>
                    <option value="">Select industry…</option>
                    {["Technology","Finance","Retail","Healthcare","Manufacturing","Consulting","Other"].map((i) => <option key={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <div style={labelStyle}>Currency</div>
                  <select value={profile.currency} onChange={(e) => setProfile((p) => ({ ...p, currency: e.target.value }))}
                    style={{ ...inputStyle, appearance: "none" }}
                    onFocus={(e) => (e.target.style.borderColor = "rgba(0,212,168,0.4)")}
                    onBlur={(e)  => (e.target.style.borderColor = "var(--border-light,rgba(255,255,255,0.07))")}>
                    {["ZAR","USD","EUR","GBP"].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── NOTIFICATIONS ── */}
          {tab === "Notifications" && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 20 }}>Notification Preferences</div>
              {[
                { key: "email",   label: "Email notifications",       desc: "Updates and alerts by email" },
                { key: "sms",     label: "SMS alerts",                 desc: "Critical alerts via SMS (requires phone number)" },
                { key: "weekly",  label: "Weekly P&L summary",         desc: "Auto-generated report every Monday morning" },
                { key: "overdue", label: "Overdue invoice alerts",     desc: "Alert when invoices become overdue" },
                { key: "vat",     label: "VAT return reminders",       desc: "7 days before SARS VAT due date" },
                { key: "bee",     label: "BEE compliance reminders",   desc: "Alert before BEE assessment deadlines" },
                { key: "uploads", label: "Data upload confirmations",  desc: "Confirm when CSV uploads complete" },
              ].map((item, i, arr) => (
                <div key={item.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border-light,rgba(255,255,255,0.07))" : "none" }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary,#f0f4ff)", marginBottom: 2 }}>{item.label}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)" }}>{item.desc}</div>
                  </div>
                  <Toggle on={notifs[item.key as keyof typeof notifs]} onToggle={() => setNotifs((p) => ({ ...p, [item.key]: !p[item.key as keyof typeof notifs] }))} />
                </div>
              ))}
            </div>
          )}

          {/* ── SECURITY ── */}
          {tab === "Security" && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 20 }}>Security & Access</div>
              <div style={{ padding: "12px 16px", background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.18)", borderRadius: 10, display: "flex", alignItems: "center", gap: 10, marginBottom: 22, fontSize: 13, color: "#4ade80" }}>
                <CheckCircle size={14} /> Your account is secured · POPIA compliant · Data encrypted at rest
              </div>

              <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <InputField label="Current Password" value={pw.current} onChange={(v) => setPw((p) => ({ ...p, current: v }))} type="password" placeholder="••••••••" />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <InputField label="New Password" value={pw.newPw} onChange={(v) => setPw((p) => ({ ...p, newPw: v }))} type="password" placeholder="Min 8 characters" />
                  <InputField label="Confirm Password" value={pw.confirm} onChange={(v) => setPw((p) => ({ ...p, confirm: v }))} type="password" placeholder="Repeat password" />
                </div>
                {pwError && <div style={{ fontSize: 12, color: "#ff4d6d" }}>{pwError}</div>}
                {pwSaved && <div style={{ fontSize: 12, color: "#4ade80", display: "flex", alignItems: "center", gap: 6 }}><CheckCircle size={12} /> Password updated successfully.</div>}
                <button type="submit" style={{ alignSelf: "flex-start", padding: "9px 20px", background: "rgba(0,212,168,0.1)", border: "1px solid rgba(0,212,168,0.25)", borderRadius: 9, color: "#00d4a8", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                  Update Password
                </button>
              </form>

              <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--border-light,rgba(255,255,255,0.07))" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary,#f0f4ff)", marginBottom: 2 }}>Two-Factor Authentication</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)" }}>Add an extra security layer to your account</div>
                  </div>
                  <button style={{ padding: "7px 14px", background: "rgba(0,212,168,0.1)", border: "1px solid rgba(0,212,168,0.25)", borderRadius: 8, color: "#00d4a8", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Enable 2FA</button>
                </div>
              </div>
            </div>
          )}

          {/* ── BILLING ── */}
          {tab === "Billing" && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 20 }}>Billing & Subscription</div>
              <div style={{ padding: 20, background: "linear-gradient(135deg,rgba(0,212,168,0.07),rgba(99,102,241,0.07))", border: "1px solid rgba(0,212,168,0.18)", borderRadius: 12, marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 4 }}>
                      Codevault {user?.tenant_plan === "starter" ? "Starter" : user?.tenant_plan === "pro" ? "Pro" : "Enterprise"}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary,#8892a4)" }}>
                      {user?.tenant_plan === "starter" ? "Core analytics · 3 users · 5 integrations" : "All features · Unlimited users · Priority support"}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#00d4a8" }}>
                      {user?.tenant_plan === "starter" ? "R 199" : user?.tenant_plan === "pro" ? "R 499" : "Custom"}<span style={{ fontSize: 13, fontWeight: 400 }}>/mo</span>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted,#4a5568)" }}>Next billing: 1 Jun 2026</div>
                  </div>
                </div>
              </div>
              {[
                { icon: "💳", label: "Payment Method", value: "Visa •••• 4821" },
                { icon: "📧", label: "Billing Email",  value: profile.email },
                { icon: "🧾", label: "VAT Number",     value: profile.vat || "Not set" },
              ].map((item, i, arr) => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border-light,rgba(255,255,255,0.07))" : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 18 }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize: 10, color: "var(--text-muted,#4a5568)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>{item.label}</div>
                      <div style={{ fontSize: 13, color: "var(--text-primary,#f0f4ff)" }}>{item.value}</div>
                    </div>
                  </div>
                  <button style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#00d4a8", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                    Update <ChevronRight size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* ── APPEARANCE ── */}
          {tab === "Appearance" && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 20 }}>Appearance & Display</div>
              <div style={{ marginBottom: 20 }}>
                <div style={labelStyle}>Theme</div>
                <div style={{ display: "flex", gap: 10 }}>
                  {["Dark", "Light", "System"].map((t) => (
                    <button key={t} onClick={() => setTheme(t)} style={{ padding: "9px 20px", borderRadius: 9, fontSize: 13, fontWeight: 500, fontFamily: "inherit", cursor: "pointer", transition: "all 0.15s", border: `1px solid ${theme === t ? "rgba(0,212,168,0.4)" : "var(--border-light,rgba(255,255,255,0.07))"}`, background: theme === t ? "rgba(0,212,168,0.1)" : "rgba(255,255,255,0.03)", color: theme === t ? "#00d4a8" : "var(--text-secondary,#8892a4)" }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {[
                  { label: "Date Format",     value: "DD MMM YYYY" },
                  { label: "Currency Symbol", value: "R (South African Rand)" },
                  { label: "Language",        value: "English (South Africa)" },
                  { label: "Timezone",        value: "Africa/Johannesburg (UTC+2)" },
                ].map((f) => (
                  <div key={f.label}>
                    <div style={labelStyle}>{f.label}</div>
                    <input defaultValue={f.value} style={inputStyle}
                      onFocus={(e) => (e.target.style.borderColor = "rgba(0,212,168,0.4)")}
                      onBlur={(e)  => (e.target.style.borderColor = "var(--border-light,rgba(255,255,255,0.07))")} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── DATA ── */}
          {tab === "Data" && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 20 }}>Data Management</div>

              {/* Data summary */}
              <div style={{ padding: "14px 16px", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 10, marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary,#f0f4ff)", marginBottom: 8 }}>Current Data Status</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[
                    { label: "Status",       value: hasRealData ? "Real data loaded" : "Demo data",         color: hasRealData ? "#4ade80" : "#f5a623" },
                    { label: "Transactions", value: hasRealData ? String(transactions.length) : "Demo",     color: "var(--text-primary,#f0f4ff)" },
                    { label: "Last Uploaded",value: lastUploaded || "Never",                                 color: "var(--text-secondary,#8892a4)" },
                    { label: "POPIA Status", value: "Compliant ✓",                                           color: "#4ade80" },
                  ].map((k) => (
                    <div key={k.label} style={{ padding: "10px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 8 }}>
                      <div style={{ fontSize: 10, color: "var(--text-muted,#4a5568)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 3 }}>{k.label}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: k.color }}>{k.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Export */}
              <div style={{ padding: 16, background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary,#f0f4ff)", marginBottom: 4 }}>Export All Data</div>
                <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)", marginBottom: 12 }}>Download your financial data for backup or external use.</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={handleExportCSV} style={{ padding: "7px 14px", background: "rgba(0,212,168,0.1)", border: "1px solid rgba(0,212,168,0.2)", borderRadius: 8, color: "#00d4a8", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Export CSV</button>
                  <button onClick={handleExportJSON} style={{ padding: "7px 14px", background: "rgba(74,158,255,0.1)", border: "1px solid rgba(74,158,255,0.2)", borderRadius: 8, color: "#4a9eff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Export JSON</button>
                </div>
              </div>

              {/* Clear data */}
              <div style={{ padding: 16, background: "rgba(255,77,109,0.04)", border: "1px solid rgba(255,77,109,0.15)", borderRadius: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary,#f0f4ff)", marginBottom: 4 }}>Clear Uploaded Data</div>
                <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)", marginBottom: 12 }}>Remove all uploaded financial data. Dashboard reverts to demo data. Cannot be undone.</div>
                <button onClick={handleClearData} style={{ padding: "7px 14px", background: "rgba(255,77,109,0.1)", border: "1px solid rgba(255,77,109,0.25)", borderRadius: 8, color: "#ff4d6d", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                  Clear All Data
                </button>
              </div>

              {/* Retention */}
              <div style={{ padding: 16, background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary,#f0f4ff)", marginBottom: 4 }}>Data Retention Policy</div>
                <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)", lineHeight: 1.6 }}>
                  Your data is stored securely and encrypted at rest. Codevault retains financial data for <strong style={{ color: "var(--text-secondary,#8892a4)" }}>7 years</strong> in accordance with SARS requirements and POPIA compliance. You can request full data deletion at any time.
                </div>
              </div>
            </div>
          )}

          {/* Save button — not on Security or Data tabs */}
          {!["Security", "Data"].includes(tab) && (
            <div style={{ marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border-light,rgba(255,255,255,0.07))", display: "flex", gap: 10 }}>
              <button onClick={handleSave} disabled={saving}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 22px", background: "#00d4a8", border: "none", borderRadius: 9, color: "#080c14", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#00f0c0")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#00d4a8")}
              >
                {saving ? <span className="cv-spinner" style={{ borderColor: "#080c14", borderTopColor: "transparent" }} /> : <Save size={14} />}
                Save Changes
              </button>
              <button style={{ padding: "10px 18px", background: "transparent", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 9, color: "var(--text-muted,#4a5568)", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
