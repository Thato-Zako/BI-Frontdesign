import { ModelRelationship, ModelTable } from "../store/dataStore";
import DataModelGraph from "./DataModelGraph";
import { useMemo, useState } from "react";

type RelationshipCardinality =
  | "one-to-many"
  | "many-to-one"
  | "one-to-one"
  | "many-to-many";

type Props = {
  tables: ModelTable[];
  relationships: ModelRelationship[];
  onToggleTableIncluded: (tableId: string, included: boolean) => void;
  onChangeTableRole: (tableId: string, role: ModelTable["role"]) => void;
  onChangePrimaryKey: (tableId: string, primaryKey: string) => void;
  onChangeRelationship: (
    relationshipId: string,
    updates: Partial<ModelRelationship>,
  ) => void;
  onAddRelationship: () => void;
  onRemoveRelationship: (relationshipId: string) => void;
};

function getColumnsForTable(tables: ModelTable[], tableName: string): string[] {
  const table = tables.find((candidate) => candidate.name === tableName);
  if (!table) {
    return [];
  }
  return table.columns.map((column) => column.name);
}

export default function DataModelingPanel({
  tables,
  relationships,
  onToggleTableIncluded,
  onChangeTableRole,
  onChangePrimaryKey,
  onChangeRelationship,
  onAddRelationship,
  onRemoveRelationship,
}: Props) {
  const includedTables = tables.filter((table) => table.included);
  const [graphZoom, setGraphZoom] = useState(1.2);
  const [showCardinality, setShowCardinality] = useState(true);
  const [relationshipLimit, setRelationshipLimit] = useState(18);

  const maxPossibleRelationships = useMemo(() => {
    return Math.max(1, relationships.length);
  }, [relationships.length]);
  const effectiveRelationshipLimit = Math.min(
    relationshipLimit,
    maxPossibleRelationships,
  );

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">Model Map</div>
            <div className="cv-chart-sub">Visual view of tables and links.</div>
          </div>
        </div>
        <div
          style={{
            padding: "0 16px 12px",
            display: "grid",
            gridTemplateColumns: "minmax(120px,180px) minmax(160px,1fr) auto",
            gap: 10,
            alignItems: "center",
          }}
        >
          <label style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            Zoom
            <select
              value={graphZoom}
              onChange={(event) => setGraphZoom(Number(event.target.value))}
              style={{
                width: "100%",
                marginTop: 4,
                background: "var(--bg-card)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-light)",
                borderRadius: 8,
                padding: "7px 10px",
              }}
            >
              <option value={1}>Default</option>
              <option value={1.2}>Large</option>
              <option value={1.4}>XL</option>
            </select>
          </label>

          <label style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            Link density ({effectiveRelationshipLimit})
            <input
              type="range"
              min={1}
              max={Math.max(1, maxPossibleRelationships)}
              value={effectiveRelationshipLimit}
              onChange={(event) =>
                setRelationshipLimit(Number(event.target.value))
              }
              style={{ width: "100%", marginTop: 6 }}
            />
          </label>

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: "var(--text-secondary)",
              marginTop: 16,
            }}
          >
            <input
              type="checkbox"
              checked={showCardinality}
              onChange={(event) => setShowCardinality(event.target.checked)}
            />
            Show 1:N labels
          </label>
        </div>
        <div style={{ padding: "0 16px 16px" }}>
          <DataModelGraph
            tables={tables}
            relationships={relationships}
            compact={false}
            zoom={graphZoom}
            maxRelationships={effectiveRelationshipLimit}
            showCardinality={showCardinality}
          />
        </div>
      </div>

      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">1. Tables</div>
            <div className="cv-chart-sub">Pick table, role, and key.</div>
          </div>
        </div>

        <div style={{ display: "grid", gap: 12, padding: "0 16px 16px" }}>
          {tables.map((table) => (
            <div
              key={table.id}
              style={{
                border: "1px solid var(--border-light)",
                borderRadius: "var(--radius)",
                background: "var(--bg-elevated)",
                padding: 12,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(180px,1fr) 140px 200px",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    color: "var(--text-primary)",
                    fontWeight: 600,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={table.included}
                    onChange={(event) =>
                      onToggleTableIncluded(table.id, event.target.checked)
                    }
                  />
                  <span>
                    {table.name} ({table.rowCount.toLocaleString()} rows)
                  </span>
                </label>

                <label style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  Role
                  <select
                    value={table.role}
                    onChange={(event) =>
                      onChangeTableRole(
                        table.id,
                        event.target.value as ModelTable["role"],
                      )
                    }
                    style={{
                      width: "100%",
                      marginTop: 4,
                      background: "var(--bg-card)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-light)",
                      borderRadius: 8,
                      padding: "8px 10px",
                    }}
                  >
                    <option value="unknown">Unknown</option>
                    <option value="fact">Fact</option>
                    <option value="dimension">Dimension</option>
                    <option value="bridge">Bridge</option>
                  </select>
                </label>

                <label style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  Primary Key
                  <select
                    value={table.primaryKey ?? ""}
                    onChange={(event) =>
                      onChangePrimaryKey(table.id, event.target.value)
                    }
                    style={{
                      width: "100%",
                      marginTop: 4,
                      background: "var(--bg-card)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-light)",
                      borderRadius: 8,
                      padding: "8px 10px",
                    }}
                  >
                    <option value="">None selected</option>
                    {table.columns.map((column) => (
                      <option key={column.name} value={column.name}>
                        {column.name}
                        {column.isKeyCandidate ? " (key candidate)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ marginTop: 10, overflowX: "auto" }}>
                <table className="cv-table" style={{ minWidth: 640 }}>
                  <thead>
                    <tr>
                      <th>Column</th>
                      <th>Type</th>
                      <th>Unique Values</th>
                      <th>Key Candidate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.columns.map((column) => (
                      <tr key={`${table.id}-${column.name}`}>
                        <td className="cv-td-bold">{column.name}</td>
                        <td className="cv-td-muted">{column.type}</td>
                        <td className="cv-td-muted">
                          {column.uniqueCount.toLocaleString()}
                        </td>
                        <td className="cv-td-muted">
                          {column.isKeyCandidate ? "Yes" : "No"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="cv-table-card">
        <div className="cv-table-header">
          <div>
            <div className="cv-chart-title">2. Relationships</div>
            <div className="cv-chart-sub">Connect keys between tables.</div>
          </div>
          <button className="cv-btn-ghost" onClick={onAddRelationship}>
            + Add Relationship
          </button>
        </div>

        <div style={{ display: "grid", gap: 10, padding: "0 16px 16px" }}>
          {relationships.length === 0 && (
            <div
              style={{
                border: "1px dashed var(--border-light)",
                borderRadius: "var(--radius)",
                padding: 16,
                color: "var(--text-secondary)",
                fontSize: 13,
              }}
            >
              No links yet. Add one relationship.
            </div>
          )}

          {relationships.map((relationship) => {
            const fromColumns = getColumnsForTable(
              tables,
              relationship.fromTable,
            );
            const toColumns = getColumnsForTable(tables, relationship.toTable);

            return (
              <div
                key={relationship.id}
                style={{
                  border: "1px solid var(--border-light)",
                  borderRadius: "var(--radius)",
                  padding: 12,
                  background: "var(--bg-elevated)",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(5, minmax(120px, 1fr)) auto",
                    gap: 8,
                    alignItems: "end",
                  }}
                >
                  <label
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    From Table
                    <select
                      value={relationship.fromTable}
                      onChange={(event) =>
                        onChangeRelationship(relationship.id, {
                          fromTable: event.target.value,
                          fromColumn: "",
                        })
                      }
                      style={{
                        width: "100%",
                        marginTop: 4,
                        background: "var(--bg-card)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-light)",
                        borderRadius: 8,
                        padding: "8px 10px",
                      }}
                    >
                      <option value="">Select</option>
                      {tables
                        .filter((table) => table.included)
                        .map((table) => (
                          <option
                            key={`from-${relationship.id}-${table.id}`}
                            value={table.name}
                          >
                            {table.name}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    From Column
                    <select
                      value={relationship.fromColumn}
                      onChange={(event) =>
                        onChangeRelationship(relationship.id, {
                          fromColumn: event.target.value,
                        })
                      }
                      style={{
                        width: "100%",
                        marginTop: 4,
                        background: "var(--bg-card)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-light)",
                        borderRadius: 8,
                        padding: "8px 10px",
                      }}
                    >
                      <option value="">Select</option>
                      {fromColumns.map((column) => (
                        <option
                          key={`from-column-${relationship.id}-${column}`}
                          value={column}
                        >
                          {column}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    To Table
                    <select
                      value={relationship.toTable}
                      onChange={(event) =>
                        onChangeRelationship(relationship.id, {
                          toTable: event.target.value,
                          toColumn: "",
                        })
                      }
                      style={{
                        width: "100%",
                        marginTop: 4,
                        background: "var(--bg-card)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-light)",
                        borderRadius: 8,
                        padding: "8px 10px",
                      }}
                    >
                      <option value="">Select</option>
                      {tables
                        .filter((table) => table.included)
                        .map((table) => (
                          <option
                            key={`to-${relationship.id}-${table.id}`}
                            value={table.name}
                          >
                            {table.name}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    To Column
                    <select
                      value={relationship.toColumn}
                      onChange={(event) =>
                        onChangeRelationship(relationship.id, {
                          toColumn: event.target.value,
                        })
                      }
                      style={{
                        width: "100%",
                        marginTop: 4,
                        background: "var(--bg-card)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-light)",
                        borderRadius: 8,
                        padding: "8px 10px",
                      }}
                    >
                      <option value="">Select</option>
                      {toColumns.map((column) => (
                        <option
                          key={`to-column-${relationship.id}-${column}`}
                          value={column}
                        >
                          {column}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    Cardinality
                    <select
                      value={relationship.cardinality}
                      onChange={(event) =>
                        onChangeRelationship(relationship.id, {
                          cardinality: event.target
                            .value as RelationshipCardinality,
                        })
                      }
                      style={{
                        width: "100%",
                        marginTop: 4,
                        background: "var(--bg-card)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-light)",
                        borderRadius: 8,
                        padding: "8px 10px",
                      }}
                    >
                      <option value="one-to-many">1 to Many</option>
                      <option value="many-to-one">Many to 1</option>
                      <option value="one-to-one">1 to 1</option>
                      <option value="many-to-many">Many to Many</option>
                    </select>
                  </label>

                  <button
                    className="cv-btn-ghost"
                    onClick={() => onRemoveRelationship(relationship.id)}
                    style={{ height: 38 }}
                  >
                    Remove
                  </button>
                </div>

                <label
                  style={{
                    marginTop: 10,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 12,
                    color: "var(--text-secondary)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={relationship.enforceForeignKey}
                    onChange={(event) =>
                      onChangeRelationship(relationship.id, {
                        enforceForeignKey: event.target.checked,
                      })
                    }
                  />
                  Enforce as foreign key
                </label>
              </div>
            );
          })}
        </div>

        {includedTables.length > 0 && (
          <div
            style={{
              padding: "0 16px 14px",
              fontSize: 12,
              color: "var(--text-muted)",
            }}
          >
            {includedTables.length} tables active • {relationships.length} links
          </div>
        )}
      </div>
    </div>
  );
}
