import { useState } from "react";

const clients = [
  { id: 1, name: "MTN Business", industry: "Telecoms", revenue: 118900, invoices: 4, status: "Active", contact: "Sipho Dlamini", email: "sipho@mtn.co.za", since: "Jan 2024", growth: 12.4 },
  { id: 2, name: "Standard Bank", industry: "Financial Services", revenue: 95200, invoices: 3, status: "Overdue", contact: "Priya Naidoo", email: "priya@standardbank.co.za", since: "Mar 2023", growth: -2.1 },
  { id: 3, name: "Nedbank Group", industry: "Financial Services", revenue: 84500, invoices: 2, status: "Active", contact: "Willem van der Berg", email: "willem@nedbank.co.za", since: "Jun 2023", growth: 8.7 },
  { id: 4, name: "Shoprite Holdings", industry: "Retail", revenue: 62300, invoices: 5, status: "Active", contact: "Thandi Mokoena", email: "thandi@shoprite.co.za", since: "Sep 2023", growth: 15.2 },
  { id: 5, name: "Sasol Limited", industry: "Energy", revenue: 54800, invoices: 2, status: "Active", contact: "Gerhard Botha", email: "gerhard@sasol.com", since: "Feb 2024", growth: 3.1 },
  { id: 6, name: "Discovery Health", industry: "Healthcare", revenue: 48200, invoices: 3, status: "Active", contact: "Nomvula Sithole", email: "nomvula@discovery.co.za", since: "Nov 2023", growth: 22.4 },
  { id: 7, name: "Vodacom SA", industry: "Telecoms", revenue: 41500, invoices: 2, status: "Active", contact: "Keagan Peters", email: "keagan@vodacom.co.za", since: "Apr 2024", growth: 5.8 },
  { id: 8, name: "Absa Group", industry: "Financial Services", revenue: 38900, invoices: 1, status: "Inactive", contact: "Fatima Hassan", email: "fatima@absa.co.za", since: "Aug 2023", growth: -8.3 },
];

const industries = ["All", "Financial Services", "Telecoms", "Retail", "Energy", "Healthcare"];

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<typeof clients[0] | null>(null);

  const filtered = clients.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.industry.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || c.industry === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="cv-content">
      {/* Summary */}
      <div className="cv-kpi-grid">
        {[
          { label: "Total Clients", value: "8", change: "+2 this quarter", up: true },
          { label: "Active Clients", value: "6", change: "75% retention", up: true },
          { label: "Total Revenue", value: "R 544,300", change: "+11.2%", up: true },
          { label: "Avg Revenue/Client", value: "R 68,038", change: "+8.4%", up: true },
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

      {/* Client List */}
      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">Client Directory</div>
            <div className="cv-chart-sub">{filtered.length} clients</div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              className="cv-vuyo-input"
              style={{ width: 200 }}
              placeholder="Search clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-light)", borderRadius: "var(--radius-sm)", color: "var(--text-secondary)", padding: "8px 12px", fontSize: 13, outline: "none", cursor: "pointer" }}
            >
              {industries.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
          </div>
        </div>
        <table className="cv-table">
          <thead>
            <tr><th>Client</th><th>Industry</th><th>Revenue</th><th>Invoices</th><th>Growth</th><th>Status</th><th>Since</th></tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} style={{ cursor: "pointer" }} onClick={() => setSelected(selected?.id === c.id ? null : c)}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--teal-dim)", border: "1px solid rgba(0,229,204,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "var(--teal)", flexShrink: 0 }}>
                      {c.name[0]}
                    </div>
                    <div>
                      <div className="cv-td-bold">{c.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.contact}</div>
                    </div>
                  </div>
                </td>
                <td><span className="cv-type-badge cv-type-invoice" style={{ background: "rgba(124,108,248,0.1)", color: "var(--purple)" }}>{c.industry}</span></td>
                <td className="cv-td-green">R {c.revenue.toLocaleString()}</td>
                <td className="cv-td-muted">{c.invoices} invoices</td>
                <td className={c.growth >= 0 ? "cv-td-green" : "cv-td-red"}>{c.growth >= 0 ? "↑" : "↓"} {Math.abs(c.growth)}%</td>
                <td><span className={`cv-status-badge cv-status-${c.status.toLowerCase()}`}>{c.status}</span></td>
                <td className="cv-td-muted">{c.since}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Expanded Client Detail */}
        {selected && (
          <div style={{ margin: "16px 0 4px", padding: 20, background: "var(--bg-elevated)", borderRadius: "var(--radius)", border: "1px solid rgba(0,229,204,0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text-primary)" }}>{selected.name}</div>
                <div style={{ fontSize: 12, color: "var(--teal)", marginTop: 4 }}>{selected.industry} · Client since {selected.since}</div>
              </div>
              <button onClick={() => setSelected(null)} className="cv-vuyo-close">✕</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              {[
                { label: "Contact", value: selected.contact },
                { label: "Email", value: selected.email },
                { label: "Revenue", value: `R ${selected.revenue.toLocaleString()}` },
                { label: "Growth", value: `${selected.growth >= 0 ? "+" : ""}${selected.growth}%` },
              ].map((d) => (
                <div key={d.label}>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>{d.label}</div>
                  <div style={{ fontSize: 13, color: "var(--text-primary)" }}>{d.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
