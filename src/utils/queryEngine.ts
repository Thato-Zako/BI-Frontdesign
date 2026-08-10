// ─── Query Engine ──────────────────────────────────────────────────────────────
// Client-side SQL-like query engine for in-memory datasets.
// Supports: SELECT, WHERE (AND/OR), GROUP BY, HAVING, ORDER BY, LIMIT/OFFSET

export type FilterOp =
  | "="
  | "!="
  | "<"
  | ">"
  | "<="
  | ">="
  | "contains"
  | "not_contains"
  | "starts_with"
  | "ends_with"
  | "in"
  | "not_in"
  | "is_null"
  | "is_not_null";

export const FILTER_OP_LABELS: Record<FilterOp, string> = {
  "=": "equals",
  "!=": "not equals",
  "<": "less than",
  ">": "greater than",
  "<=": "less than or equal",
  ">=": "greater than or equal",
  contains: "contains",
  not_contains: "does not contain",
  starts_with: "starts with",
  ends_with: "ends with",
  in: "is one of (comma-sep)",
  not_in: "is not one of",
  is_null: "is empty",
  is_not_null: "is not empty",
};

export const NUMERIC_OPS: FilterOp[] = [
  "=",
  "!=",
  "<",
  ">",
  "<=",
  ">=",
  "in",
  "not_in",
  "is_null",
  "is_not_null",
];
export const STRING_OPS: FilterOp[] = [
  "=",
  "!=",
  "contains",
  "not_contains",
  "starts_with",
  "ends_with",
  "in",
  "not_in",
  "is_null",
  "is_not_null",
];
export const ALL_OPS: FilterOp[] = [
  "=",
  "!=",
  "<",
  ">",
  "<=",
  ">=",
  "contains",
  "not_contains",
  "starts_with",
  "ends_with",
  "in",
  "not_in",
  "is_null",
  "is_not_null",
];

export interface FilterCondition {
  id: string;
  column: string;
  operator: FilterOp;
  value: string;
  group?: number;
}

export type AggFn = "SUM" | "COUNT" | "COUNT_DISTINCT" | "AVG" | "MIN" | "MAX";

export const AGG_LABELS: Record<AggFn, string> = {
  SUM: "SUM – Total",
  COUNT: "COUNT – Row Count",
  COUNT_DISTINCT: "COUNT DISTINCT – Unique Values",
  AVG: "AVG – Average",
  MIN: "MIN – Minimum",
  MAX: "MAX – Maximum",
};

export interface Aggregation {
  id: string;
  fn: AggFn;
  column: string; // '*' for COUNT(*)
  alias: string;
}

export interface SortRule {
  id: string;
  column: string;
  direction: "asc" | "desc";
}

export interface QuerySpec {
  columns: string[]; // [] = SELECT *
  filterLogic: "AND" | "OR";
  filters: FilterCondition[];
  groupBy: string[];
  aggregations: Aggregation[];
  havingLogic: "AND" | "OR";
  having: FilterCondition[];
  orderBy: SortRule[];
  limit: number; // 0 = no limit
  offset: number;
}

export interface QueryResult {
  rows: Record<string, any>[];
  totalBeforeLimit: number;
  columns: string[];
  sql: string;
}

export function defaultQuerySpec(): QuerySpec {
  return {
    columns: [],
    filterLogic: "AND",
    filters: [],
    groupBy: [],
    aggregations: [],
    havingLogic: "AND",
    having: [],
    orderBy: [],
    limit: 0,
    offset: 0,
  };
}

function matchFilter(row: Record<string, any>, f: FilterCondition): boolean {
  const raw = row[f.column];

  if (f.operator === "is_null") return raw == null || raw === "";
  if (f.operator === "is_not_null") return raw != null && raw !== "";

  const rowStr = String(raw ?? "")
    .toLowerCase()
    .trim();
  const valStr = (f.value ?? "").toLowerCase().trim();

  switch (f.operator) {
    case "=":
      return rowStr === valStr;
    case "!=":
      return rowStr !== valStr;
    case "contains":
      return rowStr.includes(valStr);
    case "not_contains":
      return !rowStr.includes(valStr);
    case "starts_with":
      return rowStr.startsWith(valStr);
    case "ends_with":
      return rowStr.endsWith(valStr);
    case "in":
      return f.value
        .split(",")
        .map((v) => v.trim().toLowerCase())
        .includes(rowStr);
    case "not_in":
      return !f.value
        .split(",")
        .map((v) => v.trim().toLowerCase())
        .includes(rowStr);
    case "<": {
      const n = parseFloat(raw);
      return !isNaN(n) && n < parseFloat(f.value);
    }
    case ">": {
      const n = parseFloat(raw);
      return !isNaN(n) && n > parseFloat(f.value);
    }
    case "<=": {
      const n = parseFloat(raw);
      return !isNaN(n) && n <= parseFloat(f.value);
    }
    case ">=": {
      const n = parseFloat(raw);
      return !isNaN(n) && n >= parseFloat(f.value);
    }
    default:
      return true;
  }
}

function applyFilters(
  rows: Record<string, any>[],
  filters: FilterCondition[],
  logic: "AND" | "OR",
): Record<string, any>[] {
  const active = filters.filter(
    (f) =>
      f.column &&
      (f.operator === "is_null" ||
        f.operator === "is_not_null" ||
        f.value !== ""),
  );
  if (!active.length) return rows;

  const grouped = active.reduce((acc, filter) => {
    const group = filter.group ?? 1;
    if (!acc.has(group)) acc.set(group, []);
    acc.get(group)!.push(filter);
    return acc;
  }, new Map<number, FilterCondition[]>());

  return rows.filter((row) =>
    (() => {
      const groupResults = Array.from(grouped.values()).map((groupFilters) =>
        groupFilters.every((f) => matchFilter(row, f)),
      );
      return logic === "AND"
        ? groupResults.every(Boolean)
        : groupResults.some(Boolean);
    })(),
  );
}

function groupFilters(filters: FilterCondition[]): FilterCondition[][] {
  const grouped = filters.reduce((acc, filter) => {
    const group = filter.group ?? 1;
    if (!acc.has(group)) acc.set(group, []);
    acc.get(group)!.push(filter);
    return acc;
  }, new Map<number, FilterCondition[]>());

  return Array.from(grouped.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, items]) => items);
}

function computeAgg(fn: AggFn, values: any[]): number {
  if (fn === "COUNT") return values.length;
  if (fn === "COUNT_DISTINCT")
    return new Set(values.map((v) => String(v ?? ""))).size;
  const nums = values.map((v) => parseFloat(v)).filter((n) => !isNaN(n));
  if (!nums.length) return 0;
  switch (fn) {
    case "SUM":
      return nums.reduce((a, b) => a + b, 0);
    case "AVG":
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case "MIN":
      return Math.min(...nums);
    case "MAX":
      return Math.max(...nums);
    default:
      return 0;
  }
}

export function runQuery(
  allRows: Record<string, any>[],
  spec: QuerySpec,
): QueryResult {
  let rows: Record<string, any>[] = [...allRows];

  // WHERE
  rows = applyFilters(rows, spec.filters, spec.filterLogic);

  // GROUP BY + aggregations
  if (spec.groupBy.length > 0 || spec.aggregations.length > 0) {
    const groups = new Map<string, Record<string, any>[]>();
    rows.forEach((row) => {
      const key =
        spec.groupBy.length > 0
          ? spec.groupBy.map((g) => String(row[g] ?? "")).join("\x00")
          : "__all__";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    });

    rows = Array.from(groups.values()).map((groupRows) => {
      const result: Record<string, any> = {};
      spec.groupBy.forEach((g) => {
        result[g] = groupRows[0][g];
      });
      spec.aggregations.forEach((agg) => {
        const vals =
          agg.column === "*"
            ? groupRows.map(() => 1)
            : groupRows.map((r) => r[agg.column]);
        const computed = computeAgg(agg.fn, vals);
        result[agg.alias] = Math.round(computed * 10000) / 10000;
      });
      return result;
    });

    // HAVING
    rows = applyFilters(rows, spec.having, spec.havingLogic);
  }

  // ORDER BY
  if (spec.orderBy.length > 0) {
    rows = [...rows].sort((a, b) => {
      for (const s of spec.orderBy) {
        const av = a[s.column],
          bv = b[s.column];
        const an = parseFloat(av),
          bn = parseFloat(bv);
        const isNum = !isNaN(an) && !isNaN(bn);
        const cmp = isNum
          ? an - bn
          : String(av ?? "").localeCompare(String(bv ?? ""));
        if (cmp !== 0) return s.direction === "asc" ? cmp : -cmp;
      }
      return 0;
    });
  }

  // Determine output columns
  let outputColumns: string[];
  if (spec.groupBy.length > 0 || spec.aggregations.length > 0) {
    outputColumns = [...spec.groupBy, ...spec.aggregations.map((a) => a.alias)];
  } else if (spec.columns.length > 0) {
    outputColumns = spec.columns;
  } else {
    outputColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
  }

  const totalBeforeLimit = rows.length;

  // OFFSET
  if (spec.offset > 0) rows = rows.slice(spec.offset);

  // LIMIT
  if (spec.limit > 0) rows = rows.slice(0, spec.limit);

  // SELECT (project columns — only when no groupby/agg)
  if (
    spec.columns.length > 0 &&
    spec.groupBy.length === 0 &&
    spec.aggregations.length === 0
  ) {
    rows = rows.map((r) =>
      spec.columns.reduce((acc: Record<string, any>, col) => {
        acc[col] = r[col];
        return acc;
      }, {}),
    );
  }

  return {
    rows,
    totalBeforeLimit,
    columns: outputColumns,
    sql: buildSql(spec, totalBeforeLimit),
  };
}

function formatCondition(f: FilterCondition): string {
  switch (f.operator) {
    case "is_null":
      return `${f.column} IS NULL`;
    case "is_not_null":
      return `${f.column} IS NOT NULL`;
    case "contains":
      return `${f.column} LIKE '%${f.value}%'`;
    case "not_contains":
      return `${f.column} NOT LIKE '%${f.value}%'`;
    case "starts_with":
      return `${f.column} LIKE '${f.value}%'`;
    case "ends_with":
      return `${f.column} LIKE '%${f.value}'`;
    case "in":
      return `${f.column} IN (${f.value
        .split(",")
        .map((v) => `'${v.trim()}'`)
        .join(", ")})`;
    case "not_in":
      return `${f.column} NOT IN (${f.value
        .split(",")
        .map((v) => `'${v.trim()}'`)
        .join(", ")})`;
    default:
      return `${f.column} ${f.operator} '${f.value}'`;
  }
}

export function buildSql(spec: QuerySpec, total?: number): string {
  const lines: string[] = [];

  // SELECT
  const selectParts: string[] = [];
  if (spec.groupBy.length > 0 || spec.aggregations.length > 0) {
    spec.groupBy.forEach((g) => selectParts.push(`  ${g}`));
    spec.aggregations.forEach((a) =>
      selectParts.push(`  ${a.fn}(${a.column}) AS "${a.alias}"`),
    );
  } else if (spec.columns.length > 0) {
    spec.columns.forEach((c) => selectParts.push(`  ${c}`));
  } else {
    selectParts.push("  *");
  }
  lines.push(`SELECT\n${selectParts.join(",\n")}`);
  lines.push("FROM data");

  // WHERE
  const activeFilters = spec.filters.filter(
    (f) =>
      f.column &&
      (f.operator === "is_null" ||
        f.operator === "is_not_null" ||
        f.value !== ""),
  );
  if (activeFilters.length > 0) {
    const groups = groupFilters(activeFilters);
    const groupedConditions = groups.map((filters) => {
      const conditions = filters.map((f) => formatCondition(f));
      if (conditions.length === 1) return conditions[0];
      return `(${conditions.join(" AND ")})`;
    });
    const indent = `\n  ${spec.filterLogic} `;
    lines.push(`WHERE\n  ${groupedConditions.join(indent)}`);
  }

  if (spec.groupBy.length > 0) {
    lines.push(`GROUP BY ${spec.groupBy.join(", ")}`);
  }

  const activeHaving = spec.having.filter(
    (f) =>
      f.column &&
      (f.operator === "is_null" ||
        f.operator === "is_not_null" ||
        f.value !== ""),
  );
  if (activeHaving.length > 0) {
    const conditions = activeHaving.map((f) => `  ${formatCondition(f)}`);
    lines.push(`HAVING\n${conditions.join(`\n  ${spec.havingLogic} `)}`);
  }

  if (spec.orderBy.length > 0) {
    lines.push(
      `ORDER BY ${spec.orderBy.map((s) => `${s.column} ${s.direction.toUpperCase()}`).join(", ")}`,
    );
  }

  if (spec.limit > 0) {
    lines.push(`LIMIT ${spec.limit}`);
    if (spec.offset > 0) lines.push(`OFFSET ${spec.offset}`);
  }

  if (total !== undefined) {
    lines.push(`\n-- Result: ${total.toLocaleString()} rows`);
  }

  return lines.join("\n");
}

/** Count how many active filters/rules a query tab has */
export function queryTabBadge(spec: QuerySpec): Record<string, number> {
  const active = (arr: FilterCondition[]) =>
    arr.filter(
      (f) =>
        f.column &&
        (f.operator === "is_null" ||
          f.operator === "is_not_null" ||
          f.value !== ""),
    ).length;
  return {
    select: spec.columns.length,
    where: active(spec.filters),
    groupby: spec.groupBy.length + spec.aggregations.length,
    having: active(spec.having),
    orderby: spec.orderBy.length,
    limit: spec.limit > 0 ? 1 : 0,
  };
}
