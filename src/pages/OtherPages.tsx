// ─── Integrations Page ───────────────────────────────────────────────────────
export function IntegrationsPage() {
  const integrations = [
    { name: "Xero", category: "Accounting", description: "Sync invoices, expenses and bank feeds", status: "Connect", color: "#00B4E3", icon: "X" },
    { name: "Sage Business Cloud", category: "Accounting", description: "SA-native accounting & payroll integration", status: "Connect", color: "#00D97E", icon: "S" },
    { name: "QuickBooks", category: "Accounting", description: "Small business accounting and invoicing", status: "Connect", color: "#2CA01C", icon: "Q" },
    { name: "Salesforce", category: "CRM", description: "Sync customer data and pipeline analytics", status: "Connect", color: "#00A1E0", icon: "SF" },
    { name: "HubSpot", category: "CRM", description: "Marketing, sales and service analytics", status: "Connect", color: "#FF7A59", icon: "H" },
    { name: "PaySpace", category: "Payroll", description: "SA payroll and HR analytics", status: "Connect", color: "#7C6CF8", icon: "P" },
    { name: "SimplePay", category: "Payroll", description: "Simple South African payroll processing", status: "Connect", color: "#F5A623", icon: "SP" },
    { name: "Standard Bank API", category: "Banking", description: "Real-time bank feed and transaction sync", status: "Connect", color: "#0066CC", icon: "SB" },
    { name: "Nedbank Connect", category: "Banking", description: "Business banking data integration", status: "Connect", color: "#007A3D", icon: "N" },
  ];

  const categories = ["All", "Accounting", "CRM", "Payroll", "Banking"];
  return (
    <div className="cv-content">
      <div className="cv-kpi-grid">
        {[
          { label: "Available Integrations", value: "9", change: "More coming soon", up: true },
          { label: "Connected", value: "0", change: "Connect your first app", up: false },
          { label: "Data Sources", value: "0", change: "Sync to unlock insights", up: false },
          { label: "Last Sync", value: "—", change: "Not yet synced", up: false },
        ].map((k) => (
          <div key={k.label} className="cv-kpi-card">
            <div className="cv-kpi-label">{k.label}</div>
            <div className="cv-kpi-value">{k.value}</div>
            <div className={`cv-kpi-change ${k.up ? "cv-up" : "cv-down"}`}>{k.change}</div>
          </div>
        ))}
      </div>

      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">Available Integrations</div>
            <div className="cv-chart-sub">Connect your business tools to unlock real-time analytics</div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 4 }}>
          {integrations.map((intg) => (
            <div key={intg.name} style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius)", padding: 20, display: "flex", flexDirection: "column", gap: 12, transition: "border-color 0.2s" }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(0,229,204,0.3)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border-light)")}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: intg.color + "20", border: `1px solid ${intg.color}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: intg.color }}>
                    {intg.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{intg.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{intg.category}</div>
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>{intg.description}</div>
              <button style={{ background: "var(--teal-dim)", border: "1px solid rgba(0,229,204,0.3)", borderRadius: "var(--radius-sm)", color: "var(--teal)", fontSize: 12, fontWeight: 600, padding: "8px 16px", cursor: "pointer", transition: "background 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,229,204,0.2)")}
                onMouseLeave={e => (e.currentTarget.style.background = "var(--teal-dim)")}>
                Connect →
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Reports Page ─────────────────────────────────────────────────────────────
export function ReportsPage() {
  const reports = [
    { name: "Monthly P&L Statement", description: "Profit & loss for March 2026", date: "12 Mar 2026", type: "Financial", size: "245 KB" },
    { name: "Cash Flow Report", description: "8-week cash flow analysis", date: "12 Mar 2026", type: "Financial", size: "189 KB" },
    { name: "Client Revenue Report", description: "Revenue breakdown by client", date: "12 Mar 2026", type: "Sales", size: "312 KB" },
    { name: "VAT Return — Feb 2026", description: "SARS VAT submission report", date: "25 Feb 2026", type: "Tax", size: "156 KB" },
    { name: "BEE Scorecard Q1 2026", description: "B-BBEE compliance scorecard", date: "01 Mar 2026", type: "Compliance", size: "428 KB" },
    { name: "Expense Analysis", description: "Cost breakdown by category", date: "11 Mar 2026", type: "Financial", size: "201 KB" },
  ];

  const typeColors: Record<string, string> = {
    Financial: "var(--teal)", Sales: "var(--purple)", Tax: "var(--amber)", Compliance: "var(--green)"
  };

  return (
    <div className="cv-content">
      <div className="cv-kpi-grid">
        {[
          { label: "Reports Generated", value: "6", change: "This month", up: true },
          { label: "Last Generated", value: "Today", change: "12 Mar 2026", up: true },
          { label: "Scheduled Reports", value: "3", change: "Auto-generate", up: true },
          { label: "Storage Used", value: "1.5 MB", change: "of 10 GB", up: true },
        ].map((k) => (
          <div key={k.label} className="cv-kpi-card">
            <div className="cv-kpi-label">{k.label}</div>
            <div className="cv-kpi-value">{k.value}</div>
            <div className="cv-kpi-change cv-up">{k.change}</div>
          </div>
        ))}
      </div>

      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">Generated Reports</div>
            <div className="cv-chart-sub">Download or share your reports</div>
          </div>
          <button className="cv-btn-primary" style={{ padding: "8px 16px", fontSize: 13 }}>
            + Generate Report
          </button>
        </div>
        <table className="cv-table">
          <thead>
            <tr><th>Report Name</th><th>Type</th><th>Date</th><th>Size</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.name}>
                <td>
                  <div className="cv-td-bold">{r.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{r.description}</div>
                </td>
                <td>
                  <span className="cv-type-badge" style={{ background: typeColors[r.type] + "20", color: typeColors[r.type] }}>{r.type}</span>
                </td>
                <td className="cv-td-muted">{r.date}</td>
                <td className="cv-td-muted">{r.size}</td>
                <td>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="cv-btn-ghost" style={{ fontSize: 12 }}>↓ Download</button>
                    <button className="cv-btn-ghost" style={{ fontSize: 12, color: "var(--text-muted)" }}>Share</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Compliance Page ──────────────────────────────────────────────────────────
export function CompliancePage() {
  const items = [
    { name: "POPIA Data Compliance", status: "Compliant", score: 98, description: "All customer data processed per POPIA regulations", due: "Ongoing", color: "var(--green)" },
    { name: "SARS VAT Return — Mar 2026", status: "Due Soon", score: 75, description: "VAT return due 25 March 2026. Net payable: R 22,620", due: "25 Mar 2026", color: "var(--amber)" },
    { name: "SARS PAYE Submission", status: "Compliant", score: 100, description: "Monthly PAYE submitted and up to date", due: "Monthly", color: "var(--green)" },
    { name: "B-BBEE Scorecard", status: "Compliant", score: 82, description: "Level 3 contributor. Next assessment: Jun 2026", due: "Jun 2026", color: "var(--green)" },
    { name: "Annual Financial Statements", status: "Pending", score: 40, description: "FY2025 statements due for submission", due: "30 Apr 2026", color: "var(--red)" },
    { name: "CIPC Annual Return", status: "Compliant", score: 100, description: "Company registration annual return filed", due: "Jan 2027", color: "var(--green)" },
  ];

  const overallScore = Math.round(items.reduce((a, b) => a + b.score, 0) / items.length);

  return (
    <div className="cv-content">
      <div className="cv-kpi-grid">
        {[
          { label: "Compliance Score", value: `${overallScore}%`, change: "Overall", up: true },
          { label: "Compliant Items", value: `${items.filter(i => i.status === "Compliant").length}/${items.length}`, change: "Up to date", up: true },
          { label: "Action Required", value: `${items.filter(i => i.status !== "Compliant").length}`, change: "Items need attention", up: false },
          { label: "Next Deadline", value: "25 Mar", change: "SARS VAT Return", up: false },
        ].map((k) => (
          <div key={k.label} className="cv-kpi-card">
            <div className="cv-kpi-label">{k.label}</div>
            <div className="cv-kpi-value">{k.value}</div>
            <div className={`cv-kpi-change ${k.up ? "cv-up" : "cv-down"}`}>
              {k.up ? "↑" : "↓"} {k.change}
            </div>
          </div>
        ))}
      </div>

      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">Compliance Status</div>
            <div className="cv-chart-sub">POPIA · SARS · BEE · CIPC</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 4 }}>
          {items.map((item) => (
            <div key={item.name} style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius)", padding: 18, display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: item.color + "20", border: `2px solid ${item.color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: item.color, flexShrink: 0 }}>
                {item.score}%
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{item.name}</span>
                  <span className={`cv-status-badge cv-status-${item.status === "Compliant" ? "paid" : item.status === "Due Soon" ? "pending" : "overdue"}`}>
                    {item.status}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{item.description}</div>
                <div style={{ marginTop: 8, height: 4, background: "var(--border)", borderRadius: 2 }}>
                  <div style={{ width: `${item.score}%`, height: "100%", background: item.color, borderRadius: 2, transition: "width 0.5s ease" }} />
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Due</div>
                <div style={{ fontSize: 13, color: "var(--text-primary)", marginTop: 2 }}>{item.due}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
