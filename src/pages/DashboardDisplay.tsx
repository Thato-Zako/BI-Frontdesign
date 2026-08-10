import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Download, Edit, Save, X } from "lucide-react";
import { useDataStore, DashboardWidget } from "../store/dataStore";

// Widget renderers
function TableWidget({
  widget,
  rows,
  headers,
}: {
  widget: DashboardWidget;
  rows: any[];
  headers: string[];
}) {
  const columns = widget.config.columns || headers.slice(0, 5);
  const pageSize = widget.config.pageSize || 10;
  const [page, setPage] = useState(0);

  const paginatedRows = useMemo(() => {
    const start = page * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, page, pageSize]);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, overflowX: "auto" }}>
        <table
          style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}
        >
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col}
                  style={{
                    padding: 10,
                    textAlign: "left",
                    borderBottom: "1px solid var(--border-light)",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--text-muted)",
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedRows.map((row, idx) => (
              <tr key={idx}>
                {columns.map((col) => (
                  <td
                    key={col}
                    style={{
                      padding: 10,
                      borderBottom: "1px solid var(--border-light)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {String(row[col] ?? "").slice(0, 100)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: 10,
          fontSize: 12,
        }}
      >
        <div>
          {page + 1} of {Math.ceil(rows.length / pageSize)} · {rows.length} rows
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            style={{
              padding: "6px 10px",
              background:
                page === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,212,168,0.1)",
              border: "1px solid var(--border-light)",
              borderRadius: 4,
              cursor: page === 0 ? "not-allowed" : "pointer",
            }}
          >
            ←
          </button>
          <button
            onClick={() =>
              setPage(Math.min(Math.ceil(rows.length / pageSize) - 1, page + 1))
            }
            disabled={page >= Math.ceil(rows.length / pageSize) - 1}
            style={{
              padding: "6px 10px",
              background:
                page >= Math.ceil(rows.length / pageSize) - 1
                  ? "rgba(255,255,255,0.02)"
                  : "rgba(0,212,168,0.1)",
              border: "1px solid var(--border-light)",
              borderRadius: 4,
              cursor:
                page >= Math.ceil(rows.length / pageSize) - 1
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

function KPIWidget({ widget, rows }: { widget: DashboardWidget; rows: any[] }) {
  const valueCol = widget.config.valueColumn;
  const labelCol = widget.config.labelColumn;

  let value = 0;
  let label = "Total";

  if (valueCol && rows.length > 0) {
    const values = rows
      .map((r) => parseFloat(r[valueCol]))
      .filter((v) => !isNaN(v));
    value = values.reduce((a, b) => a + b, 0);
  }
  if (labelCol && rows.length > 0) {
    label = String(rows[0][labelCol] || "Metric");
  }

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          fontSize: 32,
          fontWeight: 700,
          color: widget.config.color || "#00d4a8",
          marginBottom: 8,
        }}
      >
        {value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </div>
      <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{label}</div>
    </div>
  );
}

function ChartWidget({
  widget,
  rows,
}: {
  widget: DashboardWidget;
  rows: any[];
}) {
  const xAxis = widget.config.xAxis;
  const yAxis = widget.config.yAxis;

  if (!xAxis || !yAxis || rows.length === 0) {
    return (
      <div
        style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}
      >
        Configure chart axes
      </div>
    );
  }

  // Simple bar chart visualization
  const dataMap: Record<string, number> = {};
  rows.forEach((row) => {
    const x = String(row[xAxis]);
    const y = parseFloat(row[yAxis]) || 0;
    dataMap[x] = (dataMap[x] || 0) + y;
  });

  const labels = Object.keys(dataMap).slice(0, 12);
  const values = labels.map((l) => dataMap[l]);
  const maxValue = Math.max(...values, 1);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 6,
        height: "100%",
        paddingBottom: 24,
      }}
    >
      {labels.map((label, idx) => (
        <div
          key={label}
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 4,
          }}
        >
          <div
            style={{
              width: "100%",
              height: `${(values[idx] / maxValue) * 150}px`,
              background: widget.config.color || "#00d4a8",
              borderRadius: "4px 4px 0 0",
            }}
          />
          <span
            style={{
              fontSize: 10,
              color: "var(--text-muted)",
              textAlign: "center",
            }}
          >
            {label.length > 5 ? label.slice(0, 5) + "…" : label}
          </span>
        </div>
      ))}
    </div>
  );
}

function MapWidget({ widget, rows }: { widget: DashboardWidget; rows: any[] }) {
  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,212,168,0.05)",
      }}
    >
      <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🗺️</div>
        <div>Map widget ({rows.length} locations)</div>
        <div style={{ fontSize: 11, marginTop: 4 }}>
          Integrate with Mapbox/Leaflet for full implementation
        </div>
      </div>
    </div>
  );
}

export default function DashboardDisplay() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { dashboardLayouts, rows, dataViews } = useDataStore();

  const [editMode, setEditMode] = useState(false);

  const dashboard = id ? dashboardLayouts.find((d) => d.id === id) : null;

  if (!dashboard) {
    return (
      <div className="cv-content">
        <div style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>📊</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
            Dashboard not found
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            style={{
              marginTop: 20,
              padding: "10px 20px",
              background: "#00d4a8",
              color: "#080c14",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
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
          <h1 className="cv-page-title">{dashboard.name}</h1>
          {dashboard.description && (
            <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
              {dashboard.description}
            </p>
          )}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {editMode ? (
            <>
              <button
                onClick={() => setEditMode(false)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  background: "#00d4a8",
                  border: "none",
                  color: "#080c14",
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Save size={14} /> Done Editing
              </button>
              <button
                onClick={() => setEditMode(false)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  background: "rgba(255,77,109,0.1)",
                  border: "1px solid rgba(255,77,109,0.2)",
                  color: "#ff4d6d",
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <X size={14} /> Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setEditMode(true)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--border-light)",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Edit size={14} /> Edit
              </button>
              <button
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--border-light)",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Download size={14} /> Export
              </button>
            </>
          )}
        </div>
      </div>

      {/* Widgets Grid */}
      {dashboard.widgets.length === 0 ? (
        <div
          style={{
            padding: 40,
            textAlign: "center",
            background: "var(--bg-card)",
            borderRadius: 12,
            color: "var(--text-muted)",
          }}
        >
          No widgets in this dashboard. Go to Dashboard Builder to add some.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
            gap: 20,
          }}
        >
          {dashboard.widgets.map((widget) => {
            const dataView = dataViews.find((v) => v.id === widget.dataViewId);

            return (
              <div
                key={widget.id}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-light)",
                  borderRadius: 12,
                  padding: 16,
                  minHeight: 300,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}
                >
                  {widget.title}
                </div>
                {dataView ? (
                  <>
                    {widget.type === "table" && (
                      <TableWidget
                        widget={widget}
                        rows={rows}
                        headers={dataView.visual?.columns || []}
                      />
                    )}
                    {widget.type === "kpi" && (
                      <KPIWidget widget={widget} rows={rows} />
                    )}
                    {widget.type === "chart" && (
                      <ChartWidget widget={widget} rows={rows} />
                    )}
                    {widget.type === "map" && (
                      <MapWidget widget={widget} rows={rows} />
                    )}
                  </>
                ) : (
                  <div
                    style={{
                      padding: 40,
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    No data source configured
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
