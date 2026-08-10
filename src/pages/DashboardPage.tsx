import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Trash2,
  Filter,
  X,
  Upload,
  Plus,
  TrendingUp,
  BarChart2,
  Database,
  LayoutDashboard,
  Link2,
  LineChart,
  MousePointer2,
  LayoutPanelTop,
  Sparkles,
} from "lucide-react";
import {
  useDataStore,
  DashboardCard,
  ModeledTableDataset,
  ModelRelationship,
} from "../store/dataStore";
import DataModelGraph from "../components/DataModelGraph";

// ── Data aggregation helpers ──────────────────────────────────────────────────

function aggregateData(
  rows: Record<string, any>[],
  opts: {
    metric: string;
    dimension: string;
    aggregationType?: string;
    filters?: Record<string, string[]>;
  },
): { labels: string[]; values: number[] } {
  let filtered = rows;

  // Apply filters
  if (opts.filters) {
    Object.entries(opts.filters).forEach(([col, vals]) => {
      if (vals.length > 0) {
        filtered = filtered.filter((r) => vals.includes(String(r[col] ?? "")));
      }
    });
  }

  const map: Record<string, number[]> = {};
  filtered.forEach((row) => {
    const dim = String(row[opts.dimension] ?? "Unknown");
    const raw = parseFloat(row[opts.metric]);
    if (!isNaN(raw)) {
      if (!map[dim]) map[dim] = [];
      map[dim].push(raw);
    }
  });

  const agg = opts.aggregationType || "sum";
  const labels: string[] = [];
  const values: number[] = [];

  Object.entries(map)
    .map(([label, nums]) => {
      let value = 0;
      if (agg === "sum") value = nums.reduce((a, b) => a + b, 0);
      if (agg === "avg") value = nums.reduce((a, b) => a + b, 0) / nums.length;
      if (agg === "count") value = nums.length;
      if (agg === "min") value = Math.min(...nums);
      if (agg === "max") value = Math.max(...nums);
      return { label, value };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 12)
    .forEach(({ label, value }) => {
      labels.push(label);
      values.push(Math.round(value * 100) / 100);
    });

  return { labels, values };
}

function getUniqueValues(rows: Record<string, any>[], col: string): string[] {
  return [
    ...new Set(rows.map((r) => String(r[col] ?? "")).filter(Boolean)),
  ].slice(0, 8);
}

function getDefaultSourceTable(modeledTables: ModeledTableDataset[]): string {
  if (modeledTables.length === 0) {
    return "";
  }
  return (
    modeledTables.find((table) => table.role === "fact")?.name ||
    modeledTables[0].name
  );
}

function getRowsForTable(
  sourceTable: string,
  modeledTables: ModeledTableDataset[],
  fallbackRows: Record<string, any>[],
): Record<string, any>[] {
  if (!sourceTable) {
    return fallbackRows;
  }
  return (
    modeledTables.find((table) => table.name === sourceTable)?.rows ||
    fallbackRows
  );
}

// ── Bar Chart ─────────────────────────────────────────────────────────────────

function BarChartViz({
  labels,
  values,
  color = "#00d4a8",
}: {
  labels: string[];
  values: number[];
  color?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...values, 1);

  if (labels.length === 0) {
    return (
      <div
        style={{
          height: 160,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-muted)",
          fontSize: 13,
        }}
      >
        No data to display
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      {/* Tooltip */}
      {hovered !== null && (
        <div
          style={{
            position: "absolute",
            top: -36,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#1e2736",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: 12,
            color: "#f0f4ff",
            zIndex: 10,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
          }}
        >
          <strong>{labels[hovered]}</strong>: {values[hovered].toLocaleString()}
        </div>
      )}

      {/* Bars */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 6,
          height: 160,
          paddingBottom: 24,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 0,
            right: 0,
            height: 1,
            background: "rgba(255,255,255,0.06)",
          }}
        />
        {/* Y gridlines */}
        {[25, 50, 75].map((pct) => (
          <div
            key={pct}
            style={{
              position: "absolute",
              bottom: 24 + (136 * pct) / 100,
              left: 0,
              right: 0,
              height: 1,
              background: "rgba(255,255,255,0.03)",
            }}
          />
        ))}
        {labels.map((label, i) => {
          const h = Math.max(Math.round((values[i] / max) * 136), 4);
          return (
            <div
              key={label}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
                height: "100%",
                justifyContent: "flex-end",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: h,
                  background: hovered === i ? color : color + "bb",
                  borderRadius: "4px 4px 0 0",
                  transition: "all 0.2s",
                }}
              />
              <span
                style={{
                  fontSize: 9.5,
                  color: "var(--text-muted)",
                  textAlign: "center",
                  lineHeight: 1.2,
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {label.length > 8 ? label.slice(0, 8) + "…" : label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Line Chart ────────────────────────────────────────────────────────────────

function LineChartViz({
  labels,
  values,
  color = "#4a9eff",
}: {
  labels: string[];
  values: number[];
  color?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (labels.length === 0) {
    return (
      <div
        style={{
          height: 160,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-muted)",
          fontSize: 13,
        }}
      >
        No data to display
      </div>
    );
  }

  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const W = 960;
  const H = 220;
  const SVG_H = H + 36;

  const pts = values.map((v, i) => ({
    x: labels.length === 1 ? W / 2 : (i / (labels.length - 1)) * W,
    y: H - ((v - min) / range) * (H * 0.88) - H * 0.06,
  }));

  const path = `M ${pts.map((p) => `${p.x},${p.y}`).join(" L ")}`;
  const areaPath = `M ${pts.map((p) => `${p.x},${p.y}`).join(" L ")} L ${pts[pts.length - 1].x},${H} L ${pts[0].x},${H} Z`;

  return (
    <div style={{ position: "relative" }}>
      {hovered !== null && (
        <div
          style={{
            position: "absolute",
            top: -36,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#1e2736",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: 12,
            color: "#f0f4ff",
            zIndex: 10,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
          }}
        >
          <strong>{labels[hovered]}</strong>: {values[hovered].toLocaleString()}
        </div>
      )}

      <svg
        width="100%"
        viewBox={`0 0 ${W} ${SVG_H}`}
        preserveAspectRatio="xMidYMid meet"
        style={{
          overflow: "visible",
          display: "block",
          width: "100%",
          height: "auto",
          maxHeight: 220,
          aspectRatio: `${W} / ${SVG_H}`,
        }}
      >
        <defs>
          <linearGradient
            id={`lg-${color.replace("#", "")}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Grid */}
        {[25, 50, 75].map((pct) => (
          <line
            key={pct}
            x1="0"
            y1={H * (1 - pct / 100)}
            x2={W}
            y2={H * (1 - pct / 100)}
            stroke="rgba(255,255,255,0.04)"
            strokeWidth="0.3"
          />
        ))}
        {/* Baseline */}
        <line
          x1="0"
          y1={H}
          x2={W}
          y2={H}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="0.4"
        />
        {/* Area */}
        <path d={areaPath} fill={`url(#lg-${color.replace("#", "")})`} />
        {/* Line */}
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth="0.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Dots */}
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={hovered === i ? "1.8" : "1.2"}
            fill={hovered === i ? color : "rgba(255,255,255,0.9)"}
            stroke={color}
            strokeWidth="0.4"
            style={{ cursor: "pointer", transition: "r 0.15s" }}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          />
        ))}
        {/* X labels */}
        {labels.map((label, i) => (
          <text
            key={i}
            x={pts[i].x}
            y={H + 24}
            textAnchor="middle"
            fontSize="18"
            fill="rgba(255,255,255,0.3)"
          >
            {label.length > 7 ? label.slice(0, 7) + "…" : label}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ── Stats bar ─────────────────────────────────────────────────────────────────

function StatsBar({ values }: { values: number[] }) {
  const total = values.reduce((a, b) => a + b, 0);
  const avg = values.length > 0 ? total / values.length : 0;
  const max = values.length > 0 ? Math.max(...values) : 0;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        gap: 8,
        marginTop: 12,
      }}
    >
      {[
        {
          label: "Total",
          value: total.toLocaleString(undefined, { maximumFractionDigits: 0 }),
        },
        {
          label: "Average",
          value: avg.toLocaleString(undefined, { maximumFractionDigits: 0 }),
        },
        {
          label: "Highest",
          value: max.toLocaleString(undefined, { maximumFractionDigits: 0 }),
        },
      ].map((s) => (
        <div
          key={s.label}
          style={{
            background: "rgba(255,255,255,0.03)",
            borderRadius: 8,
            padding: "8px 10px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: 10,
              color: "var(--text-muted)",
              marginBottom: 3,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            {s.label}
          </div>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            {s.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniPreview({
  labels,
  values,
  color,
  height = 54,
}: {
  labels: string[];
  values: number[];
  color: string;
  height?: number;
}) {
  if (labels.length === 0 || values.length === 0) {
    return (
      <div
        style={{
          height,
          borderRadius: 8,
          border: "1px dashed rgba(255,255,255,0.16)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 10,
          color: "var(--text-muted,#4a5568)",
        }}
      >
        No preview data
      </div>
    );
  }

  const max = Math.max(...values, 1);

  return (
    <div
      style={{
        height,
        borderRadius: 8,
        border: "1px solid rgba(255,255,255,0.08)",
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))",
        display: "flex",
        alignItems: "flex-end",
        gap: 4,
        padding: "6px 8px",
      }}
    >
      {values.slice(0, 8).map((value, index) => (
        <div
          key={`${labels[index]}-${index}`}
          style={{
            flex: 1,
            height: `${Math.max(14, Math.round((value / max) * 100))}%`,
            borderRadius: "3px 3px 1px 1px",
            background: `${color}cc`,
          }}
        />
      ))}
    </div>
  );
}

// ── Chart colours ─────────────────────────────────────────────────────────────

const CHART_COLORS = [
  "#00d4a8",
  "#4a9eff",
  "#a78bfa",
  "#f5a623",
  "#22c55e",
  "#ff4d6d",
  "#f0c060",
  "#06b6d4",
];

function dashboardIconForMetric(metric: string, dimension: string) {
  const m = metric.toLowerCase();
  const d = dimension.toLowerCase();
  if (d.includes("date") || d.includes("month") || d.includes("time")) {
    return <LineChart size={16} color="#4a9eff" />;
  }
  if (m.includes("amount") || m.includes("revenue") || m.includes("profit")) {
    return <TrendingUp size={16} color="#22c55e" />;
  }
  return <BarChart2 size={16} color="#00d4a8" />;
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    rows = [],
    tableHeaders = [],
    customDashboards = [],
    suggestedDashboards = [],
    modeledTables = [],
    modelRelationships = [],
    hasRealData,
    summary,
    clearData,
    removeCustomDashboard,
    addCustomDashboard,
    updateDashboard,
  } = useDataStore();

  const [showFilterMenu, setShowFilterMenu] = useState<string | null>(null);
  const [selectedFilters, setSelectedFilters] = useState<
    Record<string, Record<string, string[]>>
  >({});
  const [chartTypes, setChartTypes] = useState<Record<string, "bar" | "line">>(
    {},
  );
  const [dragSuggestionId, setDragSuggestionId] = useState<string | null>(null);
  const [isCanvasOver, setIsCanvasOver] = useState(false);
  const [builderMessage, setBuilderMessage] = useState<string | null>(null);
  const [modelZoom, setModelZoom] = useState(1.2);
  const [modelShowCardinality, setModelShowCardinality] = useState(true);
  const [modelLinkLimit, setModelLinkLimit] = useState(18);

  const toggleFilter = (dashboardId: string, column: string, value: string) => {
    setSelectedFilters((prev) => {
      const current = prev[dashboardId] || {};
      const colFilters = current[column] || [];
      const newVals = colFilters.includes(value)
        ? colFilters.filter((v) => v !== value)
        : [...colFilters, value];
      return { ...prev, [dashboardId]: { ...current, [column]: newVals } };
    });
  };

  const getChartType = (d: DashboardCard): "bar" | "line" =>
    chartTypes[d.id] || (d as any).chartType || "bar";

  const toggleChartType = (id: string, current: "bar" | "line") =>
    setChartTypes((p) => ({ ...p, [id]: current === "bar" ? "line" : "bar" }));

  // ── No data state ──
  if (!hasRealData) {
    return (
      <div className="cv-content">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "80px 0",
            gap: 16,
            textAlign: "center",
          }}
        >
          <LayoutDashboard size={48} color="rgba(255,255,255,0.25)" />
          <h2
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "var(--text-primary)",
              margin: 0,
            }}
          >
            No Data Imported Yet
          </h2>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: 14,
              maxWidth: 380,
              lineHeight: 1.6,
            }}
          >
            Upload a CSV or Excel file to see data-driven dashboards with real
            charts built from your data.
          </p>
          <button
            className="cv-btn-primary"
            onClick={() => navigate("/upload")}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <Upload size={14} /> Upload Data
          </button>
        </div>
      </div>
    );
  }

  // ── Summary KPIs (when financial data is present) ──
  const s = summary;
  const hasFinancial = s && (s.total_revenue != null || s.net_profit != null);

  const activeDashboards =
    customDashboards.length > 0 ? customDashboards : suggestedDashboards;
  const defaultSourceTable = getDefaultSourceTable(modeledTables);
  const paletteTemplates = suggestedDashboards.slice(0, 8);

  const addSuggestionToCanvas = (suggestionId: string) => {
    const suggestion = suggestedDashboards.find(
      (item) => item.id === suggestionId,
    );
    if (!suggestion) return;

    const cardId = `canvas-${suggestion.id}-${Date.now()}-${Math.floor(
      Math.random() * 10000,
    )}`;

    addCustomDashboard({
      id: cardId,
      title: suggestion.title,
      metric: suggestion.metric,
      dimension: suggestion.dimension,
      sourceTable: defaultSourceTable,
      icon: suggestion.icon,
      chartType: (suggestion as any).chartType || "bar",
      aggregationType: "sum",
    });

    setBuilderMessage(`Added ${suggestion.title} to canvas`);
  };

  const addBlankVisual = () => {
    if (rows.length === 0 || tableHeaders.length === 0) return;

    const numericColumn = tableHeaders.find((header) => {
      const sample = rows.find(
        (row) => row[header] !== null && row[header] !== undefined,
      );
      if (!sample) return false;
      const value = Number(sample[header]);
      return Number.isFinite(value);
    });

    const dimensionColumn =
      tableHeaders.find((header) => header !== numericColumn) ||
      tableHeaders[0];

    if (!numericColumn || !dimensionColumn) return;

    const visualId = `custom-${Date.now()}`;
    addCustomDashboard({
      id: visualId,
      title: `${numericColumn} by ${dimensionColumn}`,
      metric: numericColumn,
      dimension: dimensionColumn,
      sourceTable: defaultSourceTable,
      icon: "",
      chartType: "bar",
      aggregationType: "sum",
    });

    setBuilderMessage("Added custom starter visual to canvas");
  };

  const modelGraphTables = modeledTables.map((table) => ({
    name: table.name,
    role: table.role,
    primaryKey: table.primaryKey,
    included: true,
  }));
  const modelGraphRelationships: ModelRelationship[] = modelRelationships;
  const modelMaxLinks = Math.max(1, modelGraphRelationships.length);
  const effectiveModelLinkLimit = Math.min(modelLinkLimit, modelMaxLinks);

  return (
    <div className="cv-content" style={{ paddingBottom: 48 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <h1 className="cv-page-title">Dashboard</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
            {rows.length.toLocaleString()} rows · {tableHeaders.length} columns
            imported
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            className="cv-btn-ghost"
            onClick={() => {
              const confirmed = window.confirm(
                "Clear current dataset and dashboards, then import a new dataset?",
              );
              if (!confirmed) return;
              clearData();
              navigate("/upload");
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              color: "#EF4444",
            }}
          >
            <Trash2 size={13} /> Remove Current Data
          </button>
          <button
            className="cv-btn-ghost"
            onClick={() => navigate("/upload")}
            style={{ display: "flex", alignItems: "center", gap: 7 }}
          >
            <Upload size={13} /> Upload New
          </button>
        </div>
      </div>

      {modelGraphTables.length > 0 && (
        <div
          className="cv-table-card"
          style={{ marginBottom: 22, padding: 12, overflowX: "auto" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
              Data Model View
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {modelGraphTables.length} tables |{" "}
              {modelGraphRelationships.length} links
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 14,
              marginBottom: 10,
              fontSize: 11,
              color: "var(--text-muted)",
            }}
          >
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Database size={12} color="#00d4a8" /> Fact
            </span>
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Database size={12} color="#4a9eff" /> Dimension
            </span>
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Link2 size={12} color="#f5a623" /> Bridge
            </span>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "140px minmax(180px,1fr) auto",
              gap: 10,
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <label style={{ fontSize: 11, color: "var(--text-secondary)" }}>
              Zoom
              <select
                value={modelZoom}
                onChange={(event) => setModelZoom(Number(event.target.value))}
                style={{
                  width: "100%",
                  marginTop: 4,
                  background: "var(--bg-card)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-light)",
                  borderRadius: 8,
                  padding: "6px 8px",
                }}
              >
                <option value={1}>Default</option>
                <option value={1.2}>Large</option>
                <option value={1.4}>XL</option>
              </select>
            </label>

            <label style={{ fontSize: 11, color: "var(--text-secondary)" }}>
              Link density ({effectiveModelLinkLimit})
              <input
                type="range"
                min={1}
                max={modelMaxLinks}
                value={effectiveModelLinkLimit}
                onChange={(event) =>
                  setModelLinkLimit(Number(event.target.value))
                }
                style={{ width: "100%", marginTop: 6 }}
              />
            </label>

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 11,
                color: "var(--text-secondary)",
                marginTop: 14,
              }}
            >
              <input
                type="checkbox"
                checked={modelShowCardinality}
                onChange={(event) =>
                  setModelShowCardinality(event.target.checked)
                }
              />
              Show 1:N labels
            </label>
          </div>
          <DataModelGraph
            tables={modelGraphTables}
            relationships={modelGraphRelationships}
            compact={true}
            zoom={modelZoom}
            maxRelationships={effectiveModelLinkLimit}
            showCardinality={modelShowCardinality}
          />
        </div>
      )}

      {/* Financial KPI cards */}
      {hasFinancial && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,1fr)",
            gap: 14,
            marginBottom: 24,
          }}
        >
          {[
            {
              label: "Revenue",
              value: `R ${(s!.total_revenue ?? 0).toLocaleString()}`,
              color: "#00d4a8",
            },
            {
              label: "Expenses",
              value: `R ${(s!.total_expenses ?? 0).toLocaleString()}`,
              color: "#f5a623",
            },
            {
              label: "Net Profit",
              value: `R ${(s!.net_profit ?? 0).toLocaleString()}`,
              color: "#22c55e",
            },
            {
              label: "Margin",
              value: `${(s!.profit_margin ?? 0).toFixed(1)}%`,
              color: "#a78bfa",
            },
          ].map((k, i) => (
            <div
              key={k.label}
              style={{
                background: "var(--cv-card-bg,#111827)",
                border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
                borderRadius: 12,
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
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--text-muted,#4a5568)",
                  marginBottom: 8,
                }}
              >
                {k.label}
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color: "var(--text-primary,#f0f4ff)",
                  letterSpacing: "-0.5px",
                }}
              >
                {k.value}
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        className="cv-table-card"
        style={{
          marginBottom: 24,
          padding: 18,
          border: "1px solid rgba(0,212,168,0.24)",
          background:
            "radial-gradient(130% 100% at 0% 0%, rgba(0,212,168,0.12) 0%, rgba(17,24,39,0) 55%), var(--cv-card-bg,#111827)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "var(--text-primary,#f0f4ff)",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 4,
              }}
            >
              <LayoutPanelTop size={14} color="#00d4a8" /> Visual Builder
            </div>
            <div style={{ fontSize: 13, color: "var(--text-muted,#4a5568)" }}>
              Drag cards onto the canvas to build visuals, or click to add
              instantly.
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={addBlankVisual}
              style={{
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 8,
                padding: "7px 11px",
                fontSize: 12,
                background: "rgba(255,255,255,0.03)",
                color: "var(--text-primary,#f0f4ff)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Sparkles size={12} color="#f0c060" /> Custom starter visual
            </button>
            <div style={{ fontSize: 12, color: "var(--text-muted,#4a5568)" }}>
              {customDashboards.length} visuals on canvas
            </div>
          </div>
        </div>

        {builderMessage && (
          <div
            style={{
              marginBottom: 12,
              fontSize: 12,
              color: "#00d4a8",
              background: "rgba(0,212,168,0.09)",
              border: "1px solid rgba(0,212,168,0.28)",
              borderRadius: 8,
              padding: "7px 10px",
            }}
          >
            {builderMessage}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 14,
            alignItems: "stretch",
          }}
        >
          <div
            style={{
              border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
              borderRadius: 10,
              padding: 12,
              minHeight: 220,
              background: "rgba(255,255,255,0.02)",
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 10,
                letterSpacing: "0.01em",
              }}
            >
              Visual Palette
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {paletteTemplates.map((suggestion, paletteIndex) => {
                const sourceTable =
                  (suggestion as DashboardCard).sourceTable ||
                  defaultSourceTable;
                const sourceRows = getRowsForTable(
                  sourceTable,
                  modeledTables,
                  rows,
                );
                const preview = aggregateData(sourceRows, {
                  metric: suggestion.metric,
                  dimension: suggestion.dimension,
                  aggregationType: (suggestion as any).aggregationType || "sum",
                });
                const previewColor =
                  CHART_COLORS[paletteIndex % CHART_COLORS.length];

                return (
                  <button
                    key={suggestion.id}
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", suggestion.id);
                      event.dataTransfer.effectAllowed = "copy";
                      setDragSuggestionId(suggestion.id);
                      setBuilderMessage(null);
                    }}
                    onDragEnd={() => setDragSuggestionId(null)}
                    onClick={() => addSuggestionToCanvas(suggestion.id)}
                    style={{
                      border:
                        dragSuggestionId === suggestion.id
                          ? "1px solid rgba(0,212,168,0.55)"
                          : "1px solid var(--border-light,rgba(255,255,255,0.09))",
                      background:
                        dragSuggestionId === suggestion.id
                          ? "linear-gradient(180deg, rgba(0,212,168,0.18), rgba(17,24,39,0.8))"
                          : "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(17,24,39,0.85))",
                      borderRadius: 10,
                      padding: "12px 12px",
                      cursor: "grab",
                      color: "var(--text-primary,#f0f4ff)",
                      textAlign: "left",
                      fontFamily: "inherit",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 7,
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <MousePointer2 size={12} color="#00d4a8" />
                        <span style={{ fontSize: 13, fontWeight: 700 }}>
                          {suggestion.title}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          color: "rgba(255,255,255,0.54)",
                        }}
                      >
                        Drag
                      </span>
                    </div>

                    <MiniPreview
                      labels={preview.labels}
                      values={preview.values}
                      color={previewColor}
                      height={72}
                    />

                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--text-muted,#4a5568)",
                        marginTop: 8,
                        lineHeight: 1.45,
                      }}
                    >
                      {suggestion.metric} by {suggestion.dimension}
                    </div>
                  </button>
                );
              })}

              {paletteTemplates.length === 0 && (
                <div
                  style={{ fontSize: 12, color: "var(--text-muted,#4a5568)" }}
                >
                  No suggestion templates available for this dataset yet.
                </div>
              )}
            </div>
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "copy";
              setIsCanvasOver(true);
            }}
            onDragLeave={() => setIsCanvasOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              const droppedSuggestionId =
                event.dataTransfer.getData("text/plain") || dragSuggestionId;
              if (droppedSuggestionId) {
                addSuggestionToCanvas(droppedSuggestionId);
              }
              setIsCanvasOver(false);
              setDragSuggestionId(null);
            }}
            style={{
              border: isCanvasOver
                ? "2px dashed rgba(0,212,168,0.6)"
                : "2px dashed var(--border-light,rgba(255,255,255,0.14))",
              background: isCanvasOver
                ? "repeating-linear-gradient(135deg, rgba(0,212,168,0.16), rgba(0,212,168,0.16) 10px, rgba(0,212,168,0.07) 10px, rgba(0,212,168,0.07) 20px)"
                : "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))",
              borderRadius: 12,
              minHeight: 220,
              padding: 14,
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
              Dashboard Canvas
            </div>
            <div
              style={{
                display: "grid",
                gap: 10,
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              }}
            >
              {customDashboards.map((card, canvasIndex) => {
                const sourceTable =
                  (card as DashboardCard).sourceTable || defaultSourceTable;
                const sourceRows = getRowsForTable(
                  sourceTable,
                  modeledTables,
                  rows,
                );
                const preview = aggregateData(sourceRows, {
                  metric: card.metric,
                  dimension: card.dimension,
                  aggregationType: (card as any).aggregationType || "sum",
                });
                const previewColor =
                  CHART_COLORS[canvasIndex % CHART_COLORS.length];

                return (
                  <div
                    key={card.id}
                    style={{
                      border: "1px solid rgba(0,212,168,0.28)",
                      background:
                        "linear-gradient(180deg, rgba(0,212,168,0.15), rgba(15,23,42,0.92))",
                      borderRadius: 10,
                      padding: "10px 11px",
                      color: "var(--text-primary,#f0f4ff)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 7,
                        marginBottom: 7,
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {dashboardIconForMetric(card.metric, card.dimension)}
                        {card.title}
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          padding: "2px 7px",
                          borderRadius: 999,
                          border: "1px solid rgba(255,255,255,0.16)",
                          color: "rgba(255,255,255,0.72)",
                        }}
                      >
                        {(card as any).chartType || "bar"}
                      </span>
                    </div>

                    <MiniPreview
                      labels={preview.labels}
                      values={preview.values}
                      color={previewColor}
                      height={78}
                    />

                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 11,
                        color: "rgba(255,255,255,0.68)",
                      }}
                    >
                      {card.metric} by {card.dimension}
                    </div>
                  </div>
                );
              })}

              {customDashboards.length === 0 && (
                <div
                  style={{ fontSize: 12, color: "var(--text-muted,#4a5568)" }}
                >
                  Drop a suggestion here to create your first visual.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* No dashboards yet */}
      {activeDashboards.length === 0 && (
        <div
          style={{
            background: "var(--cv-card-bg,#111827)",
            border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
            borderRadius: 14,
            padding: "40px 24px",
            textAlign: "center",
          }}
        >
          <LayoutDashboard
            size={40}
            color="rgba(255,255,255,0.25)"
            style={{ marginBottom: 12 }}
          />
          <div
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: "var(--text-primary)",
              marginBottom: 6,
            }}
          >
            No dashboards added yet
          </div>
          <div
            style={{
              fontSize: 13,
              color: "var(--text-muted)",
              marginBottom: 20,
            }}
          >
            Go back to the upload success page and click "Add to Dashboard" on
            the suggested charts.
          </div>
          <button
            className="cv-btn-primary"
            onClick={() => navigate("/upload")}
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <Plus size={14} /> Add Dashboards
          </button>
        </div>
      )}

      {/* Dashboard cards */}
      {activeDashboards.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(480px,1fr))",
            gap: 20,
          }}
        >
          {activeDashboards.map((dashboard, colorIdx) => {
            const sourceTable =
              (dashboard as DashboardCard).sourceTable || defaultSourceTable;
            const sourceRows = getRowsForTable(
              sourceTable,
              modeledTables,
              rows,
            );
            const sourceHeaders =
              modeledTables.find((table) => table.name === sourceTable)
                ?.headers || tableHeaders;

            const filters = selectedFilters[dashboard.id] || {};
            const chartData = aggregateData(sourceRows, {
              metric: dashboard.metric,
              dimension: dashboard.dimension,
              aggregationType: (dashboard as any).aggregationType || "sum",
              filters,
            });
            const chartType = getChartType(dashboard as DashboardCard);
            const color = CHART_COLORS[colorIdx % CHART_COLORS.length];
            const isCustom = customDashboards.some(
              (d) => d.id === dashboard.id,
            );

            return (
              <div
                key={dashboard.id}
                style={{
                  background: "var(--cv-card-bg,#111827)",
                  border:
                    "1px solid var(--border-light,rgba(255,255,255,0.07))",
                  borderRadius: 14,
                  padding: "20px 22px",
                  transition: "border-color 0.2s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.borderColor =
                    "var(--border-light,rgba(255,255,255,0.07))")
                }
              >
                {/* Card header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 3,
                      }}
                    >
                      <span
                        style={{ display: "inline-flex", alignItems: "center" }}
                      >
                        {dashboardIconForMetric(
                          dashboard.metric,
                          dashboard.dimension,
                        )}
                      </span>
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: "var(--text-primary,#f0f4ff)",
                        }}
                      >
                        {dashboard.title}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--text-muted,#4a5568)",
                      }}
                    >
                      {dashboard.metric} by {dashboard.dimension}
                      {sourceTable ? ` · ${sourceTable}` : ""}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: "flex", gap: 6 }}>
                    {/* Toggle chart type */}
                    <button
                      onClick={() => toggleChartType(dashboard.id, chartType)}
                      title={`Switch to ${chartType === "bar" ? "line" : "bar"} chart`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "5px 10px",
                        background: "rgba(255,255,255,0.04)",
                        border:
                          "1px solid var(--border-light,rgba(255,255,255,0.07))",
                        borderRadius: 7,
                        cursor: "pointer",
                        fontSize: 11,
                        color: "var(--text-secondary,#8892a4)",
                        fontFamily: "inherit",
                      }}
                    >
                      {chartType === "bar" ? (
                        <TrendingUp size={12} />
                      ) : (
                        <BarChart2 size={12} />
                      )}
                      {chartType === "bar" ? "Line" : "Bar"}
                    </button>
                    {/* Filter */}
                    <button
                      onClick={() =>
                        setShowFilterMenu(
                          showFilterMenu === dashboard.id ? null : dashboard.id,
                        )
                      }
                      title="Filter data"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        padding: "5px 8px",
                        background: Object.keys(filters).some(
                          (k) => filters[k].length > 0,
                        )
                          ? "rgba(0,212,168,0.1)"
                          : "rgba(255,255,255,0.04)",
                        border:
                          "1px solid var(--border-light,rgba(255,255,255,0.07))",
                        borderRadius: 7,
                        cursor: "pointer",
                        color: "var(--text-secondary,#8892a4)",
                      }}
                    >
                      <Filter size={12} />
                    </button>
                    {/* Remove */}
                    {isCustom && (
                      <button
                        onClick={() => removeCustomDashboard(dashboard.id)}
                        title="Remove dashboard"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          padding: "5px 8px",
                          background: "rgba(255,77,109,0.06)",
                          border: "1px solid rgba(255,77,109,0.15)",
                          borderRadius: 7,
                          cursor: "pointer",
                          color: "#ff4d6d",
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                    {/* Add suggested */}
                    {!isCustom && (
                      <button
                        onClick={() =>
                          addCustomDashboard({
                            id: dashboard.id,
                            title: dashboard.title,
                            metric: dashboard.metric,
                            dimension: dashboard.dimension,
                            sourceTable,
                            icon: (dashboard as any).icon,
                            chartType,
                            aggregationType: "sum",
                          })
                        }
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "5px 10px",
                          background: "rgba(0,212,168,0.1)",
                          border: "1px solid rgba(0,212,168,0.2)",
                          borderRadius: 7,
                          cursor: "pointer",
                          fontSize: 11,
                          color: "#00d4a8",
                          fontFamily: "inherit",
                        }}
                      >
                        <Plus size={11} /> Add
                      </button>
                    )}
                  </div>
                </div>

                {modeledTables.length > 1 && isCustom && (
                  <div style={{ marginBottom: 12 }}>
                    <label
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted,#4a5568)",
                        marginRight: 8,
                      }}
                    >
                      Source table
                    </label>
                    <select
                      value={sourceTable}
                      onChange={(event) =>
                        updateDashboard(dashboard.id, {
                          sourceTable: event.target.value,
                        })
                      }
                      style={{
                        border:
                          "1px solid var(--border-light,rgba(255,255,255,0.07))",
                        background: "rgba(255,255,255,0.04)",
                        borderRadius: 8,
                        color: "var(--text-secondary,#8892a4)",
                        padding: "6px 10px",
                        fontSize: 11,
                      }}
                    >
                      {modeledTables.map((table) => (
                        <option key={table.name} value={table.name}>
                          {table.name} ({table.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Filter panel */}
                {showFilterMenu === dashboard.id && (
                  <div
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border:
                        "1px solid var(--border-light,rgba(255,255,255,0.07))",
                      borderRadius: 10,
                      padding: 14,
                      marginBottom: 16,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 10,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: "var(--text-primary,#f0f4ff)",
                        }}
                      >
                        Filter Data
                      </span>
                      <button
                        onClick={() => setShowFilterMenu(null)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--text-muted,#4a5568)",
                        }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 10,
                      }}
                    >
                      {sourceHeaders
                        .filter(
                          (h) =>
                            h !== dashboard.metric && h !== dashboard.dimension,
                        )
                        .slice(0, 4)
                        .map((col) => {
                          const vals = getUniqueValues(sourceRows, col);
                          if (!vals.length) return null;
                          return (
                            <div key={col}>
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: "var(--text-secondary,#8892a4)",
                                  marginBottom: 5,
                                }}
                              >
                                {col}
                              </div>
                              {vals.map((val) => (
                                <label
                                  key={val}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 11,
                                    color: "var(--text-secondary,#8892a4)",
                                    marginBottom: 3,
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={(filters[col] || []).includes(val)}
                                    onChange={() =>
                                      toggleFilter(dashboard.id, col, val)
                                    }
                                    style={{
                                      cursor: "pointer",
                                      accentColor: "#00d4a8",
                                    }}
                                  />
                                  {val}
                                </label>
                              ))}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* ── THE CHART ── */}
                {chartType === "bar" ? (
                  <BarChartViz
                    labels={chartData.labels}
                    values={chartData.values}
                    color={color}
                  />
                ) : (
                  <LineChartViz
                    labels={chartData.labels}
                    values={chartData.values}
                    color={color}
                  />
                )}

                {/* Chart type badge */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginTop: 10,
                    marginBottom: 4,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      padding: "2px 8px",
                      borderRadius: 20,
                      background: `${color}18`,
                      color,
                      fontWeight: 600,
                    }}
                  >
                    {chartType === "bar" ? "Bar Chart" : "Line Chart"}
                  </span>
                  <span
                    style={{ fontSize: 10, color: "var(--text-muted,#4a5568)" }}
                  >
                    {chartData.labels.length} data points
                  </span>
                  {Object.values(filters).some((v) => v.length > 0) && (
                    <span
                      style={{
                        fontSize: 10,
                        padding: "2px 8px",
                        borderRadius: 20,
                        background: "rgba(0,212,168,0.1)",
                        color: "#00d4a8",
                      }}
                    >
                      Filtered
                    </span>
                  )}
                </div>

                {/* Stats */}
                <StatsBar values={chartData.values} />
              </div>
            );
          })}
        </div>
      )}

      {/* Suggested dashboards (if custom ones exist too) */}
      {customDashboards.length > 0 && suggestedDashboards.length > 0 && (
        <div style={{ marginTop: 36 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary,#f0f4ff)",
              marginBottom: 14,
              letterSpacing: "-0.2px",
            }}
          >
            More Suggested Dashboards
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
              gap: 12,
            }}
          >
            {suggestedDashboards
              .filter((s) => !customDashboards.some((c) => c.id === s.id))
              .map((suggestion, i) => (
                <div
                  key={suggestion.id}
                  style={{
                    background: "var(--cv-card-bg,#111827)",
                    border:
                      "1px solid var(--border-light,rgba(255,255,255,0.07))",
                    borderRadius: 12,
                    padding: 16,
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor =
                      "rgba(0,212,168,0.3)";
                    (e.currentTarget as HTMLElement).style.background =
                      "var(--cv-card-hover,#151e2e)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor =
                      "var(--border-light,rgba(255,255,255,0.07))";
                    (e.currentTarget as HTMLElement).style.background =
                      "var(--cv-card-bg,#111827)";
                  }}
                  onClick={() =>
                    addCustomDashboard({
                      id: suggestion.id,
                      title: suggestion.title,
                      metric: suggestion.metric,
                      dimension: suggestion.dimension,
                      sourceTable: defaultSourceTable,
                      icon: suggestion.icon,
                      chartType: (suggestion as any).chartType || "bar",
                      aggregationType: "sum",
                    })
                  }
                >
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      background: `${CHART_COLORS[i % CHART_COLORS.length]}26`,
                      marginBottom: 8,
                    }}
                  >
                    {dashboardIconForMetric(
                      suggestion.metric,
                      suggestion.dimension,
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--text-primary,#f0f4ff)",
                      marginBottom: 4,
                    }}
                  >
                    {suggestion.title}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--text-muted,#4a5568)",
                      marginBottom: 10,
                    }}
                  >
                    {suggestion.description}
                  </div>
                  <div
                    style={{ fontSize: 11, fontWeight: 600, color: "#00d4a8" }}
                  >
                    + Add to Dashboard
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
