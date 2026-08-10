import React, { useState } from "react";
import { Plus, Save, Trash2, Grid, Settings, Eye } from "lucide-react";
import {
  useDataStore,
  DashboardLayout,
  DashboardWidget,
} from "../store/dataStore";
import { useNavigate } from "react-router-dom";

export default function DashboardBuilder() {
  const {
    dashboardLayouts = [],
    saveDashboard,
    deleteDashboard,
    dataViews = [],
  } = useDataStore();
  const navigate = useNavigate();

  const [selectedDashboardId, setSelectedDashboardId] = useState<string | null>(
    null,
  );
  const [isCreating, setIsCreating] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);

  const selectedDashboard = selectedDashboardId
    ? dashboardLayouts.find((d) => d.id === selectedDashboardId)
    : null;

  const createNewDashboard = () => {
    setIsCreating(true);
    setSelectedDashboardId(null);
    setName("");
    setDescription("");
    setWidgets([]);
  };

  const editDashboard = (dashboard: DashboardLayout) => {
    setIsCreating(false);
    setSelectedDashboardId(dashboard.id);
    setName(dashboard.name);
    setDescription(dashboard.description || "");
    setWidgets(dashboard.widgets);
  };

  const saveDashboardLayout = () => {
    if (!name.trim()) {
      alert("Please enter a dashboard name");
      return;
    }

    const layout: DashboardLayout = {
      id: selectedDashboardId || `dashboard-${Date.now()}`,
      name,
      description,
      widgets,
      createdAt: selectedDashboard?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveDashboard(layout);
    setIsCreating(false);
    setSelectedDashboardId(null);
  };

  const handleDeleteDashboard = (id: string) => {
    if (confirm("Delete this dashboard?")) {
      deleteDashboard(id);
    }
  };

  const addWidget = (type: "table" | "kpi" | "chart" | "map") => {
    const newWidget: DashboardWidget = {
      id: `widget-${Date.now()}`,
      type,
      title: `New ${type} widget`,
      dataViewId: dataViews[0]?.id || "",
      config: {
        chartType: "bar",
        color: "#00d4a8",
        pageSize: 10,
      },
      layout: { x: 0, y: widgets.length * 4, w: 6, h: 4 },
    };
    setWidgets([...widgets, newWidget]);
  };

  const removeWidget = (id: string) => {
    setWidgets(widgets.filter((w) => w.id !== id));
  };

  const updateWidget = (id: string, updates: Partial<DashboardWidget>) => {
    setWidgets(widgets.map((w) => (w.id === id ? { ...w, ...updates } : w)));
  };

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <h1 className="cv-page-title">Dashboard Builder</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
            Create dashboards with tables, KPIs, charts, and maps
          </p>
        </div>
        <button
          onClick={createNewDashboard}
          style={{
            padding: "10px 16px",
            borderRadius: 9,
            background: "#00d4a8",
            border: "none",
            color: "#080c14",
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Plus size={16} /> New Dashboard
        </button>
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20 }}
      >
        {/* Sidebar: List of dashboards */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-light)",
            borderRadius: 12,
            padding: 12,
            maxHeight: "calc(100vh - 200px)",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 12,
              textTransform: "uppercase",
              color: "var(--text-muted)",
            }}
          >
            Dashboards ({dashboardLayouts.length})
          </div>
          {dashboardLayouts.length === 0 ? (
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
              No dashboards yet
            </div>
          ) : (
            dashboardLayouts.map((dashboard) => (
              <div
                key={dashboard.id}
                style={{
                  padding: 10,
                  marginBottom: 8,
                  background:
                    selectedDashboardId === dashboard.id
                      ? "rgba(0,212,168,0.1)"
                      : "rgba(255,255,255,0.02)",
                  border:
                    selectedDashboardId === dashboard.id
                      ? "1px solid rgba(0,212,168,0.3)"
                      : "1px solid transparent",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                <div
                  onClick={() => editDashboard(dashboard)}
                  style={{ marginBottom: 6 }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>
                    {dashboard.name}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {dashboard.widgets.length} widgets
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 6,
                    justifyContent: "space-between",
                  }}
                >
                  <button
                    onClick={() => navigate(`/dashboard-view/${dashboard.id}`)}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      background: "rgba(0,212,168,0.1)",
                      border: "1px solid rgba(0,212,168,0.2)",
                      borderRadius: 4,
                      color: "#00d4a8",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <Eye size={12} /> View
                  </button>
                  <button
                    onClick={() => handleDeleteDashboard(dashboard.id)}
                    style={{
                      padding: "6px 8px",
                      background: "rgba(255,77,109,0.1)",
                      border: "1px solid rgba(255,77,109,0.2)",
                      borderRadius: 4,
                      color: "#ff4d6d",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Main editor */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-light)",
            borderRadius: 12,
            padding: 20,
          }}
        >
          {!isCreating && !selectedDashboard ? (
            <div style={{ textAlign: "center", padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>
                📊
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
                No dashboard selected
              </div>
              <div style={{ color: "var(--text-muted)", marginBottom: 20 }}>
                Create a new dashboard or select one from the list
              </div>
            </div>
          ) : (
            <>
              {/* Dashboard info */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ marginBottom: 8 }}>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Dashboard Name
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Sales Performance"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--border-light)",
                      background: "var(--bg-hover)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Description
                  </label>
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional description..."
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--border-light)",
                      background: "var(--bg-hover)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>

              {/* Add widget buttons */}
              <div style={{ marginBottom: 20 }}>
                <div
                  style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}
                >
                  Add Widgets
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 8,
                  }}
                >
                  {[
                    { type: "table" as const, icon: "📋", label: "Table" },
                    { type: "kpi" as const, icon: "🔢", label: "KPI" },
                    { type: "chart" as const, icon: "📈", label: "Chart" },
                    { type: "map" as const, icon: "🗺️", label: "Map" },
                  ].map((w) => (
                    <button
                      key={w.type}
                      onClick={() => addWidget(w.type)}
                      style={{
                        padding: "10px 8px",
                        borderRadius: 8,
                        background: "rgba(0,212,168,0.1)",
                        border: "1px solid rgba(0,212,168,0.2)",
                        color: "#00d4a8",
                        cursor: "pointer",
                        fontSize: 12,
                        fontWeight: 600,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <span>{w.icon}</span>
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Widget list */}
              <div style={{ marginBottom: 20 }}>
                <div
                  style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}
                >
                  Widgets ({widgets.length})
                </div>
                {widgets.length === 0 ? (
                  <div
                    style={{
                      padding: 20,
                      textAlign: "center",
                      color: "var(--text-muted)",
                      fontSize: 13,
                    }}
                  >
                    No widgets yet. Click "Add Widgets" above to get started.
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {widgets.map((widget) => (
                      <div
                        key={widget.id}
                        style={{
                          background: "rgba(255,255,255,0.02)",
                          border: "1px solid var(--border-light)",
                          borderRadius: 8,
                          padding: 12,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <input
                            value={widget.title}
                            onChange={(e) =>
                              updateWidget(widget.id, { title: e.target.value })
                            }
                            style={{
                              width: "100%",
                              padding: "6px 8px",
                              borderRadius: 6,
                              border: "1px solid var(--border-light)",
                              background: "var(--bg-hover)",
                              color: "var(--text-primary)",
                              marginBottom: 8,
                              fontSize: 12,
                            }}
                          />
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              fontSize: 12,
                              color: "var(--text-muted)",
                            }}
                          >
                            <span>{widget.type.toUpperCase()}</span>
                            <select
                              value={widget.dataViewId}
                              onChange={(e) =>
                                updateWidget(widget.id, {
                                  dataViewId: e.target.value,
                                })
                              }
                              style={{
                                padding: "4px 8px",
                                borderRadius: 4,
                                border: "1px solid var(--border-light)",
                                background: "var(--bg-hover)",
                                color: "var(--text-secondary)",
                                fontSize: 12,
                              }}
                            >
                              <option value="">Select data view</option>
                              {dataViews.map((view) => (
                                <option key={view.id} value={view.id}>
                                  {view.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <button
                          onClick={() => removeWidget(widget.id)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 6,
                            background: "rgba(255,77,109,0.1)",
                            border: "1px solid rgba(255,77,109,0.2)",
                            color: "#ff4d6d",
                            cursor: "pointer",
                            marginLeft: 8,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div
                style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
              >
                {selectedDashboard && (
                  <button
                    onClick={() => handleDeleteDashboard(selectedDashboard.id)}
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
                    <Trash2 size={14} /> Delete
                  </button>
                )}
                <button
                  onClick={saveDashboardLayout}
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
                  <Save size={14} /> Save Dashboard
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
