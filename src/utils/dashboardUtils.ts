/**
 * Dashboard aggregation and filtering utilities
 */

export interface DashboardAggregation {
  metric: string;
  dimension: string;
  aggregationType?: "sum" | "count" | "avg" | "min" | "max";
  filters?: Record<string, string[]>;
}

export interface AggregatedData {
  labels: string[];
  values: number[];
  raw: Record<string, { value: number; count: number }>;
}

/**
 * Apply filters to rows
 */
export function filterRows(
  rows: Record<string, any>[],
  filters?: Record<string, string[]>,
): Record<string, any>[] {
  if (!filters || Object.keys(filters).length === 0) {
    return rows;
  }

  return rows.filter((row) => {
    return Object.entries(filters).every(([column, values]) => {
      if (!values || values.length === 0) return true;
      const rowValue = String(row[column] || "");
      return values.some((v) => rowValue.includes(v) || v === rowValue);
    });
  });
}

/**
 * Get unique values for a column
 */
export function getUniqueValues(
  rows: Record<string, any>[],
  column: string,
): string[] {
  const values = rows
    .map((r) => String(r[column] || ""))
    .filter((v) => v)
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort();
  return values;
}

/**
 * Check if a column is numeric
 */
function isNumeric(value: any): boolean {
  if (value === null || value === undefined || value === "") return false;
  const num = parseFloat(String(value));
  return !isNaN(num) && isFinite(num);
}

/**
 * Aggregate data by dimension with metric calculation
 */
export function aggregateData(
  rows: Record<string, any>[],
  config: DashboardAggregation,
): AggregatedData {
  const filtered = filterRows(rows, config.filters);
  const aggregationType = config.aggregationType || "sum";

  const grouped: Record<
    string,
    { sum: number; count: number; values: number[] }
  > = {};

  filtered.forEach((row) => {
    const dimensionValue = String(row[config.dimension] || "Unknown");
    const metricValue = row[config.metric];

    if (!grouped[dimensionValue]) {
      grouped[dimensionValue] = { sum: 0, count: 0, values: [] };
    }

    if (isNumeric(metricValue)) {
      const num = parseFloat(String(metricValue));
      grouped[dimensionValue].sum += num;
      grouped[dimensionValue].values.push(num);
    }

    grouped[dimensionValue].count += 1;
  });

  // Calculate final values based on aggregation type
  const raw: Record<string, { value: number; count: number }> = {};
  Object.entries(grouped).forEach(([key, data]) => {
    let value = 0;
    switch (aggregationType) {
      case "sum":
        value = data.sum;
        break;
      case "count":
        value = data.count;
        break;
      case "avg":
        value = data.values.length > 0 ? data.sum / data.values.length : 0;
        break;
      case "min":
        value = data.values.length > 0 ? Math.min(...data.values) : 0;
        break;
      case "max":
        value = data.values.length > 0 ? Math.max(...data.values) : 0;
        break;
    }
    raw[key] = { value: Math.round(value * 100) / 100, count: data.count };
  });

  const labels = Object.keys(raw).sort();
  const values = labels.map((label) => raw[label].value);

  return { labels, values, raw };
}

/**
 * Get statistics for a numeric column
 */
export function getColumnStats(
  rows: Record<string, any>[],
  column: string,
): { sum: number; avg: number; min: number; max: number; count: number } {
  const values = rows
    .map((r) => r[column])
    .filter(isNumeric)
    .map((v) => parseFloat(String(v)));

  if (values.length === 0) {
    return { sum: 0, avg: 0, min: 0, max: 0, count: 0 };
  }

  return {
    sum: Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100,
    avg:
      Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) /
      100,
    min: Math.round(Math.min(...values) * 100) / 100,
    max: Math.round(Math.max(...values) * 100) / 100,
    count: values.length,
  };
}

/**
 * Format large numbers with K/M suffix
 */
export function formatNumber(value: number): string {
  if (value >= 1000000) {
    return (value / 1000000).toFixed(1) + "M";
  }
  if (value >= 1000) {
    return (value / 1000).toFixed(1) + "K";
  }
  return value.toFixed(0);
}
