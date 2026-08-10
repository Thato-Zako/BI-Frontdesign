import { useState, CSSProperties } from "react";
import { Search, Download, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";

type TxType = "All" | "Invoice" | "Expense" | "Refund";
type TxStatus = "All" | "Paid" | "Pending" | "Overdue";

const ALL_TRANSACTIONS = [
  { id: "INV-104", client: "Acme Corporation", type: "Invoice", amount: 85000, status: "Paid", date: "28 Apr 2026", category: "Retainer", desc: "Monthly retainer fee" },
  { id: "EXP-032", client: "AWS Cloud", type: "Expense", amount: -12400, status: "Paid", date: "25 Apr 2026", category: "Cloud", desc: "Monthly cloud hosting" },
  { id: "PAY-009", client: "Staff Payroll", type: "Expense", amount: -67000, status: "Paid", date: "25 Apr 2026", category: "Payroll", desc: "April 2026 payroll" },
  { id: "INV-103", client: "MTN Business", type: "Invoice", amount: 120000, status: "Paid", date: "18 Apr 2026", category: "Project", desc: "Digital transformation phase 2" },
  { id: "EXP-031", client: "SaaS Tools", type: "Expense", amount: -8200, status: "Paid", date: "15 Apr 2026", category: "Software", desc: "Monthly subscriptions" },
  { id: "INV-102", client: "Sasol Ltd", type: "Invoice", amount: 68000, status: "Pending", date: "10 Apr 2026", category: "Consulting", desc: "Strategy consulting Q2" },
  { id: "INV-101", client: "Standard Bank", type: "Invoice", amount: 89500, status: "Overdue", date: "01 Apr 2026", category: "Retainer", desc: "Monthly retainer fee" },
  { id: "EXP-030", client: "Marketing Agency", type: "Expense", amount: -18000, status: "Paid", date: "28 Mar 2026", category: "Marketing", desc: "Q2 digital marketing campaign" },
  { id: "INV-100", client: "Pick n Pay", type: "Invoice", amount: 42000, status: "Paid", date: "20 Mar 2026", category: "Project", desc: "ERP integration project" },
  { id: "REF-003", client: "Nedbank", type: "Refund", amount: -5000, status: "Paid", date: "15 Mar 2026", category: "Refund", desc: "Service cancellation refund" },
  { id: "EXP-029", client: "Office Rent", type: "Expense", amount: -9400, status: "Paid", date: "01 Mar 2026", category: "Office", desc: "March office rental" },
  { id: "INV-099", client: "Vodacom Business", type: "Invoice", amount: 55000, status: "Paid", date: "28 Feb 2026", category: "Consulting", desc: "Network optimisation project" },
];

const PROJECTIONS = [
  { month: "May 2026", inflow: 180000, outflow: 98000, net: 82000, confidence: "High" },
  { month: "Jun 2026", inflow: 210000, outflow: 105000, net: 105000, confidence: "High" },
  { month: "Jul 2026", inflow: 195000, outflow: 102000, net: 93000, confidence: "Medium" },
  { month: "Aug 2026", inflow: 225000, outflow: 110000, net: 115000, confidence: "Medium" },
];

const STATUS_STYLE: Record<string, CSSProperties> = {
  Paid: { background: "rgba(34,197,94,0.1)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.2)" },
  Pending: { background: "rgba(245,166,35,0.1)", color: "#f5a623", border: "1px solid rgba(245,166,35,0.2)" },
  Overdue: { background: "rgba(255,77,109,0.1)", color: "#ff4d6d", border: "1px solid rgba(255,77,109,0.2)" },
};

const TYPE_STYLE: Record<string, CSSProperties> = {
  Invoice: { background: "rgba(0,212,168,0.1)", color: "#00d4a8" },
  Expense: { background: "rgba(245,166,35,0.1)", color: "#f5a623" },
  Refund: { background: "rgba(167,139,250,0.1)", color: "#a78bfa" },
};

export default function CashFlowPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TxType>("All");
  const [statusFilter, setStatusFilter] = useState<TxStatus>("All");
  const [sortBy, setSortBy] = useState<"date" | "amount">("date");
  const [page, setPage] = useState(1);
  const PER_PAGE = 8;

  const filtered = ALL_TRANSACTIONS
    .filter((t) => typeFilter === "All" || t.type === typeFilter)
    .filter((t) => statusFilter === "All" || t.status === statusFilter)
    .filter((t) => !search || t.client.toLowerCase().includes(search.toLowerCase()) || t.id.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sortBy === "date" ? b.id.localeCompare(a.id) : Math.abs(b.amount) - Math.abs(a.amount));

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const totalIn = ALL_TRANSACTIONS.filter((t) => t.amount > 0 && t.status === "Paid").reduce((s, t) => s + t.amount, 0);
  const totalOut = ALL_TRANSACTIONS.filter((t) => t.amount < 0 && t.status === "Paid").reduce((s, t) => s + t.amount, 0);
  const outstanding = ALL_TRANSACTIONS.filter((t) => t.status === "Overdue" || t.status === "Pending").reduce((s, t) => s + t.amount, 0);
  const netFlow = totalIn + totalOut;

  const card: CSSProperties = {
    background: "var(--cv-card-bg,#111827)",
    border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
    borderRadius: 14,
  };

  const kpis = [
    { label: "Total Inflow", value: `R ${totalIn.toLocaleString()}`, change: "+12.4%", up: true, color: "#00d4a8", Icon: TrendingUp },
    { label: "Total Outflow", value: `R ${Math.abs(totalOut).toLocaleString()}`, change: "+8.1%", up: false, color: "#f5a623", Icon: TrendingDown },
    { label: "Net Cash Flow", value: `R ${netFlow.toLocaleString()}`, change: "+18.3%", up: true, color: "#22c55e", Icon: TrendingUp },
    { label: "Outstanding", value: `R ${outstanding.toLocaleString()}`, change: "Collect now", up: false, color: "#ff4d6d", Icon: AlertTriangle },
  ];

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 className="cv-page-title">Cash Flow</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>All transactions, projections and outstanding balances</p>
        </div>
        <button style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 16px", background: "rgba(0,212,168,0.1)", border: "1px solid rgba(0,212,168,0.2)", borderRadius: 9, color: "#00d4a8", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
          <Download size={13} /> Export CSV
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 20 }}>
        {kpis.map((k) => (
          <div key={k.label} style={{ ...card, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg,${k.color},transparent)` }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: k.color + "18", border: `1px solid ${k.color}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <k.Icon size={15} color={k.color} />
              </div>
              <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 7px", borderRadius: 20, background: k.up ? "rgba(34,197,94,0.12)" : "rgba(255,77,109,0.12)", color: k.up ? "#4ade80" : "#ff4d6d" }}>
                {k.up ? "? " : ""}{k.change}
              </span>
            </div>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted,#4a5568)", marginBottom: 4 }}>{k.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", letterSpacing: "-0.5px" }}>{k.value}</div>
          </div>
        ))}
      </div>

      {ALL_TRANSACTIONS.some((t) => t.status === "Overdue") && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "rgba(255,77,109,0.08)", border: "1px solid rgba(255,77,109,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13 }}>
          <AlertTriangle size={15} color="#ff4d6d" />
          <span style={{ color: "#ff4d6d", fontWeight: 600 }}>1 overdue invoice</span>
          <span style={{ color: "var(--text-secondary,#8892a4)" }}>— INV-101 from Standard Bank for R 89,500. 28 days overdue. Consider sending a formal demand letter.</span>
        </div>
      )}

      <div style={{ ...card, padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary,#f0f4ff)", marginBottom: 14 }}>4-Month Cash Flow Projection</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
          {PROJECTIONS.map((p) => (
            <div key={p.month} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 10, padding: "14px 16px" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted,#4a5568)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>{p.month}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#4ade80" }}>? In</span>
                  <span style={{ color: "var(--text-primary,#f0f4ff)", fontWeight: 600 }}>R {(p.inflow / 1000).toFixed(0)}k</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#ff4d6d" }}>? Out</span>
                  <span style={{ color: "var(--text-primary,#f0f4ff)", fontWeight: 600 }}>R {(p.outflow / 1000).toFixed(0)}k</span>
                </div>
                <div style={{ height: 1, background: "var(--border-light,rgba(255,255,255,0.07))" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: "var(--text-muted,#4a5568)">Net</span>
                  <span style={{ color: "#00d4a8", fontWeight: 700 }}>R {(p.net / 1000).toFixed(0)}k</span>
                </div>
              </div>
              <div style={{ fontSize: 10, padding: "2px 7px", borderRadius: 20, display: "inline-block", background: p.confidence === "High" ? "rgba(34,197,94,0.1)" : "rgba(245,166,35,0.1)", color: p.confidence === "High" ? "#4ade80" : "#f5a623" }}>
                {p.confidence} confidence
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-light,rgba(255,255,255,0.07))", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
            <Search size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted,#4a5568)" }} />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by client or ID…"
              style={{ width: "100%", padding: "8px 10px 8px 30px", background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 8, color: "var(--text-primary,#f0f4ff)", fontSize: 12, fontFamily: "inherit", outline: "none" }} />
          </div>
          {(["All","Invoice","Expense","Refund"] as TxType[]).map((t) => (
            <button key={t} onClick={() => { setTypeFilter(t); setPage(1); }} style={{ padding: "7px 12px", borderRadius: 8, fontSize: 12, fontWeight: 500, border: "1px solid var(--border-light,rgba(255,255,255,0.07))", cursor: "pointer", fontFamily: "inherit", background: typeFilter === t ? "rgba(0,212,168,0.12)" : "transparent", color: typeFilter === t ? "#00d4a8" : "var(--text-muted,#4a5568)" }}>
              {t}
            </button>
          ))}
          {(["All","Paid","Pending","Overdue"] as TxStatus[]).map((s) => (
            <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }} style={{ padding: "7px 12px", borderRadius: 8, fontSize: 12, fontWeight: 500, border: "1px solid var(--border-light,rgba(255,255,255,0.07))", cursor: "pointer", fontFamily: "inherit", background: statusFilter === s ? "rgba(167,139,250,0.12)" : "transparent", color: statusFilter === s ? "#a78bfa" : "var(--text-muted,#4a5568)" }}>
              {s}
            </button>
          ))}
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} style={{ padding: "7px 10px", background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-light,rgba(255,255,255,0.07))", borderRadius: 8, color: "var(--text-secondary,#8892a4)", fontSize: 12, fontFamily: "inherit", cursor: "pointer" }}>
            <option value="date">Sort: Date</option>
            <option value="amount">Sort: Amount</option>
          </select>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-light,rgba(255,255,255,0.07))" }}>
                {["Reference","Client","Category","Type","Amount","Status","Date"].map((h) => (
                  <th key={h} style={{ padding: "12px 20px", textAlign: "left", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted,#4a5568)", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map((t, i) => (
                <tr key={t.id} style={{ borderBottom: i < paginated.length - 1 ? "1px solid var(--border-light,rgba(255,255,255,0.06))" : "none", transition: "background 0.12s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <td style={{ padding: "13px 20px", fontFamily: "monospace", fontSize: 12, color: "#00d4a8" }}>{t.id}</td>
                  <td style={{ padding: "13px 20px" }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary,#f0f4ff)" }}>{t.client}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted,#4a5568)", marginTop: 1 }}>{t.desc}</div>
                  </td>
                  <td style={{ padding: "13px 20px", fontSize: 12, color: "var(--text-secondary,#8892a4)" }}>{t.category}</td>
                  <td style={{ padding: "13px 20px" }}>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, ...TYPE_STYLE[t.type] }}>{t.type}</span>
                  </td>
                  <td style={{ padding: "13px 20px", fontSize: 13, fontWeight: 700, color: t.amount >= 0 ? "#4ade80" : "#ff4d6d", whiteSpace: "nowrap" }}>
                    {t.amount >= 0 ? "+" : "-"}R {Math.abs(t.amount).toLocaleString()}
                  </td>
                  <td style={{ padding: "13px 20px" }}>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, ...STATUS_STYLE[t.status] }}>{t.status}</span>
                  </td>
                  <td style={{ padding: "13px 20px", fontSize: 12, color: "var(--text-secondary,#8892a4)", whiteSpace: "nowrap" }}>{t.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "14px 20px", borderTop: "1px solid var(--border-light,rgba(255,255,255,0.07))", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "var(--text-muted,#4a5568)" }}>
            Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length} transactions
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button key={p} onClick={() => setPage(p)} style={{ width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border-light,rgba(255,255,255,0.07))", cursor: "pointer", fontFamily: "inherit", fontSize: 12, background: page === p ? "rgba(0,212,168,0.12)" : "transparent", color: page === p ? "#00d4a8" : "var(--text-muted,#4a5568)" }}>
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
