import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Download,
  Share2,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  Trash2,
  Calendar,
  X,
  Copy,
  CheckCheck,
  FileText,
  Mail,
} from "lucide-react";
import { api } from "../services/api";

// ─── Shared style helpers ──────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border-light)",
  borderRadius: 14,
};

const sectionTitle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 700,
  color: "var(--text-primary,#f0f4ff)",
  letterSpacing: "-0.2px",
};

const muted: React.CSSProperties = {
  fontSize: 12,
  color: "var(--text-muted,#4a5568)",
};

const label: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--text-muted,#4a5568)",
  marginBottom: 6,
};

// ─── Reports Page ─────────────────────────────────────────────────────────────
const REPORTS = [
  {
    name: "Monthly P&L Statement",
    desc: "Profit & loss for April 2026",
    date: "28 Apr 2026",
    type: "Financial",
    size: "245 KB",
    icon: "📊",
  },
  {
    name: "Cash Flow Report",
    desc: "8-week cash flow analysis",
    date: "28 Apr 2026",
    type: "Financial",
    size: "189 KB",
    icon: "💧",
  },
  {
    name: "Client Revenue Report",
    desc: "Revenue breakdown by client",
    date: "28 Apr 2026",
    type: "Sales",
    size: "312 KB",
    icon: "🏢",
  },
  {
    name: "VAT Return — Mar 2026",
    desc: "SARS VAT submission report",
    date: "25 Mar 2026",
    type: "Tax",
    size: "156 KB",
    icon: "📋",
  },
  {
    name: "BEE Scorecard Q1 2026",
    desc: "B-BBEE compliance scorecard",
    date: "01 Mar 2026",
    type: "Compliance",
    size: "428 KB",
    icon: "✅",
  },
  {
    name: "Expense Analysis",
    desc: "Cost breakdown by category",
    date: "27 Apr 2026",
    type: "Financial",
    size: "201 KB",
    icon: "📉",
  },
  {
    name: "Power BI Export — Apr",
    desc: "Full dataset for Power BI refresh",
    date: "28 Apr 2026",
    type: "BI Export",
    size: "1.2 MB",
    icon: "⚡",
  },
];

const TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  Financial: { bg: "rgba(0,212,168,0.1)", color: "#00d4a8" },
  Sales: { bg: "rgba(167,139,250,0.1)", color: "#a78bfa" },
  Tax: { bg: "rgba(245,166,35,0.1)", color: "#f5a623" },
  Compliance: { bg: "rgba(34,197,94,0.1)", color: "#22c55e" },
  "BI Export": { bg: "rgba(74,158,255,0.1)", color: "#4a9eff" },
};

export { ReportsPage } from "./ReportsPage";

// ─── Integrations Page ─────────────────────────────────────────────────────────────
const INTEGRATIONS = [
  {
    name: "Xero",
    category: "Accounting",
    desc: "Sync invoices, expenses and bank feeds",
    color: "#00B4E3",
    icon: "X",
    connected: false,
  },
  {
    name: "Sage Business Cloud",
    category: "Accounting",
    desc: "SA-native accounting & payroll integration",
    color: "#00D97E",
    icon: "S",
    connected: false,
  },
  {
    name: "QuickBooks",
    category: "Accounting",
    desc: "Small business accounting and invoicing",
    color: "#2CA01C",
    icon: "Q",
    connected: false,
  },
  {
    name: "Salesforce",
    category: "CRM",
    desc: "Sync customer data and pipeline analytics",
    color: "#00A1E0",
    icon: "SF",
    connected: false,
  },
  {
    name: "HubSpot",
    category: "CRM",
    desc: "Marketing, sales and service analytics",
    color: "#FF7A59",
    icon: "H",
    connected: false,
  },
  {
    name: "PaySpace",
    category: "Payroll",
    desc: "SA payroll and HR analytics",
    color: "#7C6CF8",
    icon: "P",
    connected: false,
  },
  {
    name: "SimplePay",
    category: "Payroll",
    desc: "Simple South African payroll processing",
    color: "#F5A623",
    icon: "SP",
    connected: false,
  },
  {
    name: "Standard Bank API",
    category: "Banking",
    desc: "Real-time bank feed and transaction sync",
    color: "#0066CC",
    icon: "SB",
    connected: false,
  },
  {
    name: "Nedbank Connect",
    category: "Banking",
    desc: "Business banking data integration",
    color: "#007A3D",
    icon: "N",
    connected: false,
  },
];

export function IntegrationsPage() {
  const [integrations, setIntegrations] = useState(INTEGRATIONS);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState("All");
  const categories = ["All", "Accounting", "CRM", "Payroll", "Banking"];

  const connect = (name: string) => {
    setConnecting(name);
    setTimeout(() => {
      setIntegrations((prev) =>
        prev.map((i) => (i.name === name ? { ...i, connected: true } : i)),
      );
      setConnecting(null);
    }, 1500);
  };

  const disconnect = (name: string) => {
    setIntegrations((prev) =>
      prev.map((i) => (i.name === name ? { ...i, connected: false } : i)),
    );
  };

  const visible =
    catFilter === "All"
      ? integrations
      : integrations.filter((i) => i.category === catFilter);
  const connCount = integrations.filter((i) => i.connected).length;

  const kpis = [
    {
      label: "Available",
      value: "9",
      sub: "More coming soon",
      color: "#00d4a8",
    },
    {
      label: "Connected",
      value: String(connCount),
      sub: connCount ? "Active syncs" : "Connect first app",
      color: connCount ? "#22c55e" : "#4a5568",
    },
    {
      label: "Data Sources",
      value: String(connCount),
      sub: "Feeding dashboard",
      color: "#a78bfa",
    },
    {
      label: "Last Sync",
      value: connCount ? "Live" : "—",
      sub: connCount ? "Streaming" : "Not yet synced",
      color: "#4a9eff",
    },
  ];

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 className="cv-page-title">Integrations</h1>
        <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
          Connect your business tools to unlock real-time analytics
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 14,
          marginBottom: 24,
        }}
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            style={{
              ...card,
              padding: "18px 20px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: 3,
                background: `linear-gradient(90deg,${k.color},transparent)`,
              }}
            />
            <div style={label}>{k.label}</div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 700,
                color: "var(--text-primary,#f0f4ff)",
                letterSpacing: "-0.5px",
                lineHeight: 1,
                marginBottom: 6,
              }}
            >
              {k.value}
            </div>
            <div style={muted}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCatFilter(c)}
            style={{
              padding: "6px 14px",
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 500,
              border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.15s",
              background:
                catFilter === c
                  ? "rgba(0,212,168,0.12)"
                  : "var(--cv-card-bg,#111827)",
              color: catFilter === c ? "#00d4a8" : "var(--text-muted,#4a5568)",
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 14,
        }}
      >
        {visible.map((intg) => (
          <div
            key={intg.name}
            style={{
              ...card,
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 14,
              transition: "all 0.2s",
              borderColor: intg.connected
                ? `${intg.color}40`
                : "var(--border-light,rgba(255,255,255,0.07))",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.borderColor = intg.connected
                ? `${intg.color}60`
                : "rgba(0,212,168,0.25)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.borderColor = intg.connected
                ? `${intg.color}40`
                : "var(--border-light,rgba(255,255,255,0.07))")
            }
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: intg.color + "20",
                    border: `1px solid ${intg.color}40`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    color: intg.color,
                  }}
                >
                  {intg.icon}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--text-primary,#f0f4ff)",
                    }}
                  >
                    {intg.name}
                  </div>
                  <div
                    style={{ fontSize: 11, color: "var(--text-muted,#4a5568)" }}
                  >
                    {intg.category}
                  </div>
                </div>
              </div>
              {intg.connected && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 10,
                    fontWeight: 600,
                    color: "#4ade80",
                    padding: "3px 8px",
                    background: "rgba(34,197,94,0.1)",
                    borderRadius: 20,
                    border: "1px solid rgba(34,197,94,0.2)",
                  }}
                >
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background: "#22c55e",
                      display: "inline-block",
                    }}
                  />
                  Live
                </div>
              )}
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-secondary,#8892a4)",
                lineHeight: 1.5,
              }}
            >
              {intg.desc}
            </div>
            {intg.connected ? (
              <div style={{ display: "flex", gap: 8 }}>
                <div
                  style={{
                    flex: 1,
                    padding: "8px 14px",
                    background: "rgba(34,197,94,0.08)",
                    border: "1px solid rgba(34,197,94,0.2)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "#4ade80",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <CheckCircle size={12} /> Connected
                </div>
                <button
                  onClick={() => disconnect(intg.name)}
                  style={{
                    padding: "8px 12px",
                    background: "rgba(255,77,109,0.08)",
                    border: "1px solid rgba(255,77,109,0.2)",
                    borderRadius: 8,
                    color: "#ff4d6d",
                    fontSize: 12,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={() => connect(intg.name)}
                disabled={connecting === intg.name}
                style={{
                  padding: "9px 16px",
                  background:
                    connecting === intg.name
                      ? "rgba(0,212,168,0.08)"
                      : "rgba(0,212,168,0.1)",
                  border: "1px solid rgba(0,212,168,0.25)",
                  borderRadius: 8,
                  color: "#00d4a8",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "all 0.15s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
                onMouseEnter={(e) =>
                  !connecting &&
                  (e.currentTarget.style.background = "rgba(0,212,168,0.2)")
                }
                onMouseLeave={(e) =>
                  !connecting &&
                  (e.currentTarget.style.background = "rgba(0,212,168,0.1)")
                }
              >
                {connecting === intg.name ? (
                  <>
                    <RefreshCw
                      size={12}
                      style={{ animation: "spin 1s linear infinite" }}
                    />{" "}
                    Connecting…
                  </>
                ) : (
                  "Connect →"
                )}
              </button>
            )}
          </div>
        ))}
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// ─── Settings Page ────────────────────────────────────────────────────────────
export function SettingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Profile");
  const [saved, setSaved] = useState(false);
  const [notifications, setNotif] = useState({
    email: true,
    sms: false,
    weekly: true,
    overdue: true,
    vat: true,
  });
  const [profile, setProfile] = useState({
    company: "Demo Business",
    name: "Demo User",
    email: "demo@codevault.test",
    phone: "",
    industry: "Technology",
    currency: "ZAR",
  });
  const [theme, setTheme] = useState<"Dark" | "Light" | "System">(() => {
    if (typeof window === "undefined") return "Dark";
    const storedTheme = localStorage.getItem("theme");
    return storedTheme === "Light" || storedTheme === "System"
      ? storedTheme
      : "Dark";
  });

  useEffect(() => {
    const html = document.documentElement;
    const applyTheme = (value: string) => {
      if (value === "System") {
        const isDark = window.matchMedia(
          "(prefers-color-scheme: dark)",
        ).matches;
        html.dataset.theme = isDark ? "dark" : "light";
      } else {
        html.dataset.theme = value.toLowerCase();
      }
    };

    applyTheme(theme);

    if (theme === "System") {
      localStorage.removeItem("theme");
    } else {
      localStorage.setItem("theme", theme);
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (theme === "System") {
        html.dataset.theme = event.matches ? "dark" : "light";
      }
    };

    mediaQuery.addEventListener
      ? mediaQuery.addEventListener("change", handleChange)
      : mediaQuery.addListener(handleChange);

    return () => {
      mediaQuery.removeEventListener
        ? mediaQuery.removeEventListener("change", handleChange)
        : mediaQuery.removeListener(handleChange);
    };
  }, [theme]);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const tabs = [
    { id: "Profile", Icon: User },
    { id: "Notifications", Icon: Bell },
    { id: "Security", Icon: Shield },
    { id: "Billing", Icon: CreditCard },
    { id: "Appearance", Icon: Settings2 },
  ];

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    background: "var(--bg-hover)",
    border: "1px solid var(--border-light)",
    borderRadius: 9,
    color: "var(--text-primary)",
    fontSize: 13,
    fontFamily: "inherit",
    outline: "none",
    transition: "border-color 0.15s",
  };

  const toggle = (key: keyof typeof notifications) => {
    setNotif((p) => ({ ...p, [key]: !p[key] }));
  };

  const Toggle = ({ on, onToggle }: { on: boolean; onToggle: () => void }) => (
    <div
      onClick={onToggle}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        cursor: "pointer",
        background: on ? "#00d4a8" : "rgba(255,255,255,0.1)",
        position: "relative",
        transition: "background 0.2s",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: "#fff",
          position: "absolute",
          top: 3,
          left: on ? 21 : 3,
          transition: "left 0.2s",
        }}
      />
    </div>
  );

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 className="cv-page-title">Settings</h1>
        <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
          Manage your account, notifications and preferences
        </p>
      </div>

      {saved && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 16px",
            background: "rgba(34,197,94,0.1)",
            border: "1px solid rgba(34,197,94,0.2)",
            borderRadius: 10,
            marginBottom: 20,
            fontSize: 13,
            color: "#4ade80",
          }}
        >
          <CheckCircle size={15} /> Settings saved successfully.
        </div>
      )}

      <div
        style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 20 }}
      >
        {/* Sidebar tabs */}
        <div style={{ ...card, padding: 10, height: "fit-content" }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: 13,
                textAlign: "left",
                transition: "all 0.15s",
                marginBottom: 2,
                background:
                  activeTab === t.id ? "rgba(0,212,168,0.1)" : "transparent",
                color:
                  activeTab === t.id
                    ? "#00d4a8"
                    : "var(--text-secondary,#8892a4)",
                fontWeight: activeTab === t.id ? 600 : 400,
              }}
            >
              <t.Icon size={15} /> {t.id}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ ...card, padding: "24px 28px" }}>
          {/* Profile */}
          {activeTab === "Profile" && (
            <div>
              <div style={{ ...sectionTitle, marginBottom: 20 }}>
                Profile & Company
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 16,
                }}
              >
                {[
                  { label: "Company Name", key: "company", type: "text" },
                  { label: "Your Full Name", key: "name", type: "text" },
                  { label: "Email Address", key: "email", type: "email" },
                  { label: "Phone Number", key: "phone", type: "tel" },
                ].map((f) => (
                  <div key={f.key}>
                    <div style={label}>{f.label}</div>
                    <input
                      type={f.type}
                      value={(profile as any)[f.key]}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, [f.key]: e.target.value }))
                      }
                      style={inputStyle}
                      onFocus={(e) =>
                        (e.target.style.borderColor = "rgba(0,212,168,0.4)")
                      }
                      onBlur={(e) =>
                        (e.target.style.borderColor =
                          "var(--border-light,rgba(255,255,255,0.07))")
                      }
                    />
                  </div>
                ))}
                <div>
                  <div style={label}>Industry</div>
                  <select
                    value={profile.industry}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, industry: e.target.value }))
                    }
                    style={{ ...inputStyle, appearance: "none" }}
                  >
                    {[
                      "Technology",
                      "Finance",
                      "Retail",
                      "Healthcare",
                      "Manufacturing",
                      "Consulting",
                      "Other",
                    ].map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div style={label}>Currency</div>
                  <select
                    value={profile.currency}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, currency: e.target.value }))
                    }
                    style={{ ...inputStyle, appearance: "none" }}
                  >
                    {["ZAR", "USD", "EUR", "GBP"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === "Notifications" && (
            <div>
              <div style={{ ...sectionTitle, marginBottom: 20 }}>
                Notification Preferences
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {[
                  {
                    key: "email",
                    label: "Email notifications",
                    desc: "Receive updates and alerts by email",
                  },
                  {
                    key: "sms",
                    label: "SMS notifications",
                    desc: "Critical alerts via SMS (requires phone number)",
                  },
                  {
                    key: "weekly",
                    label: "Weekly summary report",
                    desc: "Auto-generated P&L summary every Monday",
                  },
                  {
                    key: "overdue",
                    label: "Overdue invoice alerts",
                    desc: "Alert when invoices become overdue",
                  },
                  {
                    key: "vat",
                    label: "VAT return reminders",
                    desc: "Reminder 7 days before SARS VAT due date",
                  },
                ].map((item, i, arr) => (
                  <div
                    key={item.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "16px 0",
                      borderBottom:
                        i < arr.length - 1
                          ? "1px solid var(--border-light,rgba(255,255,255,0.07))"
                          : "none",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: "var(--text-primary,#f0f4ff)",
                          marginBottom: 2,
                        }}
                      >
                        {item.label}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted,#4a5568)",
                        }}
                      >
                        {item.desc}
                      </div>
                    </div>
                    <Toggle
                      on={notifications[item.key as keyof typeof notifications]}
                      onToggle={() =>
                        toggle(item.key as keyof typeof notifications)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Security */}
          {activeTab === "Security" && (
            <div>
              <div style={{ ...sectionTitle, marginBottom: 20 }}>
                Security & Access
              </div>
              <div
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <div
                  style={{
                    padding: 16,
                    background: "rgba(34,197,94,0.08)",
                    border: "1px solid rgba(34,197,94,0.2)",
                    borderRadius: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <CheckCircle size={16} color="#4ade80" />
                  <div style={{ fontSize: 13, color: "#4ade80" }}>
                    Your account is secure · POPIA compliant · Data encrypted at
                    rest
                  </div>
                </div>
                <div>
                  <div style={label}>Current Password</div>
                  <input
                    type="password"
                    placeholder="••••••••"
                    style={inputStyle}
                    onFocus={(e) =>
                      (e.target.style.borderColor = "rgba(0,212,168,0.4)")
                    }
                    onBlur={(e) =>
                      (e.target.style.borderColor =
                        "var(--border-light,rgba(255,255,255,0.07))")
                    }
                  />
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={label}>New Password</div>
                    <input
                      type="password"
                      placeholder="••••••••"
                      style={inputStyle}
                      onFocus={(e) =>
                        (e.target.style.borderColor = "rgba(0,212,168,0.4)")
                      }
                      onBlur={(e) =>
                        (e.target.style.borderColor =
                          "var(--border-light,rgba(255,255,255,0.07))")
                      }
                    />
                  </div>
                  <div>
                    <div style={label}>Confirm Password</div>
                    <input
                      type="password"
                      placeholder="••••••••"
                      style={inputStyle}
                      onFocus={(e) =>
                        (e.target.style.borderColor = "rgba(0,212,168,0.4)")
                      }
                      onBlur={(e) =>
                        (e.target.style.borderColor =
                          "var(--border-light,rgba(255,255,255,0.07))")
                      }
                    />
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "14px 0",
                    borderTop:
                      "1px solid var(--border-light,rgba(255,255,255,0.07))",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: "var(--text-primary,#f0f4ff)",
                        marginBottom: 2,
                      }}
                    >
                      Two-Factor Authentication
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--text-muted,#4a5568)",
                      }}
                    >
                      Add an extra layer of security to your account
                    </div>
                  </div>
                  <button
                    style={{
                      padding: "7px 14px",
                      background: "rgba(0,212,168,0.1)",
                      border: "1px solid rgba(0,212,168,0.25)",
                      borderRadius: 8,
                      color: "#00d4a8",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Enable 2FA
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Billing */}
          {activeTab === "Billing" && (
            <div>
              <div style={{ ...sectionTitle, marginBottom: 20 }}>
                Billing & Subscription
              </div>
              <div
                style={{
                  padding: 20,
                  background:
                    "linear-gradient(135deg,rgba(0,212,168,0.08),rgba(99,102,241,0.08))",
                  border: "1px solid rgba(0,212,168,0.2)",
                  borderRadius: 12,
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 700,
                        color: "var(--text-primary,#f0f4ff)",
                        marginBottom: 4,
                      }}
                    >
                      Codevault Pro
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--text-secondary,#8892a4)",
                      }}
                    >
                      All features · Unlimited reports · Priority support
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        color: "#00d4a8",
                      }}
                    >
                      R 299
                      <span style={{ fontSize: 13, fontWeight: 400 }}>/mo</span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted,#4a5568)",
                      }}
                    >
                      Next billing: 1 Jun 2026
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {[
                  {
                    label: "Payment Method",
                    value: "Visa ending in •••• 4821",
                    icon: "💳",
                  },
                  { label: "Billing Email", value: profile.email, icon: "📧" },
                  { label: "VAT Number", value: "Not set", icon: "🧾" },
                ].map((item, i, arr) => (
                  <div
                    key={item.label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "14px 0",
                      borderBottom:
                        i < arr.length - 1
                          ? "1px solid var(--border-light,rgba(255,255,255,0.07))"
                          : "none",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <span style={{ fontSize: 18 }}>{item.icon}</span>
                      <div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--text-muted,#4a5568)",
                            marginBottom: 2,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                          }}
                        >
                          {item.label}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            color: "var(--text-primary,#f0f4ff)",
                          }}
                        >
                          {item.value}
                        </div>
                      </div>
                    </div>
                    <button
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 12,
                        color: "#00d4a8",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Update <ChevronRight size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Appearance */}
          {activeTab === "Appearance" && (
            <div>
              <div style={{ ...sectionTitle, marginBottom: 20 }}>
                Appearance & Display
              </div>
              <div>
                <div style={label}>Theme</div>
                <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
                  {["Dark", "Light", "System"].map((t) => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      style={{
                        padding: "10px 20px",
                        borderRadius: 9,
                        fontSize: 13,
                        fontWeight: 500,
                        fontFamily: "inherit",
                        cursor: "pointer",
                        transition: "all 0.15s",
                        border: `1px solid ${theme === t ? "rgba(0,212,168,0.4)" : "var(--border-light,rgba(255,255,255,0.07))"}`,
                        background:
                          theme === t
                            ? "rgba(0,212,168,0.1)"
                            : "rgba(255,255,255,0.03)",
                        color:
                          theme === t
                            ? "#00d4a8"
                            : "var(--text-secondary,#8892a4)",
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 14 }}
                >
                  {[
                    { label: "Date Format", value: "DD MMM YYYY" },
                    {
                      label: "Currency Symbol",
                      value: "R (South African Rand)",
                    },
                    { label: "Language", value: "English (South Africa)" },
                  ].map((f) => (
                    <div key={f.label}>
                      <div style={label}>Date Format</div>
                      <input
                        defaultValue={f.value}
                        style={inputStyle}
                        onFocus={(e) =>
                          (e.target.style.borderColor = "rgba(0,212,168,0.4)")
                        }
                        onBlur={(e) =>
                          (e.target.style.borderColor =
                            "var(--border-light,rgba(255,255,255,0.07))")
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Save button */}
          <div
            style={{
              marginTop: 28,
              paddingTop: 20,
              borderTop: "1px solid var(--border-light,rgba(255,255,255,0.07))",
              display: "flex",
              gap: 10,
            }}
          >
            <button
              onClick={handleSave}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 22px",
                background: "#00d4a8",
                border: "none",
                borderRadius: 9,
                color: "#080c14",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "#00f0c0")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "#00d4a8")
              }
            >
              <Save size={14} /> Save Changes
            </button>
            <button
              style={{
                padding: "10px 18px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
                borderRadius: 9,
                color: "var(--text-muted,#4a5568)",
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
