type TableRole = "fact" | "dimension" | "bridge" | "unknown";

type GraphTable = {
  name: string;
  role: TableRole;
  primaryKey?: string;
  included?: boolean;
};

type GraphRelationship = {
  id?: string;
  fromTable: string;
  fromColumn?: string;
  toTable: string;
  toColumn?: string;
  cardinality?: "one-to-many" | "many-to-one" | "one-to-one" | "many-to-many";
};

type Props = {
  tables: GraphTable[];
  relationships: GraphRelationship[];
  compact?: boolean;
  maxTables?: number;
  maxRelationships?: number;
  showCardinality?: boolean;
  zoom?: number;
};

const ROLE_COLOR: Record<TableRole, string> = {
  fact: "#00d4a8",
  dimension: "#4a9eff",
  bridge: "#f5a623",
  unknown: "#8892a4",
};

function shortCardinality(value?: GraphRelationship["cardinality"]) {
  if (value === "one-to-many") return "1:N";
  if (value === "many-to-one") return "N:1";
  if (value === "one-to-one") return "1:1";
  if (value === "many-to-many") return "N:N";
  return "";
}

export default function DataModelGraph({
  tables,
  relationships,
  compact = false,
  maxTables = 8,
  maxRelationships = 18,
  showCardinality = true,
  zoom = 1,
}: Props) {
  const safeZoom = Math.max(0.75, Math.min(1.6, zoom));

  const visibleTables = tables
    .filter((table) => table.included !== false)
    .slice(0, Math.max(1, maxTables));

  if (visibleTables.length === 0) {
    return (
      <div
        style={{
          border: "1px dashed var(--border-light)",
          borderRadius: "var(--radius)",
          padding: 14,
          color: "var(--text-secondary)",
          fontSize: 12,
          background: "var(--bg-elevated)",
        }}
      >
        No tables selected yet.
      </div>
    );
  }

  const cols = Math.min(
    compact ? 2 : 3,
    Math.max(1, Math.ceil(Math.sqrt(visibleTables.length))),
  );
  const rows = Math.ceil(visibleTables.length / cols);
  const cardW = (compact ? 190 : 220) * safeZoom;
  const cardH = (compact ? 74 : 92) * safeZoom;
  const gapX = (compact ? 36 : 48) * safeZoom;
  const gapY = (compact ? 28 : 40) * safeZoom;
  const pad = 18;

  const contentW = cols * cardW + (cols - 1) * gapX;
  const contentH = rows * cardH + (rows - 1) * gapY;
  const width = Math.max(contentW + pad * 2, compact ? 560 : 760);
  const height = Math.max(contentH + pad * 2, compact ? 220 : 320);

  const offsetX = Math.max(0, (width - contentW) / 2 - pad);
  const offsetY = Math.max(0, (height - contentH) / 2 - pad);

  const positions = visibleTables.map((table, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      table,
      x: pad + offsetX + col * (cardW + gapX),
      y: pad + offsetY + row * (cardH + gapY),
      cx: pad + offsetX + col * (cardW + gapX) + cardW / 2,
      cy: pad + offsetY + row * (cardH + gapY) + cardH / 2,
    };
  });

  const centerByName = new Map(positions.map((pos) => [pos.table.name, pos]));
  const visibleRelationships = relationships
    .filter(
      (relationship) =>
        centerByName.has(relationship.fromTable) &&
        centerByName.has(relationship.toTable),
    )
    .slice(0, Math.max(1, maxRelationships));

  const canvasStyle = {
    minWidth: width,
    width,
    height,
    display: "block",
  } as const;

  return (
    <div
      style={{
        border: "1px solid var(--border-light)",
        borderRadius: "var(--radius)",
        background:
          "linear-gradient(180deg, rgba(74,158,255,0.08), rgba(0,212,168,0.03))",
        padding: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 10,
          fontSize: 11,
          color: "var(--text-muted)",
        }}
      >
        <span>{visibleTables.length} tables</span>
        <span>|</span>
        <span>{visibleRelationships.length} links</span>
      </div>

      {visibleRelationships.length === 0 && visibleTables.length > 0 && (
        <div
          style={{
            marginBottom: 10,
            fontSize: 11,
            color: "var(--text-muted)",
          }}
        >
          No relationships detected yet. Add relationships in the modeling step.
        </div>
      )}

      <div style={{ overflowX: "auto", paddingBottom: 2 }}>
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={canvasStyle}
        >
          <defs>
            <marker
              id="model-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L8,4 L0,8 z" fill="rgba(255,255,255,0.6)" />
            </marker>
          </defs>

          {visibleRelationships.map((relationship, index) => {
            const from = centerByName.get(relationship.fromTable);
            const to = centerByName.get(relationship.toTable);
            if (!from || !to) {
              return null;
            }

            const dx = to.cx - from.cx;
            const dy = to.cy - from.cy;
            const length = Math.sqrt(dx * dx + dy * dy) || 1;
            const ux = dx / length;
            const uy = dy / length;

            const startX = from.cx + ux * (cardW / 2 - 12);
            const startY = from.cy + uy * (cardH / 2 - 8);
            const endX = to.cx - ux * (cardW / 2 - 12);
            const endY = to.cy - uy * (cardH / 2 - 8);

            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;
            const cardText = shortCardinality(relationship.cardinality);

            return (
              <g key={`${relationship.id || "r"}-${index}`}>
                <line
                  x1={startX}
                  y1={startY}
                  x2={endX}
                  y2={endY}
                  stroke="rgba(255,255,255,0.5)"
                  strokeWidth="1.5"
                  markerEnd="url(#model-arrow)"
                />
                {showCardinality && cardText && (
                  <g>
                    <rect
                      x={midX - 12}
                      y={midY - 8}
                      width="24"
                      height="16"
                      rx="4"
                      fill="rgba(8,12,20,0.8)"
                      stroke="rgba(255,255,255,0.18)"
                    />
                    <text
                      x={midX}
                      y={midY + 4}
                      textAnchor="middle"
                      fontSize="8"
                      fill="rgba(240,244,255,0.95)"
                    >
                      {cardText}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {positions.map((pos) => {
            const roleColor = ROLE_COLOR[pos.table.role] || ROLE_COLOR.unknown;
            return (
              <g key={pos.table.name}>
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={cardW}
                  height={cardH}
                  rx="10"
                  fill="rgba(11,17,32,0.95)"
                  stroke="rgba(255,255,255,0.18)"
                />
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={cardW}
                  height="4"
                  rx="10"
                  fill={roleColor}
                />
                <text
                  x={pos.x + 10}
                  y={pos.y + 24}
                  fontSize={compact ? "12" : "13"}
                  fontWeight="700"
                  fill="rgba(240,244,255,0.95)"
                >
                  {pos.table.name.slice(0, compact ? 20 : 24)}
                </text>
                {!compact && (
                  <text
                    x={pos.x + 10}
                    y={pos.y + 45}
                    fontSize="10"
                    fill="rgba(137,146,164,0.95)"
                  >
                    {pos.table.role.toUpperCase()}
                  </text>
                )}
                {pos.table.primaryKey && (
                  <text
                    x={pos.x + 10}
                    y={pos.y + (compact ? 52 : 66)}
                    fontSize="10"
                    fill="rgba(74,158,255,0.95)"
                  >
                    PK: {pos.table.primaryKey.slice(0, compact ? 16 : 20)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
