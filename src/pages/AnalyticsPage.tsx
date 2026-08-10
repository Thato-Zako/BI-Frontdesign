import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line
} from "recharts";

const monthlyRevenue = [
  { month: "Oct", revenue: 284000, expenses: 198000, profit: 86000, target: 300000 },
  { month: "Nov", revenue: 312000, expenses: 201000, profit: 111000, target: 320000 },
  { month: "Dec", revenue: 398000, expenses: 245000, profit: 153000, target: 360000 },
  { month: "Jan", revenue: 341000, expenses: 219000, profit: 122000, target: 380000 },
  { month: "Feb", revenue: 367000, expenses: 228000, profit: 139000, target: 390000 },
  { month: "Mar", revenue: 421000, expenses: 247000, profit: 174000, target: 400000 },
];

const revenueBySegment = [
  { name: "Enterprise", value: 185000, color: "#00E5CC" },
  { name: "Mid-Market", value: 124000, color: "#7C6CF8" },
  { name: "SMME", value: 72000, color: "#F5A623" },
  { name: "Startup", value: 40000, color: "#FF4757" },
];

const topClients = [
  { name: "MTN Business", revenue: 118900, growth: 12.4 },
  { name: "Standard Bank", revenue: 95200, growth: -2.1 },
  { name: "Nedbank Group", revenue: 84500, growth: 8.7 },
  { name: "Shoprite Holdings", revenue: 62300, growth: 15.2 },
  { name: "Sasol Limited", revenue: 54800, growth: 3.1 },
  { name: "Discovery Health", revenue: 48200, growth: 22.4 },
];

const growthTrend = [
  { month: "Oct", growth: 8.2 }, { month: "Nov", growth: 9.9 },
  { month: "Dec", growth: 27.6 }, { month: "Jan", growth: -14.3 },
  { month: "Feb", growth: 7.6 }, { month: "Mar", growth: 14.7 },
];

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="cv-tooltip">
      <div className="cv-tooltip-label">{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} className="cv-tooltip-row">
          <span style={{ color: p.color }}>{p.name}</span>
          <span>{typeof p.value === 'number' && p.value > 1000 ? `R ${p.value.toLocaleString()}` : `${p.value}%`}</span>
        </div>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  return (
    <div className="cv-content">
      {/* Summary KPIs */}
      <div className="cv-kpi-grid">
        {[
          { label: "Avg Monthly Revenue", value: "R 353,833", change: "+14.7%", up: true },
          { label: "Profit Margin", value: "41.3%", change: "+4.2pts", up: true },
          { label: "Revenue vs Target", value: "105.3%", change: "+5.3%", up: true },
          { label: "YoY Growth", value: "+31.8%", change: "vs last year", up: true },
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

      {/* Revenue vs Target */}
      <div className="cv-chart-card">
        <div className="cv-chart-header">
          <div>
            <div className="cv-chart-title">Revenue vs Target</div>
            <div className="cv-chart-sub">Actual performance against monthly targets</div>
          </div>
          <div className="cv-chart-legend">
            <span><span className="cv-legend-dot" style={{ background: "#00E5CC" }} />Revenue</span>
            <span><span className="cv-legend-dot" style={{ background: "#F5A623" }} />Target</span>
            <span><span className="cv-legend-dot" style={{ background: "#7C6CF8" }} />Profit</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={monthlyRevenue} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="aRev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00E5CC" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#00E5CC" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="aPro" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C6CF8" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#7C6CF8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1A2840" />
            <XAxis dataKey="month" stroke="#4A5568" tick={{ fill: "#64748B", fontSize: 12 }} />
            <YAxis stroke="#4A5568" tick={{ fill: "#64748B", fontSize: 11 }} tickFormatter={(v) => `R${(v/1000).toFixed(0)}k`} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="revenue" stroke="#00E5CC" strokeWidth={2} fill="url(#aRev)" name="Revenue" />
            <Line type="monotone" dataKey="target" stroke="#F5A623" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Target" />
            <Area type="monotone" dataKey="profit" stroke="#7C6CF8" strokeWidth={2} fill="url(#aPro)" name="Profit" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="cv-charts-row">
        {/* Revenue by Segment */}
        <div className="cv-chart-card">
          <div className="cv-chart-header">
            <div>
              <div className="cv-chart-title">Revenue by Segment</div>
              <div className="cv-chart-sub">March 2026 breakdown</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <ResponsiveContainer width="50%" height={200}>
              <PieChart>
                <Pie data={revenueBySegment} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" stroke="none">
                  {revenueBySegment.map((entry, i) => (
                    <Cell key={i} fill={entry.color} opacity={0.9} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => `R ${v.toLocaleString()}`} contentStyle={{ background: "#111B2A", border: "1px solid #1E2F45", borderRadius: 6 }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
              {revenueBySegment.map((s) => (
                <div key={s.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: s.color, display: "inline-block" }} />
                    <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{s.name}</span>
                  </div>
                  <span style={{ fontSize: 13, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>R {s.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly Growth */}
        <div className="cv-chart-card">
          <div className="cv-chart-header">
            <div>
              <div className="cv-chart-title">Monthly Growth Rate</div>
              <div className="cv-chart-sub">Revenue % change month-over-month</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={growthTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1A2840" vertical={false} />
              <XAxis dataKey="month" stroke="#4A5568" tick={{ fill: "#64748B", fontSize: 12 }} />
              <YAxis stroke="#4A5568" tick={{ fill: "#64748B", fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(v: any) => `${v}%`} contentStyle={{ background: "#111B2A", border: "1px solid #1E2F45", borderRadius: 6 }} />
              <Bar dataKey="growth" radius={[4, 4, 0, 0]} name="Growth %"
                fill="#00E5CC"
                label={false}
              >
                {growthTrend.map((entry, i) => (
                  <Cell key={i} fill={entry.growth >= 0 ? "#00E5CC" : "#FF4757"} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Clients */}
      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">Top Clients by Revenue</div>
            <div className="cv-chart-sub">March 2026</div>
          </div>
        </div>
        <table className="cv-table">
          <thead>
            <tr><th>Rank</th><th>Client</th><th>Revenue</th><th>Growth</th><th>Share</th></tr>
          </thead>
          <tbody>
            {topClients.map((c, i) => {
              const share = ((c.revenue / 421000) * 100).toFixed(1);
              return (
                <tr key={c.name}>
                  <td className="cv-td-mono">#{i + 1}</td>
                  <td className="cv-td-bold">{c.name}</td>
                  <td className="cv-td-green">R {c.revenue.toLocaleString()}</td>
                  <td className={c.growth >= 0 ? "cv-td-green" : "cv-td-red"}>
                    {c.growth >= 0 ? "↑" : "↓"} {Math.abs(c.growth)}%
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 4, background: "var(--border)", borderRadius: 2 }}>
                        <div style={{ width: `${share}%`, height: "100%", background: "var(--teal)", borderRadius: 2 }} />
                      </div>
                      <span className="cv-td-muted">{share}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
