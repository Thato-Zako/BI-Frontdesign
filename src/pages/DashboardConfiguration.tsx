import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Save,
  Trash2,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Table,
  BarChart3,
  Hash,
  Map,
  X,
  ArrowUpDown,
  Download,
} from "lucide-react";
import {
  useDataStore,
  DashboardLayout,
  DashboardWidget,
  DataView,
} from "../store/dataStore";
import {
  runQuery,
  buildSql,
  defaultQuerySpec,
  queryTabBadge,
  NUMERIC_OPS,
  STRING_OPS,
  FILTER_OP_LABELS,
  AGG_LABELS,
  type QuerySpec,
  type FilterCondition,
  type Aggregation,
  type SortRule,
  type FilterOp,
  type AggFn,
} from "../utils/queryEngine";
import { useNavigate } from "react-router-dom";

type ActiveTab = "dataviews" | "dashboards";
type QueryMode = "visual" | "sql";
type ColumnKind = "number" | "date" | "string";

const TEAL = "var(--teal)";
const TEAL_DIM = "var(--teal-dim)";
const RED = "var(--red)";
const RED_DIM = "rgba(255,71,87,0.12)";
const RED_BORDER = "rgba(255,71,87,0.3)";
const TEAL_BORDER = "rgba(0,229,204,0.3)";
const TEAL_ACTIVE_BG = "rgba(0,229,204,0.08)";

export default function DashboardConfiguration() {
  const navigate = useNavigate();
  const {
    dashboardLayouts = [],
    saveDashboard,
    deleteDashboard,
    dataViews = [],
    addDataView,
    updateDataView,
    deleteDataView,
    rows = [],
    tableHeaders = [],
  } = useDataStore();

  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("dataviews");

  // ── Dashboard state ────────────────────────────────────────────────
  const [dashboardSelectedId, setDashboardSelectedId] = useState<string | null>(
    null,
  );
  const [dashboardEditing, setDashboardEditing] = useState(false);
  const [dashboardName, setDashboardName] = useState("");
  const [dashboardDescription, setDashboardDescription] = useState("");
  const [dashboardWidgets, setDashboardWidgets] = useState<DashboardWidget[]>(
    [],
  );

  // ── Data-view state ────────────────────────────────────────────────
  const [dataViewSelectedId, setDataViewSelectedId] = useState<string | null>(
    null,
  );
  const [dataViewEditing, setDataViewEditing] = useState(false);
  const [queryMode, setQueryMode] = useState<QueryMode>("visual");
  const [dataViewName, setDataViewName] = useState("");
  const [dataViewDescription, setDataViewDescription] = useState("");
  const [sqlQuery, setSqlQuery] = useState("");
  const [querySpec, setQuerySpec] = useState<QuerySpec>(defaultQuerySpec());
  const [activeQueryTab, setActiveQueryTab] = useState<
    "select" | "where" | "groupby" | "having" | "orderby" | "limit"
  >("select");
  const [showSql, setShowSql] = useState(false);
  const [previewData, setPreviewData] = useState<{
    rows: Record<string, any>[];
    total: number;
    columns: string[];
    sql: string;
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const selectedDashboard = dashboardSelectedId
    ? dashboardLayouts.find((d) => d.id === dashboardSelectedId)
    : null;

  const selectedDataView = dataViewSelectedId
    ? dataViews.find((v) => v.id === dataViewSelectedId)
    : null;

  // ── Live preview — auto-runs when query spec changes ───────────────
  useEffect(() => {
    if (!dataViewEditing || queryMode !== "visual") return;
    if (rows.length === 0) {
      setPreviewData(null);
      return;
    }
    const result = runQuery(rows, querySpec);
    setPreviewData({
      rows: result.rows,
      total: result.totalBeforeLimit,
      columns: result.columns,
      sql: result.sql,
    });
  }, [querySpec, rows, dataViewEditing, queryMode]);

  // ── Query spec helpers ─────────────────────────────────────────────
  const patchSpec = (patch: Partial<QuerySpec>) =>
    setQuerySpec((s) => ({ ...s, ...patch }));
  const uid = () => Math.random().toString(36).slice(2, 9);

  const isLikelyDate = (value: any) => {
    const s = String(value ?? "").trim();
    if (!s) return false;
    const parsed = Date.parse(s);
    if (Number.isNaN(parsed)) return false;
    return /[-/:T]/.test(s);
  };

  const isLikelyNumber = (value: any) => {
    if (typeof value === "number") return Number.isFinite(value);
    const s = String(value ?? "").trim();
    if (!s) return false;
    return /^-?\d+(\.\d+)?$/.test(s);
  };

  const inferColumnKind = (column: string): ColumnKind => {
    const samples = rows
      .map((r) => r[column])
      .filter((v) => v != null && String(v).trim() !== "")
      .slice(0, 40);

    if (samples.length === 0) return "string";

    const numberCount = samples.filter(isLikelyNumber).length;
    const dateCount = samples.filter(isLikelyDate).length;

    if (numberCount >= Math.ceil(samples.length * 0.7)) return "number";
    if (dateCount >= Math.ceil(samples.length * 0.7)) return "date";
    return "string";
  };

  const getWhereOperators = (column: string): FilterOp[] => {
    const kind = inferColumnKind(column);
    if (kind === "number" || kind === "date") return NUMERIC_OPS;
    return STRING_OPS;
  };

  const HAVING_OPS: FilterOp[] = [
    "=",
    "!=",
    "<",
    ">",
    "<=",
    ">=",
    "is_null",
    "is_not_null",
  ];

  const requiresValue = (operator: FilterOp) =>
    operator !== "is_null" && operator !== "is_not_null";

  const addFilter = (field: "filters" | "having") =>
    patchSpec({
      [field]: [
        ...querySpec[field],
        field === "filters"
          ? {
              id: uid(),
              column: tableHeaders[0] || "",
              operator: (tableHeaders[0]
                ? getWhereOperators(tableHeaders[0])[0]
                : "=") as FilterOp,
              value: "",
              group: 1,
            }
          : {
              id: uid(),
              column: querySpec.aggregations[0]?.alias || "",
              operator: "=",
              value: "",
            },
      ],
    });

  const removeFilter = (field: "filters" | "having", id: string) =>
    patchSpec({ [field]: querySpec[field].filter((f) => f.id !== id) });

  const patchFilter = (
    field: "filters" | "having",
    id: string,
    patch: Partial<FilterCondition>,
  ) =>
    patchSpec({
      [field]: querySpec[field].map((f) =>
        f.id === id ? { ...f, ...patch } : f,
      ),
    });

  const addAgg = () =>
    patchSpec({
      aggregations: [
        ...querySpec.aggregations,
        {
          id: uid(),
          fn: "COUNT",
          column: "*",
          alias: `count_${querySpec.aggregations.length + 1}`,
        },
      ],
    });

  const removeAgg = (id: string) =>
    patchSpec({
      aggregations: querySpec.aggregations.filter((a) => a.id !== id),
    });

  const patchAgg = (id: string, patch: Partial<Aggregation>) =>
    patchSpec({
      aggregations: querySpec.aggregations.map((a) =>
        a.id === id ? { ...a, ...patch } : a,
      ),
    });

  const toggleGroupBy = (col: string) =>
    patchSpec({
      groupBy: querySpec.groupBy.includes(col)
        ? querySpec.groupBy.filter((c) => c !== col)
        : [...querySpec.groupBy, col],
    });

  const addSort = () =>
    patchSpec({
      orderBy: [
        ...querySpec.orderBy,
        { id: uid(), column: tableHeaders[0] || "", direction: "asc" },
      ],
    });

  const removeSort = (id: string) =>
    patchSpec({ orderBy: querySpec.orderBy.filter((s) => s.id !== id) });

  const patchSort = (id: string, patch: Partial<SortRule>) =>
    patchSpec({
      orderBy: querySpec.orderBy.map((s) =>
        s.id === id ? { ...s, ...patch } : s,
      ),
    });

  const toggleColumn = (col: string) =>
    patchSpec({
      columns: querySpec.columns.includes(col)
        ? querySpec.columns.filter((c) => c !== col)
        : [...querySpec.columns, col],
    });

  // ── Generated SQL (live) ───────────────────────────────────────────
  const generatedSql = useMemo(() => buildSql(querySpec), [querySpec]);
  const badges = useMemo(() => queryTabBadge(querySpec), [querySpec]);

  // ── Dashboard handlers ─────────────────────────────────────────────
  const startNewDashboard = () => {
    setDashboardEditing(true);
    setDashboardSelectedId(null);
    setDashboardName("");
    setDashboardDescription("");
    setDashboardWidgets([]);
  };

  const openDashboard = (d: DashboardLayout) => {
    setDashboardEditing(true);
    setDashboardSelectedId(d.id);
    setDashboardName(d.name);
    setDashboardDescription(d.description || "");
    setDashboardWidgets(d.widgets);
  };

  const saveDashboardLayout = () => {
    if (!dashboardName.trim()) {
      alert("Dashboard name required");
      return;
    }
    const layout: DashboardLayout = {
      id: dashboardSelectedId || `dashboard-${Date.now()}`,
      name: dashboardName,
      description: dashboardDescription,
      widgets: dashboardWidgets,
      createdAt: selectedDashboard?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveDashboard(layout);
    setDashboardEditing(false);
    setDashboardSelectedId(null);
  };

  const confirmDeleteDashboard = (id: string) => {
    if (confirm("Delete this dashboard?")) {
      deleteDashboard(id);
      if (dashboardSelectedId === id) {
        setDashboardSelectedId(null);
        setDashboardEditing(false);
      }
    }
  };

  const addWidget = (type: "table" | "kpi" | "chart" | "map") => {
    const w: DashboardWidget = {
      id: `widget-${Date.now()}`,
      type,
      title: `New ${type} widget`,
      dataViewId: dataViews[0]?.id || "",
      config: { chartType: "bar", color: "#00e5cc", pageSize: 10 },
      layout: { x: 0, y: dashboardWidgets.length * 4, w: 6, h: 4 },
    };
    setDashboardWidgets([...dashboardWidgets, w]);
  };

  const removeWidget = (id: string) =>
    setDashboardWidgets(dashboardWidgets.filter((w) => w.id !== id));

  const patchWidget = (id: string, patch: Partial<DashboardWidget>) =>
    setDashboardWidgets(
      dashboardWidgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    );

  // ── Data-view handlers ─────────────────────────────────────────────
  const startNewDataView = () => {
    setDataViewEditing(true);
    setDataViewSelectedId(null);
    setDataViewName("");
    setDataViewDescription("");
    setSqlQuery("");
    setQuerySpec(defaultQuerySpec());
    setActiveQueryTab("select");
    setPreviewData(null);
    setValidationErrors([]);
  };

  const openDataView = (v: DataView) => {
    setDataViewEditing(true);
    setDataViewSelectedId(v.id);
    setDataViewName(v.name);
    setDataViewDescription(v.description || "");
    setSqlQuery(v.sqlQuery || "");
    setQuerySpec(v.querySpec || defaultQuerySpec());
    setQueryMode(v.mode === "sql" ? "sql" : "visual");
    setActiveQueryTab("select");
    setPreviewData(null);
    setValidationErrors([]);
  };

  const validateForSave = (): string[] => {
    const errors: string[] = [];

    if (!dataViewName.trim()) {
      errors.push("View name is required.");
    }

    if (queryMode === "sql") {
      if (!sqlQuery.trim()) {
        errors.push("SQL query cannot be empty in Raw SQL mode.");
      }
      return errors;
    }

    const aliasCounts = querySpec.aggregations.reduce(
      (acc, agg) => {
        const alias = agg.alias.trim();
        if (!alias) return acc;
        acc[alias] = (acc[alias] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    Object.entries(aliasCounts).forEach(([alias, count]) => {
      if (count > 1) {
        errors.push(
          `Aggregation alias \"${alias}\" is duplicated. Use unique aliases.`,
        );
      }
    });

    querySpec.filters.forEach((f, index) => {
      if (!f.column) {
        errors.push(`WHERE filter ${index + 1} is missing a column.`);
      }
      if (requiresValue(f.operator) && !String(f.value ?? "").trim()) {
        errors.push(`WHERE filter ${index + 1} requires a value.`);
      }
    });

    if (querySpec.having.length > 0 && querySpec.aggregations.length === 0) {
      errors.push("HAVING conditions require at least one aggregation.");
    }

    if (querySpec.having.length > 0 && querySpec.groupBy.length === 0) {
      errors.push(
        "HAVING is best used with GROUP BY. Add at least one group-by column.",
      );
    }

    const validHavingColumns = new Set(
      querySpec.aggregations.map((a) => a.alias).filter(Boolean),
    );
    querySpec.having.forEach((f, index) => {
      if (!validHavingColumns.has(f.column)) {
        errors.push(
          `HAVING condition ${index + 1} must target an aggregation alias.`,
        );
      }
      if (requiresValue(f.operator) && !String(f.value ?? "").trim()) {
        errors.push(`HAVING condition ${index + 1} requires a value.`);
      }
    });

    return errors;
  };

  const saveDataView = () => {
    const errors = validateForSave();
    setValidationErrors(errors);
    if (errors.length > 0) return;

    const view: DataView = {
      id: dataViewSelectedId || `view-${Date.now()}`,
      name: dataViewName,
      description: dataViewDescription,
      mode: queryMode === "sql" ? "sql" : "query",
      sqlQuery: queryMode === "sql" ? sqlQuery : undefined,
      querySpec: queryMode === "visual" ? querySpec : undefined,
      createdAt: selectedDataView?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    selectedDataView ? updateDataView(view.id, view) : addDataView(view);
    setDataViewSelectedId(view.id);
    setValidationErrors([]);
  };

  const confirmDeleteDataView = (id: string) => {
    if (confirm("Delete this data view?")) {
      deleteDataView(id);
      if (dataViewSelectedId === id) {
        setDataViewSelectedId(null);
        setDataViewEditing(false);
      }
    }
  };

  const exportPreviewCsv = () => {
    if (!previewData?.rows.length) return;
    const headers = previewData.columns;
    const csvLines = [
      headers.join(","),
      ...previewData.rows.map((r) =>
        headers.map((h) => JSON.stringify(r[h] ?? "")).join(","),
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dataViewName || "export"}.csv`;
    a.click();
  };

  // ── Shared helpers ─────────────────────────────────────────────────
  const tabBtn = (tab: ActiveTab, label: string) =>
    ({
      flex: 1,
      padding: "8px 10px",
      borderRadius: 6,
      border:
        activeTab === tab
          ? `1px solid ${TEAL_BORDER}`
          : "1px solid var(--border-light)",
      background: activeTab === tab ? TEAL_ACTIVE_BG : "transparent",
      color: activeTab === tab ? TEAL : "var(--text-secondary)",
      fontSize: 12,
      fontWeight: activeTab === tab ? 700 : 500,
      cursor: "pointer",
    }) as React.CSSProperties;

  const modeBtn = (mode: QueryMode, current: QueryMode) =>
    ({
      flex: 1,
      padding: "10px 14px",
      borderRadius: 8,
      border:
        current === mode
          ? `1px solid ${TEAL_BORDER}`
          : "1px solid var(--border-light)",
      background: current === mode ? TEAL_ACTIVE_BG : "var(--bg-hover)",
      color: current === mode ? TEAL : "var(--text-secondary)",
      cursor: "pointer",
      fontWeight: 600,
      fontSize: 13,
    }) as React.CSSProperties;

  const card: React.CSSProperties = {
    background: "var(--bg-card)",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    border: "1px solid var(--border-light)",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid var(--border-light)",
    background: "var(--bg-hover)",
    color: "var(--text-primary)",
    fontSize: 13,
    boxSizing: "border-box",
  };

  const primaryBtn: React.CSSProperties = {
    padding: "10px 18px",
    borderRadius: 8,
    background: TEAL,
    border: "none",
    color: "#080d14",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 12,
    display: "flex",
    alignItems: "center",
    gap: 6,
  };

  const dangerBtn: React.CSSProperties = {
    padding: "10px 16px",
    borderRadius: 8,
    background: RED_DIM,
    border: `1px solid ${RED_BORDER}`,
    color: RED,
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 12,
    display: "flex",
    alignItems: "center",
    gap: 6,
  };

  const showEditor =
    activeTab === "dataviews"
      ? dataViewEditing || !!dataViewSelectedId
      : dashboardEditing || !!dashboardSelectedId;

  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        background: "var(--bg-base)",
        overflow: "hidden",
      }}
    >
      {/* ── Left panel ──────────────────────────────────────────────── */}
      <div
        style={{
          width: panelOpen ? 300 : 52,
          minWidth: panelOpen ? 300 : 52,
          background: "var(--bg-card)",
          borderRight: "1px solid var(--border-light)",
          transition: "width 0.25s ease, min-width 0.25s ease",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Panel header */}
        <div
          style={{
            padding: "14px 12px",
            display: "flex",
            justifyContent: panelOpen ? "space-between" : "center",
            alignItems: "center",
            borderBottom: "1px solid var(--border-light)",
            flexShrink: 0,
          }}
        >
          {panelOpen && (
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "var(--text-primary)",
                whiteSpace: "nowrap",
              }}
            >
              Configuration
            </span>
          )}
          <button
            onClick={() => setPanelOpen(!panelOpen)}
            title={panelOpen ? "Collapse panel" : "Expand panel"}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 4,
              borderRadius: 6,
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
            }}
          >
            {panelOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {/* Tabs — only visible when open */}
        {panelOpen && (
          <>
            <div style={{ display: "flex", gap: 6, padding: "10px 10px 0" }}>
              <button
                style={tabBtn("dataviews", "Data Views")}
                onClick={() => setActiveTab("dataviews")}
              >
                Data Views
              </button>
              <button
                style={tabBtn("dashboards", "Dashboards")}
                onClick={() => setActiveTab("dashboards")}
              >
                Dashboards
              </button>
            </div>

            {/* List */}
            <div style={{ flex: 1, overflowY: "auto", padding: "10px" }}>
              {activeTab === "dataviews" && (
                <>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-muted)",
                      marginBottom: 10,
                      letterSpacing: "0.06em",
                    }}
                  >
                    Data Views ({dataViews.length})
                  </div>
                  {dataViews.length === 0 && (
                    <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      No data views yet
                    </p>
                  )}
                  {dataViews.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => openDataView(v)}
                      style={{
                        padding: "9px 10px",
                        marginBottom: 6,
                        borderRadius: 8,
                        cursor: "pointer",
                        background:
                          dataViewSelectedId === v.id
                            ? TEAL_ACTIVE_BG
                            : "transparent",
                        border:
                          dataViewSelectedId === v.id
                            ? `1px solid ${TEAL_BORDER}`
                            : "1px solid transparent",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {v.name}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: "var(--text-muted)",
                          marginTop: 2,
                          textTransform: "uppercase",
                        }}
                      >
                        {v.mode}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {activeTab === "dashboards" && (
                <>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-muted)",
                      marginBottom: 10,
                      letterSpacing: "0.06em",
                    }}
                  >
                    Dashboards ({dashboardLayouts.length})
                  </div>
                  {dashboardLayouts.length === 0 && (
                    <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      No dashboards yet
                    </p>
                  )}
                  {dashboardLayouts.map((d) => (
                    <div
                      key={d.id}
                      onClick={() => openDashboard(d)}
                      style={{
                        padding: "9px 10px",
                        marginBottom: 6,
                        borderRadius: 8,
                        cursor: "pointer",
                        background:
                          dashboardSelectedId === d.id
                            ? TEAL_ACTIVE_BG
                            : "transparent",
                        border:
                          dashboardSelectedId === d.id
                            ? `1px solid ${TEAL_BORDER}`
                            : "1px solid transparent",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {d.name}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: "var(--text-muted)",
                          marginTop: 2,
                        }}
                      >
                        {d.widgets.length} widget
                        {d.widgets.length !== 1 ? "s" : ""}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* New button */}
            <div
              style={{
                padding: "10px",
                borderTop: "1px solid var(--border-light)",
                flexShrink: 0,
              }}
            >
              <button
                onClick={
                  activeTab === "dataviews"
                    ? startNewDataView
                    : startNewDashboard
                }
                style={{
                  ...primaryBtn,
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                <Plus size={14} /> New{" "}
                {activeTab === "dataviews" ? "Data View" : "Dashboard"}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── Main content ─────────────────────────────────────────────── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Page header */}
        <div
          style={{
            padding: "22px 28px 18px",
            borderBottom: "1px solid var(--border-light)",
            flexShrink: 0,
          }}
        >
          <h1
            style={{
              margin: "0 0 4px",
              fontSize: 22,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            {activeTab === "dataviews" ? "Data Views" : "Dashboard Builder"}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
            {activeTab === "dataviews"
              ? "Create reusable data queries using visual builder or SQL"
              : "Compose dashboards from data views with tables, KPIs, charts, and maps"}
          </p>
        </div>

        {/* Editor */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          {!showEditor ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                color: "var(--text-muted)",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-light)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                {activeTab === "dataviews" ? (
                  <Table size={24} color="var(--text-muted)" />
                ) : (
                  <BarChart3 size={24} color="var(--text-muted)" />
                )}
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>
                {activeTab === "dataviews"
                  ? "Select or create a data view"
                  : "Select or create a dashboard"}
              </div>
              <div style={{ fontSize: 13 }}>
                Use the panel on the left to get started
              </div>
            </div>
          ) : activeTab === "dataviews" ? (
            /* ── DATA VIEW QUERY BUILDER ── */
            <div style={{ maxWidth: 920, margin: "0 auto" }}>
              {/* Name / Description */}
              <div style={card}>
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <label
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        display: "block",
                        marginBottom: 5,
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                      }}
                    >
                      View Name
                    </label>
                    <input
                      value={dataViewName}
                      onChange={(e) => setDataViewName(e.target.value)}
                      placeholder="e.g., Monthly Revenue by Client"
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        display: "block",
                        marginBottom: 5,
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                      }}
                    >
                      Description
                    </label>
                    <input
                      value={dataViewDescription}
                      onChange={(e) => setDataViewDescription(e.target.value)}
                      placeholder="Optional"
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>

              {/* Mode toggle */}
              <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                <button
                  style={modeBtn("visual", queryMode)}
                  onClick={() => setQueryMode("visual")}
                >
                  ⚡ Query Builder
                </button>
                <button
                  style={modeBtn("sql", queryMode)}
                  onClick={() => setQueryMode("sql")}
                >
                  {"<>"} Raw SQL
                </button>
              </div>

              {queryMode === "sql" ? (
                <div style={card}>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 10,
                    }}
                  >
                    SQL Query (runs against uploaded data)
                  </label>
                  <textarea
                    value={sqlQuery}
                    onChange={(e) => setSqlQuery(e.target.value)}
                    placeholder={
                      "SELECT *\nFROM data\nWHERE Amount > 0\nGROUP BY Type\nORDER BY Amount DESC\nLIMIT 100"
                    }
                    style={{
                      ...inputStyle,
                      height: 220,
                      fontFamily: "var(--font-mono)",
                      resize: "vertical",
                      lineHeight: 1.6,
                    }}
                  />
                  <p
                    style={{
                      fontSize: 11,
                      color: "var(--text-muted)",
                      marginTop: 8,
                    }}
                  >
                    Reference the uploaded dataset as{" "}
                    <code
                      style={{
                        background: "var(--bg-hover)",
                        padding: "1px 5px",
                        borderRadius: 3,
                      }}
                    >
                      data
                    </code>
                    . SQL executes client-side using the query engine.
                  </p>
                </div>
              ) : (
                <>
                  {/* Query tab bar */}
                  {(() => {
                    const qtabs: {
                      key: typeof activeQueryTab;
                      label: string;
                    }[] = [
                      { key: "select", label: "SELECT" },
                      { key: "where", label: "WHERE" },
                      { key: "groupby", label: "GROUP BY" },
                      { key: "having", label: "HAVING" },
                      { key: "orderby", label: "ORDER BY" },
                      { key: "limit", label: "LIMIT" },
                    ];
                    return (
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          marginBottom: 16,
                          background: "var(--bg-card)",
                          border: "1px solid var(--border-light)",
                          borderRadius: 10,
                          padding: 4,
                        }}
                      >
                        {qtabs.map(({ key, label }) => {
                          const badge = badges[key as keyof typeof badges] || 0;
                          const active = activeQueryTab === key;
                          return (
                            <button
                              key={key}
                              onClick={() => setActiveQueryTab(key)}
                              style={{
                                flex: 1,
                                padding: "8px 6px",
                                borderRadius: 7,
                                border: "none",
                                background: active ? TEAL : "transparent",
                                color: active
                                  ? "#080d14"
                                  : badge > 0
                                    ? TEAL
                                    : "var(--text-secondary)",
                                fontSize: 11,
                                fontWeight: active ? 700 : 500,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 5,
                              }}
                            >
                              {label}
                              {badge > 0 && (
                                <span
                                  style={{
                                    background: active
                                      ? "rgba(0,0,0,0.2)"
                                      : TEAL,
                                    color: active ? "#fff" : "#080d14",
                                    borderRadius: "50%",
                                    width: 16,
                                    height: 16,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  {badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* ── SELECT tab ── */}
                  {activeQueryTab === "select" && (
                    <div style={card}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 14,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>
                            Column Selection
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: "var(--text-muted)",
                              marginTop: 2,
                            }}
                          >
                            {querySpec.columns.length === 0
                              ? "All columns selected (SELECT *)"
                              : `${querySpec.columns.length} column${querySpec.columns.length !== 1 ? "s" : ""} selected`}
                          </div>
                        </div>
                        <button
                          onClick={() => patchSpec({ columns: [] })}
                          style={{
                            fontSize: 11,
                            color: TEAL,
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                          }}
                        >
                          Select All (*)
                        </button>
                      </div>
                      {tableHeaders.length === 0 ? (
                        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                          Upload data first to see available columns.
                        </p>
                      ) : (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fill, minmax(160px, 1fr))",
                            gap: 8,
                          }}
                        >
                          {tableHeaders.map((col) => {
                            const checked =
                              querySpec.columns.length === 0 ||
                              querySpec.columns.includes(col);
                            const explicit = querySpec.columns.includes(col);
                            return (
                              <label
                                key={col}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  padding: "9px 11px",
                                  background: explicit
                                    ? "rgba(0,229,204,0.08)"
                                    : "var(--bg-hover)",
                                  border: `1px solid ${explicit ? TEAL_BORDER : "var(--border-light)"}`,
                                  borderRadius: 8,
                                  cursor: "pointer",
                                  fontSize: 12,
                                  userSelect: "none",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    if (querySpec.columns.length === 0) {
                                      // Currently "all" — selecting means explicitly deselecting others
                                      patchSpec({
                                        columns: tableHeaders.filter(
                                          (c) => c !== col,
                                        ),
                                      });
                                    } else {
                                      toggleColumn(col);
                                    }
                                  }}
                                  style={{
                                    cursor: "pointer",
                                    accentColor: "var(--teal)",
                                  }}
                                />
                                <span
                                  style={{
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {col}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── WHERE tab ── */}
                  {activeQueryTab === "where" && (
                    <div style={card}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 14,
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          Filter Conditions
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{ fontSize: 11, color: "var(--text-muted)" }}
                          >
                            Logic:
                          </span>
                          {(["AND", "OR"] as const).map((l) => (
                            <button
                              key={l}
                              onClick={() => patchSpec({ filterLogic: l })}
                              style={{
                                padding: "4px 10px",
                                borderRadius: 6,
                                border: `1px solid ${querySpec.filterLogic === l ? TEAL_BORDER : "var(--border-light)"}`,
                                background:
                                  querySpec.filterLogic === l
                                    ? TEAL_ACTIVE_BG
                                    : "transparent",
                                color:
                                  querySpec.filterLogic === l
                                    ? TEAL
                                    : "var(--text-secondary)",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          marginBottom: 10,
                        }}
                      >
                        Filters in the same group use AND. Groups are combined
                        using {querySpec.filterLogic}.
                      </div>
                      {querySpec.filters.length === 0 && (
                        <p
                          style={{
                            fontSize: 12,
                            color: "var(--text-muted)",
                            marginBottom: 12,
                          }}
                        >
                          No filters — all rows included.
                        </p>
                      )}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        {querySpec.filters.map((f, i) => (
                          <div
                            key={f.id}
                            style={{
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                            }}
                          >
                            {i > 0 && (
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: "var(--text-muted)",
                                  width: 28,
                                  textAlign: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {querySpec.filterLogic}
                              </span>
                            )}
                            {i === 0 && (
                              <span style={{ width: 28, flexShrink: 0 }} />
                            )}
                            <select
                              value={f.column}
                              onChange={(e) => {
                                const nextColumn = e.target.value;
                                const ops = getWhereOperators(nextColumn);
                                patchFilter("filters", f.id, {
                                  column: nextColumn,
                                  operator: ops.includes(f.operator)
                                    ? f.operator
                                    : ops[0],
                                });
                              }}
                              style={{
                                ...inputStyle,
                                flex: "0 0 auto",
                                width: 140,
                              }}
                            >
                              {tableHeaders.map((h) => (
                                <option key={h} value={h}>
                                  {h}
                                </option>
                              ))}
                            </select>
                            <select
                              value={
                                getWhereOperators(f.column).includes(f.operator)
                                  ? f.operator
                                  : getWhereOperators(f.column)[0]
                              }
                              onChange={(e) =>
                                patchFilter("filters", f.id, {
                                  operator: e.target.value as FilterOp,
                                })
                              }
                              style={{
                                ...inputStyle,
                                flex: "0 0 auto",
                                width: 170,
                              }}
                            >
                              {getWhereOperators(f.column).map((op) => (
                                <option key={op} value={op}>
                                  {FILTER_OP_LABELS[op]}
                                </option>
                              ))}
                            </select>
                            {f.operator !== "is_null" &&
                              f.operator !== "is_not_null" && (
                                <input
                                  value={f.value}
                                  onChange={(e) =>
                                    patchFilter("filters", f.id, {
                                      value: e.target.value,
                                    })
                                  }
                                  placeholder={
                                    f.operator === "in" ||
                                    f.operator === "not_in"
                                      ? "val1, val2, val3"
                                      : "value"
                                  }
                                  style={{ ...inputStyle, flex: 1 }}
                                />
                              )}
                            <select
                              value={String(f.group ?? 1)}
                              onChange={(e) =>
                                patchFilter("filters", f.id, {
                                  group: Math.max(
                                    1,
                                    Math.min(9, Number(e.target.value) || 1),
                                  ),
                                })
                              }
                              style={{
                                ...inputStyle,
                                flex: "0 0 auto",
                                width: 90,
                              }}
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((group) => (
                                <option key={group} value={group}>
                                  Group {group}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => removeFilter("filters", f.id)}
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                color: "var(--text-muted)",
                                flexShrink: 0,
                                padding: 4,
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => addFilter("filters")}
                        style={{
                          marginTop: 12,
                          ...primaryBtn,
                          padding: "7px 14px",
                          fontSize: 12,
                        }}
                      >
                        <Plus size={13} /> Add Filter
                      </button>
                    </div>
                  )}

                  {/* ── GROUP BY tab ── */}
                  {activeQueryTab === "groupby" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                      }}
                    >
                      <div style={card}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            marginBottom: 12,
                          }}
                        >
                          Group By Columns
                        </div>
                        {tableHeaders.length === 0 ? (
                          <p
                            style={{ fontSize: 12, color: "var(--text-muted)" }}
                          >
                            Upload data first.
                          </p>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 8,
                            }}
                          >
                            {tableHeaders.map((col) => {
                              const active = querySpec.groupBy.includes(col);
                              return (
                                <button
                                  key={col}
                                  onClick={() => toggleGroupBy(col)}
                                  style={{
                                    padding: "7px 12px",
                                    borderRadius: 8,
                                    border: `1px solid ${active ? TEAL_BORDER : "var(--border-light)"}`,
                                    background: active
                                      ? TEAL_ACTIVE_BG
                                      : "var(--bg-hover)",
                                    color: active
                                      ? TEAL
                                      : "var(--text-secondary)",
                                    fontSize: 12,
                                    fontWeight: active ? 700 : 400,
                                    cursor: "pointer",
                                  }}
                                >
                                  {col}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <div style={card}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            marginBottom: 12,
                          }}
                        >
                          Aggregations
                        </div>
                        {querySpec.aggregations.length === 0 && (
                          <p
                            style={{
                              fontSize: 12,
                              color: "var(--text-muted)",
                              marginBottom: 10,
                            }}
                          >
                            Add aggregations to compute totals, counts, and
                            averages.
                          </p>
                        )}
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          {querySpec.aggregations.map((agg) => (
                            <div
                              key={agg.id}
                              style={{
                                display: "flex",
                                gap: 8,
                                alignItems: "center",
                              }}
                            >
                              <select
                                value={agg.fn}
                                onChange={(e) =>
                                  patchAgg(agg.id, {
                                    fn: e.target.value as AggFn,
                                  })
                                }
                                style={{
                                  ...inputStyle,
                                  flex: "0 0 auto",
                                  width: 180,
                                }}
                              >
                                {(Object.keys(AGG_LABELS) as AggFn[]).map(
                                  (fn) => (
                                    <option key={fn} value={fn}>
                                      {AGG_LABELS[fn]}
                                    </option>
                                  ),
                                )}
                              </select>
                              <select
                                value={agg.column}
                                onChange={(e) =>
                                  patchAgg(agg.id, { column: e.target.value })
                                }
                                style={{
                                  ...inputStyle,
                                  flex: "0 0 auto",
                                  width: 140,
                                }}
                              >
                                <option value="*">* (all rows)</option>
                                {tableHeaders.map((h) => (
                                  <option key={h} value={h}>
                                    {h}
                                  </option>
                                ))}
                              </select>
                              <span
                                style={{
                                  fontSize: 12,
                                  color: "var(--text-muted)",
                                  flexShrink: 0,
                                }}
                              >
                                AS
                              </span>
                              <input
                                value={agg.alias}
                                onChange={(e) =>
                                  patchAgg(agg.id, { alias: e.target.value })
                                }
                                placeholder="alias"
                                style={{ ...inputStyle, flex: 1 }}
                              />
                              <button
                                onClick={() => removeAgg(agg.id)}
                                style={{
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                  color: "var(--text-muted)",
                                  flexShrink: 0,
                                  padding: 4,
                                }}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={addAgg}
                          style={{
                            marginTop: 12,
                            ...primaryBtn,
                            padding: "7px 14px",
                            fontSize: 12,
                          }}
                        >
                          <Plus size={13} /> Add Aggregation
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ── HAVING tab ── */}
                  {activeQueryTab === "having" && (
                    <div style={card}>
                      {querySpec.aggregations.length === 0 ? (
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--text-muted)",
                            marginBottom: 10,
                          }}
                        >
                          Add at least one aggregation in GROUP BY before using
                          HAVING.
                        </div>
                      ) : null}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 14,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>
                            HAVING Conditions
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: "var(--text-muted)",
                              marginTop: 2,
                            }}
                          >
                            Filter on aggregated results. Requires GROUP BY.
                          </div>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{ fontSize: 11, color: "var(--text-muted)" }}
                          >
                            Logic:
                          </span>
                          {(["AND", "OR"] as const).map((l) => (
                            <button
                              key={l}
                              onClick={() => patchSpec({ havingLogic: l })}
                              style={{
                                padding: "4px 10px",
                                borderRadius: 6,
                                border: `1px solid ${querySpec.havingLogic === l ? TEAL_BORDER : "var(--border-light)"}`,
                                background:
                                  querySpec.havingLogic === l
                                    ? TEAL_ACTIVE_BG
                                    : "transparent",
                                color:
                                  querySpec.havingLogic === l
                                    ? TEAL
                                    : "var(--text-secondary)",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                      </div>
                      {querySpec.having.length === 0 && (
                        <p
                          style={{
                            fontSize: 12,
                            color: "var(--text-muted)",
                            marginBottom: 12,
                          }}
                        >
                          No HAVING conditions.
                        </p>
                      )}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        {querySpec.having.map((f, i) => (
                          <div
                            key={f.id}
                            style={{
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                            }}
                          >
                            {i > 0 && (
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: "var(--text-muted)",
                                  width: 28,
                                  textAlign: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {querySpec.havingLogic}
                              </span>
                            )}
                            {i === 0 && (
                              <span style={{ width: 28, flexShrink: 0 }} />
                            )}
                            <select
                              value={f.column}
                              onChange={(e) =>
                                patchFilter("having", f.id, {
                                  column: e.target.value,
                                })
                              }
                              style={{
                                ...inputStyle,
                                flex: "0 0 auto",
                                width: 160,
                              }}
                            >
                              {querySpec.aggregations
                                .map((a) => a.alias)
                                .map((h) => (
                                  <option key={h} value={h}>
                                    {h}
                                  </option>
                                ))}
                            </select>
                            <select
                              value={f.operator}
                              onChange={(e) =>
                                patchFilter("having", f.id, {
                                  operator: e.target.value as FilterOp,
                                })
                              }
                              style={{
                                ...inputStyle,
                                flex: "0 0 auto",
                                width: 140,
                              }}
                            >
                              {HAVING_OPS.map((op) => (
                                <option key={op} value={op}>
                                  {FILTER_OP_LABELS[op]}
                                </option>
                              ))}
                            </select>
                            {f.operator !== "is_null" &&
                              f.operator !== "is_not_null" && (
                                <input
                                  value={f.value}
                                  onChange={(e) =>
                                    patchFilter("having", f.id, {
                                      value: e.target.value,
                                    })
                                  }
                                  placeholder="value"
                                  style={{ ...inputStyle, flex: 1 }}
                                />
                              )}
                            <button
                              onClick={() => removeFilter("having", f.id)}
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                color: "var(--text-muted)",
                                flexShrink: 0,
                                padding: 4,
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        disabled={querySpec.aggregations.length === 0}
                        onClick={() => addFilter("having")}
                        style={{
                          marginTop: 12,
                          ...primaryBtn,
                          padding: "7px 14px",
                          fontSize: 12,
                          opacity:
                            querySpec.aggregations.length === 0 ? 0.5 : 1,
                          cursor:
                            querySpec.aggregations.length === 0
                              ? "not-allowed"
                              : "pointer",
                        }}
                      >
                        <Plus size={13} /> Add HAVING Condition
                      </button>
                    </div>
                  )}

                  {/* ── ORDER BY tab ── */}
                  {activeQueryTab === "orderby" && (
                    <div style={card}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          marginBottom: 12,
                        }}
                      >
                        Sort Rules
                      </div>
                      {querySpec.orderBy.length === 0 && (
                        <p
                          style={{
                            fontSize: 12,
                            color: "var(--text-muted)",
                            marginBottom: 12,
                          }}
                        >
                          No sort rules applied.
                        </p>
                      )}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        {querySpec.orderBy.map((s, i) => (
                          <div
                            key={s.id}
                            style={{
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                fontSize: 11,
                                color: "var(--text-muted)",
                                width: 20,
                                flexShrink: 0,
                              }}
                            >
                              {i + 1}.
                            </span>
                            <select
                              value={s.column}
                              onChange={(e) =>
                                patchSort(s.id, { column: e.target.value })
                              }
                              style={{ ...inputStyle, flex: 1 }}
                            >
                              {[
                                ...tableHeaders,
                                ...querySpec.aggregations.map((a) => a.alias),
                              ].map((h) => (
                                <option key={h} value={h}>
                                  {h}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() =>
                                patchSort(s.id, {
                                  direction:
                                    s.direction === "asc" ? "desc" : "asc",
                                })
                              }
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "8px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TEAL_BORDER}`,
                                background: TEAL_ACTIVE_BG,
                                color: TEAL,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              <ArrowUpDown size={13} />{" "}
                              {s.direction.toUpperCase()}
                            </button>
                            <button
                              onClick={() => removeSort(s.id)}
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                color: "var(--text-muted)",
                                padding: 4,
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={addSort}
                        style={{
                          marginTop: 12,
                          ...primaryBtn,
                          padding: "7px 14px",
                          fontSize: 12,
                        }}
                      >
                        <Plus size={13} /> Add Sort Rule
                      </button>
                    </div>
                  )}

                  {/* ── LIMIT tab ── */}
                  {activeQueryTab === "limit" && (
                    <div style={card}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          marginBottom: 14,
                        }}
                      >
                        Row Limit & Offset
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 16,
                        }}
                      >
                        <div>
                          <label
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              display: "block",
                              marginBottom: 6,
                            }}
                          >
                            LIMIT (max rows, 0 = no limit)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={querySpec.limit}
                            onChange={(e) =>
                              patchSpec({
                                limit: Math.max(
                                  0,
                                  parseInt(e.target.value) || 0,
                                ),
                              })
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              display: "block",
                              marginBottom: 6,
                            }}
                          >
                            OFFSET (skip rows)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={querySpec.offset}
                            onChange={(e) =>
                              patchSpec({
                                offset: Math.max(
                                  0,
                                  parseInt(e.target.value) || 0,
                                ),
                              })
                            }
                            style={inputStyle}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Generated SQL */}
                  <div
                    style={{
                      border: "1px solid var(--border-light)",
                      borderRadius: 10,
                      overflow: "hidden",
                      marginBottom: 16,
                    }}
                  >
                    <button
                      onClick={() => setShowSql(!showSql)}
                      style={{
                        width: "100%",
                        padding: "10px 16px",
                        background: "var(--bg-card)",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: "var(--text-muted)",
                          letterSpacing: "0.05em",
                          textTransform: "uppercase",
                        }}
                      >
                        {"<>"} Generated SQL
                      </span>
                      {showSql ? (
                        <EyeOff size={14} color="var(--text-muted)" />
                      ) : (
                        <Eye size={14} color="var(--text-muted)" />
                      )}
                    </button>
                    {showSql && (
                      <pre
                        style={{
                          margin: 0,
                          padding: "14px 16px",
                          fontSize: 12,
                          fontFamily: "var(--font-mono)",
                          color: "var(--teal)",
                          background: "var(--bg-elevated)",
                          lineHeight: 1.7,
                          overflowX: "auto",
                          whiteSpace: "pre",
                          borderTop: "1px solid var(--border-light)",
                        }}
                      >
                        {generatedSql}
                      </pre>
                    )}
                  </div>
                </>
              )}

              {/* Live Preview */}
              <div style={card}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <span style={{ fontSize: 13, fontWeight: 700 }}>
                      Live Preview
                    </span>
                    {previewData && (
                      <span
                        style={{
                          marginLeft: 10,
                          fontSize: 11,
                          color: "var(--text-muted)",
                        }}
                      >
                        {previewData.rows.length} of{" "}
                        {previewData.total.toLocaleString()} rows
                      </span>
                    )}
                  </div>
                  {previewData?.rows.length ? (
                    <button
                      onClick={exportPreviewCsv}
                      style={{
                        ...primaryBtn,
                        padding: "6px 12px",
                        fontSize: 11,
                        gap: 5,
                      }}
                    >
                      <Download size={12} /> Export CSV
                    </button>
                  ) : null}
                </div>
                {rows.length === 0 ? (
                  <p
                    style={{
                      fontSize: 13,
                      color: "var(--text-muted)",
                      textAlign: "center",
                      padding: "24px 0",
                    }}
                  >
                    Upload data to see a live preview.
                  </p>
                ) : previewData ? (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: 12,
                      }}
                    >
                      <thead>
                        <tr>
                          {previewData.columns.map((col, idx) => (
                            <th
                              key={idx}
                              style={{
                                padding: "8px 10px",
                                textAlign: "left",
                                borderBottom: "1px solid var(--border-light)",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "var(--text-muted)",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewData.rows.slice(0, 50).map((row, i) => (
                          <tr
                            key={i}
                            style={{
                              background:
                                i % 2 === 0
                                  ? "transparent"
                                  : "rgba(255,255,255,0.01)",
                            }}
                          >
                            {previewData.columns.map((col, idx) => (
                              <td
                                key={idx}
                                style={{
                                  padding: "7px 10px",
                                  borderBottom: "1px solid var(--border-light)",
                                  maxWidth: 200,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {String(row[col] ?? "—").slice(0, 80)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {previewData.total > 50 && (
                      <p
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          textAlign: "center",
                          padding: "8px 0",
                        }}
                      >
                        Showing first 50 rows. Export CSV to get all{" "}
                        {previewData.total.toLocaleString()} rows.
                      </p>
                    )}
                  </div>
                ) : (
                  <p
                    style={{
                      fontSize: 12,
                      color: "var(--text-muted)",
                      textAlign: "center",
                      padding: "24px 0",
                    }}
                  >
                    Adjust query parameters to see results.
                  </p>
                )}
              </div>

              {/* Actions */}
              {validationErrors.length > 0 && (
                <div
                  style={{
                    ...card,
                    border: `1px solid ${RED_BORDER}`,
                    background: "rgba(255,71,87,0.06)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: RED,
                      marginBottom: 8,
                    }}
                  >
                    Please fix these issues before saving:
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 4 }}
                  >
                    {validationErrors.map((err, idx) => (
                      <div
                        key={idx}
                        style={{ fontSize: 12, color: "var(--text-primary)" }}
                      >
                        {idx + 1}. {err}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  justifyContent: "flex-end",
                  paddingBottom: 32,
                }}
              >
                {selectedDataView && (
                  <button
                    style={dangerBtn}
                    onClick={() => confirmDeleteDataView(selectedDataView.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                )}
                <button style={primaryBtn} onClick={saveDataView}>
                  <Save size={13} /> Save Data View
                </button>
              </div>
            </div>
          ) : (
            /* ── DASHBOARD BUILDER ── */
            <div style={{ maxWidth: 860, margin: "0 auto" }}>
              {/* Details card */}
              <div style={card}>
                <h3
                  style={{
                    margin: "0 0 16px",
                    fontSize: 13,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "var(--text-muted)",
                    letterSpacing: "0.05em",
                  }}
                >
                  Dashboard Details
                </h3>
                <div style={{ marginBottom: 12 }}>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 6,
                    }}
                  >
                    Name
                  </label>
                  <input
                    value={dashboardName}
                    onChange={(e) => setDashboardName(e.target.value)}
                    placeholder="e.g., Sales Performance"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 6,
                    }}
                  >
                    Description
                  </label>
                  <input
                    value={dashboardDescription}
                    onChange={(e) => setDashboardDescription(e.target.value)}
                    placeholder="Optional description"
                    style={inputStyle}
                  />
                </div>
              </div>

              {/* Add widgets */}
              <div style={card}>
                <h3
                  style={{
                    margin: "0 0 14px",
                    fontSize: 13,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "var(--text-muted)",
                    letterSpacing: "0.05em",
                  }}
                >
                  Add Widget
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 10,
                  }}
                >
                  {(
                    [
                      { type: "table" as const, label: "Table", Icon: Table },
                      { type: "kpi" as const, label: "KPI", Icon: Hash },
                      {
                        type: "chart" as const,
                        label: "Chart",
                        Icon: BarChart3,
                      },
                      { type: "map" as const, label: "Map", Icon: Map },
                    ] as const
                  ).map(({ type, label, Icon }) => (
                    <button
                      key={type}
                      onClick={() => addWidget(type)}
                      style={{
                        padding: "14px 10px",
                        borderRadius: 10,
                        background: "var(--bg-hover)",
                        border: "1px solid var(--border-light)",
                        color: "var(--text-primary)",
                        cursor: "pointer",
                        fontSize: 12,
                        fontWeight: 600,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <Icon size={18} color="var(--teal)" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Widget list */}
              <div style={card}>
                <h3
                  style={{
                    margin: "0 0 14px",
                    fontSize: 13,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "var(--text-muted)",
                    letterSpacing: "0.05em",
                  }}
                >
                  Widgets ({dashboardWidgets.length})
                </h3>
                {dashboardWidgets.length === 0 ? (
                  <p
                    style={{
                      textAlign: "center",
                      color: "var(--text-muted)",
                      fontSize: 13,
                    }}
                  >
                    Add a widget above to get started
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {dashboardWidgets.map((widget) => (
                      <div
                        key={widget.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: "12px 14px",
                          borderRadius: 8,
                          background: "var(--bg-hover)",
                          border: "1px solid var(--border-light)",
                        }}
                      >
                        {/* Type badge */}
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "4px 8px",
                            borderRadius: 4,
                            background: TEAL_ACTIVE_BG,
                            color: TEAL,
                            border: `1px solid ${TEAL_BORDER}`,
                            whiteSpace: "nowrap",
                            textTransform: "uppercase",
                          }}
                        >
                          {widget.type}
                        </span>
                        {/* Title input */}
                        <input
                          value={widget.title}
                          onChange={(e) =>
                            patchWidget(widget.id, { title: e.target.value })
                          }
                          style={{ ...inputStyle, marginBottom: 0, flex: 1 }}
                        />
                        {/* Data view selector */}
                        <select
                          value={widget.dataViewId}
                          onChange={(e) =>
                            patchWidget(widget.id, {
                              dataViewId: e.target.value,
                            })
                          }
                          style={{
                            padding: "8px 10px",
                            borderRadius: 6,
                            border: "1px solid var(--border-light)",
                            background: "var(--bg-card)",
                            color: "var(--text-secondary)",
                            fontSize: 12,
                            minWidth: 140,
                          }}
                        >
                          <option value="">Select data view</option>
                          {dataViews.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => removeWidget(widget.id)}
                          style={{ ...dangerBtn, padding: "8px 10px" }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div
                style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}
              >
                {selectedDashboard && (
                  <button
                    style={dangerBtn}
                    onClick={() => confirmDeleteDashboard(selectedDashboard.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                )}
                <button style={primaryBtn} onClick={saveDashboardLayout}>
                  <Save size={13} /> Save Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
