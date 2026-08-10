import React, { useEffect, useState } from "react";
import { Plus, Save } from "lucide-react";
import { useDataStore } from "../store/dataStore";
import { useLocation } from "react-router-dom";

const card: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border-light)",
  borderRadius: 14,
};

const sectionTitle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 700,
  color: "var(--text-primary,#f0f4ff)",
};

export default function DashboardConfigPage() {
  const location = useLocation();
  const {
    hasRealData,
    rows,
    tableHeaders,
    setUploadedData,
    suggestedDashboards,
  } = useDataStore((s) => ({
    hasRealData: s.hasRealData,
    rows: s.rows,
    tableHeaders: s.tableHeaders,
    setUploadedData: s.setUploadedData,
    suggestedDashboards: s.suggestedDashboards,
  }));

  const [configs, setConfigs] = useState<
    {
      id: string;
      name: string;
      sources: { id: string; type: string; table: string; joinKey?: string }[];
      join?: { leftKey?: string; rightKey?: string };
    }[]
  >(() => {
    try {
      const raw = localStorage.getItem("dashboardConfigs");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("dashboardConfigs", JSON.stringify(configs));
  }, [configs]);

  const SOURCE_TYPES = [
    "Xero",
    "QuickBooks",
    "CSV Upload",
    "Database",
    "Custom API",
  ];

  const addType = () =>
    setConfigs((c) => [
      ...c,
      { id: String(Date.now()), name: "New Dashboard", sources: [] },
    ]);

  // If navigated here from a dashboard card, pre-populate a config
  useEffect(() => {
    const stateAny: any = (location && (location as any).state) || {};
    if (stateAny?.dashboard) {
      const d = stateAny.dashboard;
      setConfigs((c) => {
        // avoid duplicating
        if (c.some((x) => x.name === d.title)) return c;
        return [
          ...c,
          {
            id: "nav-" + String(Date.now()),
            name: d.title || "Configured Dashboard",
            sources: [],
          },
        ];
      });
    }
    // only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeType = (id: string) =>
    setConfigs((c) => c.filter((x) => x.id !== id));

  const addSource = (typeId: string) =>
    setConfigs((c) =>
      c.map((t) =>
        t.id === typeId
          ? t.sources.length >= 2
            ? t
            : {
                ...t,
                sources: [
                  ...t.sources,
                  {
                    id: String(Date.now()),
                    type: hasRealData ? "Uploaded Data" : "CSV Upload",
                    table: "",
                    joinKey: "",
                  },
                ],
              }
          : t,
      ),
    );

  const updateSource = (
    typeId: string,
    sourceId: string,
    patch: Partial<{ type: string; table: string; joinKey?: string }>,
  ) =>
    setConfigs((c) =>
      c.map((t) =>
        t.id === typeId
          ? {
              ...t,
              sources: t.sources.map((s) =>
                s.id === sourceId ? { ...s, ...patch } : s,
              ),
            }
          : t,
      ),
    );

  const removeSource = (typeId: string, sourceId: string) =>
    setConfigs((c) =>
      c.map((t) =>
        t.id === typeId
          ? { ...t, sources: t.sources.filter((s) => s.id !== sourceId) }
          : t,
      ),
    );

  const updateName = (id: string, name: string) =>
    setConfigs((c) => c.map((t) => (t.id === id ? { ...t, name } : t)));

  // Editing uploaded data (first 5 rows)
  const [editingRows, setEditingRows] = useState<any[]>([]);
  useEffect(() => {
    setEditingRows((rows || []).slice(0, 5).map((r: any) => ({ ...r })));
  }, [rows]);

  const updateEditingCell = (rowIdx: number, col: string, value: string) =>
    setEditingRows((r) =>
      r.map((row, i) => (i === rowIdx ? { ...row, [col]: value } : row)),
    );

  const saveEditedData = () => {
    const newRows = [...(rows || [])];
    for (let i = 0; i < editingRows.length; i++) newRows[i] = editingRows[i];
    setUploadedData(
      { all_rows: newRows, table_headers: tableHeaders, summary: null },
      [],
      suggestedDashboards,
    );
  };

  return (
    <div className="cv-content" style={{ paddingBottom: 40 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 18,
        }}
      >
        <div>
          <h1 className="cv-page-title">Dashboard Configurations</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
            Create dashboard types and attach up to two sources. You can edit
            uploaded data here.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={addType}
            style={{
              padding: "9px 14px",
              borderRadius: 9,
              background: "#00d4a8",
              border: "none",
              color: "#080c14",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Plus size={14} /> Add Dashboard Type
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {configs.length === 0 && (
          <div
            style={{
              padding: 18,
              background: "var(--bg-card)",
              border: "1px solid var(--border-light)",
              borderRadius: 12,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              No dashboard types yet
            </div>
            <div
              style={{ marginTop: 8, color: "var(--text-secondary,#8892a4)" }}
            >
              Click "Add Dashboard Type" to get started.
            </div>
          </div>
        )}

        {configs.map((cfg) => (
          <div
            key={cfg.id}
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-light)",
              borderRadius: 12,
              padding: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <input
                value={cfg.name}
                onChange={(e) => updateName(cfg.id, e.target.value)}
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  background: "transparent",
                  border: "none",
                  color: "var(--text-primary)",
                }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => addSource(cfg.id)}
                  disabled={cfg.sources.length >= 2}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 8,
                    background: "rgba(0,212,168,0.08)",
                    border: "1px solid rgba(0,212,168,0.15)",
                    color: "#00d4a8",
                    cursor: "pointer",
                  }}
                >
                  + Source
                </button>
                <button
                  onClick={() => removeType(cfg.id)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid var(--border-light)",
                    color: "var(--text-muted,#4a5568)",
                    cursor: "pointer",
                  }}
                >
                  Remove
                </button>
              </div>
            </div>

            <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
              {cfg.sources.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 220px 80px",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <select
                    value={s.type}
                    onChange={(e) =>
                      updateSource(cfg.id, s.id, { type: e.target.value })
                    }
                    style={{
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid var(--border-light)",
                      background: "var(--bg-hover)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {hasRealData && (
                      <option value="Uploaded Data">Uploaded Data</option>
                    )}
                    {SOURCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  {s.type === "Uploaded Data" ? (
                    <select
                      value={s.table || "uploaded"}
                      onChange={(e) =>
                        updateSource(cfg.id, s.id, { table: e.target.value })
                      }
                      style={{
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: "1px solid var(--border-light)",
                        background: "var(--bg-hover)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <option value="uploaded">Uploaded Data</option>
                    </select>
                  ) : (
                    <input
                      placeholder="Resource / table name"
                      value={s.table || ""}
                      onChange={(e) =>
                        updateSource(cfg.id, s.id, { table: e.target.value })
                      }
                      style={{
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: "1px solid var(--border-light)",
                        background: "var(--bg-hover)",
                        color: "var(--text-primary)",
                      }}
                    />
                  )}

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => removeSource(cfg.id, s.id)}
                      style={{
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid var(--border-light)",
                        color: "var(--text-muted,#4a5568)",
                        cursor: "pointer",
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {cfg.sources.length === 2 && (
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    marginTop: 6,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    Combine sources (join)
                  </div>
                  <input
                    placeholder="Left key"
                    value={cfg.join?.leftKey || ""}
                    onChange={(e) =>
                      setConfigs((c) =>
                        c.map((t) =>
                          t.id === cfg.id
                            ? {
                                ...t,
                                join: {
                                  ...(t.join || {}),
                                  leftKey: e.target.value,
                                },
                              }
                            : t,
                        ),
                      )
                    }
                    style={{ padding: "6px 8px", borderRadius: 8 }}
                  />
                  <input
                    placeholder="Right key"
                    value={cfg.join?.rightKey || ""}
                    onChange={(e) =>
                      setConfigs((c) =>
                        c.map((t) =>
                          t.id === cfg.id
                            ? {
                                ...t,
                                join: {
                                  ...(t.join || {}),
                                  rightKey: e.target.value,
                                },
                              }
                            : t,
                        ),
                      )
                    }
                    style={{ padding: "6px 8px", borderRadius: 8 }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Inline edit uploaded data */}
        {hasRealData && (
          <div
            style={{
              marginTop: 8,
              padding: 14,
              background: "var(--bg-card)",
              border: "1px solid var(--border-light)",
              borderRadius: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>
                  Uploaded Data Editor (first 5 rows)
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {(rows || []).length} rows · {tableHeaders?.length || 0}{" "}
                  columns
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={saveEditedData}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: "#00d4a8",
                    border: "none",
                    color: "#080c14",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  <Save size={14} /> Save Edited Data
                </button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {(tableHeaders || []).map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: "left",
                          padding: 8,
                          fontSize: 12,
                          color: "var(--text-muted)",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {editingRows.map((r, ri) => (
                    <tr key={ri}>
                      {(tableHeaders || []).map((h) => (
                        <td key={h} style={{ padding: 6 }}>
                          <input
                            value={r[h] ?? ""}
                            onChange={(e) =>
                              updateEditingCell(ri, h, e.target.value)
                            }
                            style={{
                              width: "100%",
                              padding: "6px 8px",
                              borderRadius: 6,
                              border: "1px solid var(--border-light)",
                              background: "var(--bg-hover)",
                            }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
