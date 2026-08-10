import { useState } from "react";
import { DashboardCard, DashboardSuggestion } from "../store/dataStore";
import { ChevronDown, Trash2, Plus, Zap } from "lucide-react";

interface DashboardBuilderProps {
  tableHeaders: string[];
  suggestions: DashboardSuggestion[];
  onDashboardCreate: (dashboard: DashboardCard) => void;
  onDashboardRemove: (id: string) => void;
  customDashboards: DashboardCard[];
}

export function DashboardBuilder({
  tableHeaders,
  suggestions,
  onDashboardCreate,
  onDashboardRemove,
  customDashboards,
}: DashboardBuilderProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    metric: "",
    dimension: "",
    aggregationType: "sum" as const,
  });

  const numericColumns = tableHeaders;
  const textColumns = tableHeaders;

  const addFromSuggestion = (suggestion: DashboardSuggestion) => {
    const dashboard: DashboardCard = {
      id: `custom-${Date.now()}`,
      title: suggestion.title,
      metric: suggestion.metric,
      dimension: suggestion.dimension,
      icon: suggestion.icon,
      aggregationType: "sum",
    };
    onDashboardCreate(dashboard);
  };

  const createCustom = () => {
    if (!formData.title || !formData.metric || !formData.dimension) return;

    const dashboard: DashboardCard = {
      id: `custom-${Date.now()}`,
      title: formData.title,
      metric: formData.metric,
      dimension: formData.dimension,
      aggregationType: formData.aggregationType,
      icon: "📊",
    };

    onDashboardCreate(dashboard);
    setFormData({
      title: "",
      metric: "",
      dimension: "",
      aggregationType: "sum",
    });
  };

  return (
    <div style={{ marginTop: "32px" }}>
      {/* Custom dashboards created */}
      {customDashboards.length > 0 && (
        <div style={{ marginBottom: "32px" }}>
          <h3
            style={{ marginBottom: "16px", fontSize: "14px", fontWeight: 600 }}
          >
            Your Custom Dashboards ({customDashboards.length})
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "12px",
            }}
          >
            {customDashboards.map((dash) => (
              <div
                key={dash.id}
                style={{
                  background: "var(--bg-tertiary)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  padding: "12px",
                  fontSize: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "start",
                    marginBottom: "8px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                      {dash.title}
                    </div>
                    <div
                      style={{ color: "var(--text-muted)", fontSize: "11px" }}
                    >
                      {dash.metric} by {dash.dimension}
                    </div>
                  </div>
                  <button
                    onClick={() => onDashboardRemove(dash.id)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#FF4757",
                      padding: "0",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {dash.aggregationType && (
                  <div
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "10px",
                      fontStyle: "italic",
                    }}
                  >
                    {dash.aggregationType.toUpperCase()}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick add from suggestions */}
      <div style={{ marginBottom: "32px" }}>
        <h3 style={{ marginBottom: "16px", fontSize: "14px", fontWeight: 600 }}>
          Quick Add from Suggestions
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "12px",
          }}
        >
          {suggestions.slice(0, 6).map((suggestion) => (
            <div
              key={suggestion.id}
              style={{
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                padding: "12px",
                fontSize: "12px",
              }}
            >
              <div style={{ marginBottom: "8px" }}>
                <div style={{ fontSize: "16px", marginBottom: "4px" }}>
                  {suggestion.icon}
                </div>
                <div style={{ fontWeight: 600, marginBottom: "2px" }}>
                  {suggestion.title}
                </div>
                <div style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                  {suggestion.description}
                </div>
              </div>
              <button
                onClick={() => addFromSuggestion(suggestion)}
                style={{
                  background: "var(--primary)",
                  color: "white",
                  border: "none",
                  padding: "6px 10px",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontWeight: 500,
                  width: "100%",
                }}
              >
                + Add
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Custom builder */}
      <div style={{ marginBottom: "32px" }}>
        <h3 style={{ marginBottom: "16px", fontSize: "14px", fontWeight: 600 }}>
          Create Custom Dashboard
        </h3>
        <div
          style={{
            background: "var(--bg-tertiary)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            padding: "16px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
              marginBottom: "12px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Dashboard Title
              </label>
              <input
                type="text"
                placeholder="e.g., Revenue by Client"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid var(--border)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  background: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Aggregation Type
              </label>
              <select
                value={formData.aggregationType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    aggregationType: e.target.value as
                      | "sum"
                      | "count"
                      | "avg"
                      | "min"
                      | "max",
                  })
                }
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid var(--border)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  background: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  boxSizing: "border-box",
                }}
              >
                <option value="sum">Sum</option>
                <option value="count">Count</option>
                <option value="avg">Average</option>
                <option value="min">Minimum</option>
                <option value="max">Maximum</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
              marginBottom: "12px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Metric Column (values to aggregate)
              </label>
              <select
                value={formData.metric}
                onChange={(e) =>
                  setFormData({ ...formData, metric: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid var(--border)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  background: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  boxSizing: "border-box",
                }}
              >
                <option value="">Select metric column...</option>
                {numericColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Dimension Column (group by)
              </label>
              <select
                value={formData.dimension}
                onChange={(e) =>
                  setFormData({ ...formData, dimension: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid var(--border)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  background: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  boxSizing: "border-box",
                }}
              >
                <option value="">Select dimension column...</option>
                {textColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={createCustom}
            disabled={
              !formData.title || !formData.metric || !formData.dimension
            }
            style={{
              background:
                !formData.title || !formData.metric || !formData.dimension
                  ? "var(--bg-secondary)"
                  : "var(--primary)",
              color:
                !formData.title || !formData.metric || !formData.dimension
                  ? "var(--text-muted)"
                  : "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: "4px",
              cursor:
                !formData.title || !formData.metric || !formData.dimension
                  ? "not-allowed"
                  : "pointer",
              fontSize: "12px",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Plus size={14} /> Create Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
