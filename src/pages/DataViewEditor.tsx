import React, { useState } from "react";
import { Plus, Save, Trash2, Eye } from "lucide-react";
import { useDataStore, DataView } from "../store/dataStore";

type TabType = "sql" | "visual";

type VisualFilter = {
  column: string;
  operator: string;
  value: string;
};

const FILTER_OPERATORS: Array<{ value: string; label: string }> = [
  { value: "=", label: "Equals" },
  { value: "!=", label: "Not equals" },
  { value: ">", label: "Greater than" },
  { value: "<", label: "Less than" },
  { value: ">=", label: "Greater than or equal" },
  { value: "<=", label: "Less than or equal" },
  { value: "contains", label: "Contains" },
];

function matchesVisualFilter(
  row: Record<string, any>,
  filter: VisualFilter,
): boolean {
  const raw = row[filter.column];
  const value = filter.value ?? "";

  if (!filter.column) return true;

  if (filter.operator === "=") {
    return String(raw ?? "") === value;
  }
  if (filter.operator === "!=") {
    return String(raw ?? "") !== value;
  }
  if (filter.operator === "contains") {
    return String(raw ?? "")
      .toLowerCase()
      .includes(value.toLowerCase());
  }

  const rawNumber = Number(raw);
  const valueNumber = Number(value);
  if (Number.isNaN(rawNumber) || Number.isNaN(valueNumber)) return true;

  if (filter.operator === ">") return rawNumber > valueNumber;
  if (filter.operator === "<") return rawNumber < valueNumber;
  if (filter.operator === ">=") return rawNumber >= valueNumber;
  if (filter.operator === "<=") return rawNumber <= valueNumber;

  return true;
}

export default function DataViewEditor() {
  const {
    dataViews = [],
    addDataView,
    updateDataView,
    deleteDataView,
    rows = [],
    tableHeaders = [],
  } = useDataStore();

  const [mode, setMode] = useState<TabType>("visual");
  const [selectedViewId, setSelectedViewId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Current form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sqlQuery, setSqlQuery] = useState("");
  const [visualConfig, setVisualConfig] = useState<any>({
    sourceTable: "",
    columns: [],
    filters: [],
    joins: [],
    sort: [],
  });

  const [previewData, setPreviewData] = useState<any[]>([]);

  const selectedView = selectedViewId
    ? dataViews.find((v) => v.id === selectedViewId)
    : null;

  const createNewView = () => {
    setIsCreating(true);
    setSelectedViewId(null);
    setName("");
    setDescription("");
    setSqlQuery("");
    setVisualConfig({
      sourceTable: "",
      columns: [],
      filters: [],
      joins: [],
      sort: [],
    });
    setPreviewData([]);
  };

  const editView = (view: DataView) => {
    const visualState = view.visual || {
      sourceTable: "",
      columns: [],
      filters: [],
      joins: [],
      sort: [],
    };

    setIsCreating(false);
    setSelectedViewId(view.id);
    setName(view.name);
    setDescription(view.description || "");
    setSqlQuery(view.sqlQuery || "");
    setVisualConfig(visualState);

    let preview = [...rows];
    if (visualState.filters && visualState.filters.length > 0) {
      visualState.filters.forEach((f: VisualFilter) => {
        preview = preview.filter((r) => matchesVisualFilter(r, f));
      });
    }
    setPreviewData(preview.slice(0, 10));
  };

  const addFilter = () => {
    const defaultColumn = tableHeaders[0] || "";
    setVisualConfig((c: any) => ({
      ...c,
      filters: [
        ...(c.filters || []),
        { column: defaultColumn, operator: "=", value: "" },
      ],
    }));
  };

  const updateFilter = (
    index: number,
    field: "column" | "operator" | "value",
    value: string,
  ) => {
    setVisualConfig((c: any) => ({
      ...c,
      filters: (c.filters || []).map((f: VisualFilter, i: number) =>
        i === index ? { ...f, [field]: value } : f,
      ),
    }));
  };

  const removeFilter = (index: number) => {
    setVisualConfig((c: any) => ({
      ...c,
      filters: (c.filters || []).filter(
        (_: VisualFilter, i: number) => i !== index,
      ),
    }));
  };

  const saveView = () => {
    if (!name.trim()) {
      alert("Please enter a view name");
      return;
    }

    const view: DataView = {
      id: selectedViewId || `view-${Date.now()}`,
      name,
      description,
      mode,
      sqlQuery: mode === "sql" ? sqlQuery : undefined,
      visual: mode === "visual" ? visualConfig : undefined,
      createdAt: selectedView?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (selectedView) {
      updateDataView(view.id, view);
    } else {
      addDataView(view);
    }

    setIsCreating(false);
    setSelectedViewId(view.id);
    setPreviewData([]);
    setName(view.name);
    setDescription(view.description || "");
    setSqlQuery(view.sqlQuery || "");
    setVisualConfig(
      view.visual || {
        sourceTable: "",
        columns: [],
        filters: [],
        joins: [],
        sort: [],
      },
    );
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this data view?")) {
      deleteDataView(id);
    }
  };

  const generatePreview = () => {
    if (mode === "visual") {
      let preview = [...rows];
      if (visualConfig.columns && visualConfig.columns.length > 0) {
        preview = preview.map((r) =>
          visualConfig.columns.reduce((acc: any, col: string) => {
            acc[col] = r[col];
            return acc;
          }, {}),
        );
      }
      if (visualConfig.filters && visualConfig.filters.length > 0) {
        visualConfig.filters.forEach((f: VisualFilter) => {
          preview = preview.filter((r) => matchesVisualFilter(r, f));
        });
      }
      setPreviewData(preview.slice(0, 10));
    } else {
      // For SQL mode, would need backend execution
      alert("SQL preview would execute on backend");
    }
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
          <h1 className="cv-page-title">Data View Editor</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
            Create reusable data queries with SQL or visual builder
          </p>
        </div>
        <button
          onClick={createNewView}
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
          <Plus size={16} /> New Data View
        </button>
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20 }}
      >
        {/* Sidebar: List of data views */}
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
            Data Views ({dataViews.length})
          </div>
          {dataViews.length === 0 ? (
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
              No data views yet
            </div>
          ) : (
            dataViews.map((view) => (
              <div
                key={view.id}
                onClick={() => editView(view)}
                style={{
                  padding: 10,
                  marginBottom: 8,
                  background:
                    selectedViewId === view.id
                      ? "rgba(0,212,168,0.1)"
                      : "rgba(255,255,255,0.02)",
                  border:
                    selectedViewId === view.id
                      ? "1px solid rgba(0,212,168,0.3)"
                      : "1px solid transparent",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 2 }}>
                  {view.name}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {view.mode} · {view.mode === "sql" ? "SQL" : "Visual"}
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
          {!isCreating && !selectedView ? (
            <div style={{ textAlign: "center", padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>
                📊
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
                No data view selected
              </div>
              <div style={{ color: "var(--text-muted)", marginBottom: 20 }}>
                Create a new data view or select one from the list
              </div>
            </div>
          ) : (
            <>
              {/* Tab selector */}
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginBottom: 20,
                  borderBottom: "1px solid var(--border-light)",
                  paddingBottom: 12,
                }}
              >
                <button
                  onClick={() => setMode("visual")}
                  style={{
                    padding: "8px 16px",
                    background:
                      mode === "visual"
                        ? "rgba(0,212,168,0.15)"
                        : "transparent",
                    border:
                      mode === "visual"
                        ? "1px solid rgba(0,212,168,0.3)"
                        : "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: mode === "visual" ? 600 : 400,
                    color:
                      mode === "visual" ? "#00d4a8" : "var(--text-secondary)",
                  }}
                >
                  Visual Builder
                </button>
                <button
                  onClick={() => setMode("sql")}
                  style={{
                    padding: "8px 16px",
                    background:
                      mode === "sql" ? "rgba(0,212,168,0.15)" : "transparent",
                    border:
                      mode === "sql" ? "1px solid rgba(0,212,168,0.3)" : "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: mode === "sql" ? 600 : 400,
                    color: mode === "sql" ? "#00d4a8" : "var(--text-secondary)",
                  }}
                >
                  SQL Query
                </button>
              </div>

              {/* Name & description */}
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
                    View Name
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Monthly Revenue by Client"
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

              {/* Visual Builder */}
              {mode === "visual" && (
                <div style={{ marginBottom: 20 }}>
                  <div
                    style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}
                  >
                    Select Columns
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(120px, 1fr))",
                      gap: 8,
                    }}
                  >
                    {tableHeaders.map((col) => (
                      <label
                        key={col}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 10px",
                          background: "rgba(255,255,255,0.02)",
                          border: "1px solid var(--border-light)",
                          borderRadius: 8,
                          cursor: "pointer",
                          fontSize: 12,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={visualConfig.columns.includes(col)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setVisualConfig((c: any) => ({
                                ...c,
                                columns: [...c.columns, col],
                              }));
                            } else {
                              setVisualConfig((c: any) => ({
                                ...c,
                                columns: c.columns.filter(
                                  (x: string) => x !== col,
                                ),
                              }));
                            }
                          }}
                          style={{ cursor: "pointer" }}
                        />
                        {col}
                      </label>
                    ))}
                  </div>

                  <div style={{ marginTop: 18 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 600 }}>
                        Filters
                      </div>
                      <button
                        onClick={addFilter}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          background: "rgba(0,212,168,0.1)",
                          border: "1px solid rgba(0,212,168,0.2)",
                          color: "#00d4a8",
                          cursor: "pointer",
                          fontSize: 12,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Plus size={12} /> Add Filter
                      </button>
                    </div>

                    {(visualConfig.filters || []).length === 0 ? (
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted)",
                          padding: "8px 0",
                        }}
                      >
                        No filters set. Add one to use operators like greater
                        than or less than.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        {(visualConfig.filters || []).map(
                          (f: VisualFilter, idx: number) => (
                            <div
                              key={`filter-${idx}`}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 200px 1fr auto",
                                gap: 8,
                                alignItems: "center",
                              }}
                            >
                              <select
                                value={f.column}
                                onChange={(e) =>
                                  updateFilter(idx, "column", e.target.value)
                                }
                                style={{
                                  padding: "8px 10px",
                                  borderRadius: 8,
                                  border: "1px solid var(--border-light)",
                                  background: "var(--bg-hover)",
                                  color: "var(--text-primary)",
                                }}
                              >
                                {tableHeaders.map((col) => (
                                  <option key={col} value={col}>
                                    {col}
                                  </option>
                                ))}
                              </select>

                              <select
                                value={f.operator}
                                onChange={(e) =>
                                  updateFilter(idx, "operator", e.target.value)
                                }
                                style={{
                                  padding: "8px 10px",
                                  borderRadius: 8,
                                  border: "1px solid var(--border-light)",
                                  background: "var(--bg-hover)",
                                  color: "var(--text-primary)",
                                }}
                              >
                                {FILTER_OPERATORS.map((op) => (
                                  <option key={op.value} value={op.value}>
                                    {op.label}
                                  </option>
                                ))}
                              </select>

                              <input
                                value={f.value}
                                onChange={(e) =>
                                  updateFilter(idx, "value", e.target.value)
                                }
                                placeholder="Value"
                                style={{
                                  padding: "8px 10px",
                                  borderRadius: 8,
                                  border: "1px solid var(--border-light)",
                                  background: "var(--bg-hover)",
                                  color: "var(--text-primary)",
                                }}
                              />

                              <button
                                onClick={() => removeFilter(idx)}
                                style={{
                                  padding: "7px 10px",
                                  borderRadius: 8,
                                  background: "rgba(255,77,109,0.1)",
                                  border: "1px solid rgba(255,77,109,0.2)",
                                  color: "#ff4d6d",
                                  cursor: "pointer",
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SQL Editor */}
              {mode === "sql" && (
                <div style={{ marginBottom: 20 }}>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 8,
                    }}
                  >
                    SQL Query
                  </label>
                  <textarea
                    value={sqlQuery}
                    onChange={(e) => setSqlQuery(e.target.value)}
                    placeholder="SELECT * FROM data WHERE ..."
                    style={{
                      width: "100%",
                      height: 200,
                      padding: 12,
                      borderRadius: 8,
                      border: "1px solid var(--border-light)",
                      background: "var(--bg-hover)",
                      color: "var(--text-primary)",
                      fontFamily: "monospace",
                      fontSize: 12,
                    }}
                  />
                </div>
              )}

              {/* Preview */}
              <div style={{ marginBottom: 20 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600 }}>Preview</div>
                  <button
                    onClick={generatePreview}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 6,
                      background: "rgba(0,212,168,0.1)",
                      border: "1px solid rgba(0,212,168,0.2)",
                      color: "#00d4a8",
                      cursor: "pointer",
                      fontSize: 12,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Eye size={12} /> Refresh
                  </button>
                </div>
                {previewData.length > 0 ? (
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
                          {Object.keys(previewData[0]).map((col) => (
                            <th
                              key={col}
                              style={{
                                padding: 8,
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
                        {previewData.map((row, idx) => (
                          <tr key={idx}>
                            {Object.entries(row).map(
                              ([col, val]: [string, any]) => (
                                <td
                                  key={col}
                                  style={{
                                    padding: 8,
                                    borderBottom:
                                      "1px solid var(--border-light)",
                                  }}
                                >
                                  {String(val).slice(0, 50)}
                                </td>
                              ),
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: 20,
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    Click "Refresh" to see preview
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div
                style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
              >
                {selectedView && (
                  <button
                    onClick={() => handleDelete(selectedView.id)}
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
                  onClick={saveView}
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
                  <Save size={14} /> Save Data View
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
