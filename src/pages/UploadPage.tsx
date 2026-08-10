import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ArrowRight,
  BarChart3,
  LineChart,
  CirclePlus,
} from "lucide-react";
import { api } from "../services/api";
import {
  useDataStore,
  DashboardSuggestion,
  DataModelDraft,
  ModelRelationship,
  ModelTable,
} from "../store/dataStore";
import DataModelingPanel from "../components/DataModelingPanel";
import DataModelGraph from "../components/DataModelGraph";

const FORMAT_LABELS: Record<
  string,
  { name: string; color: string; bg: string }
> = {
  xero: { name: "Xero", color: "#00B4E3", bg: "rgba(0,180,227,0.1)" },
  sage: { name: "Sage", color: "#00D97E", bg: "rgba(0,217,126,0.1)" },
  quickbooks: {
    name: "QuickBooks",
    color: "#2CA01C",
    bg: "rgba(44,160,28,0.1)",
  },
  pastel: { name: "Pastel", color: "#F5A623", bg: "rgba(245,166,35,0.1)" },
  generic: {
    name: "Generic CSV",
    color: "#7C6CF8",
    bg: "rgba(124,108,248,0.1)",
  },
};

const SA_FORMATS = [
  {
    key: "xero",
    name: "Xero",
    hint: "Export: Accounting → Reports → Account Transactions → Export CSV",
  },
  {
    key: "sage",
    name: "Sage Business Cloud",
    hint: "Export: Reports → Customer/Supplier → Export to CSV",
  },
  {
    key: "quickbooks",
    name: "QuickBooks",
    hint: "Export: Reports → Transaction List → Export → CSV",
  },
  {
    key: "pastel",
    name: "Pastel",
    hint: "Export: Reports → General Ledger → Export CSV",
  },
  {
    key: "generic",
    name: "Generic / Excel template",
    hint: "Use our template or any CSV with: Date, Client, Amount, Type, Status columns",
  },
];

function enrichSuggestions(suggestions: any[]): DashboardSuggestion[] {
  return suggestions.map((suggestion, index) => ({
    ...suggestion,
    chartType:
      suggestion.dimension?.toLowerCase().includes("date") ||
      suggestion.dimension?.toLowerCase().includes("time") ||
      suggestion.dimension?.toLowerCase().includes("month") ||
      suggestion.dimension?.toLowerCase().includes("year") ||
      suggestion.title?.toLowerCase().includes("trend") ||
      suggestion.title?.toLowerCase().includes("over time")
        ? "line"
        : index % 2 === 0
          ? "bar"
          : "line",
  }));
}

function suggestionIcon(metric: string, dimension: string) {
  const d = dimension.toLowerCase();
  const m = metric.toLowerCase();
  if (d.includes("date") || d.includes("month") || d.includes("time")) {
    return <LineChart size={16} color="#4a9eff" />;
  }
  if (m.includes("amount") || m.includes("revenue") || m.includes("profit")) {
    return <BarChart3 size={16} color="#22c55e" />;
  }
  return <BarChart3 size={16} color="#00d4a8" />;
}

type PreviewData = {
  format: string;
  filename: string;
  row_count: number;
  parsed_count: number;
  summary: {
    row_count: number;
    column_count: number;
    numeric_columns: number;
    date_columns: number;
    text_columns: number;
    sample_columns: string[];
  };
  preview: any[];
  all_rows: any[];
  columns?: Array<{
    name: string;
    type: string;
    samples: string[];
    unique_count: number;
  }>;
  table_types?: any[];
  sheets?: Array<{
    sheet_name: string;
    type: string;
    format: string;
    headers: string[];
    rows: number;
    pivot_count: number;
    table_count: number;
    columns?: Array<{
      name: string;
      type: string;
      samples: string[];
      unique_count: number;
    }>;
    all_rows?: Record<string, any>[];
    raw_preview: Record<string, any>[];
  }>;
  table_headers?: string[];
  categories?: Array<{ name: string; samples: string[] }>;
  validation?: {
    stage: string;
    status: "passed" | "warning" | "blocked";
    quality_score: number;
    parse_fidelity_pct: number;
    blockers: Array<{
      code: string;
      message: string;
      column?: string;
      threshold?: number;
      actual?: number;
      headers?: string[];
    }>;
    warnings: Array<{
      code: string;
      message: string;
      column?: string;
      null_ratio?: number;
      ratio?: number;
      missing?: string[];
    }>;
  };
};

type Step = "upload" | "preview" | "modeling" | "success";

const KEY_NAME_HINTS = ["id", "code", "number", "key", "ref"];

function isKeyCandidate(
  columnName: string,
  uniqueCount: number,
  rowCount: number,
) {
  const lowered = columnName.toLowerCase();
  const nameSuggestsKey = KEY_NAME_HINTS.some((hint) => lowered.includes(hint));
  const uniquenessRatio = rowCount > 0 ? uniqueCount / rowCount : 0;
  return nameSuggestsKey || uniquenessRatio >= 0.95;
}

function inferTableRole(
  columns: Array<{ type: string; unique_count: number }>,
  rowCount: number,
): ModelTable["role"] {
  const numericCount = columns.filter(
    (column) => column.type === "number",
  ).length;
  const highCardinalityText = columns.filter(
    (column) =>
      column.type === "string" &&
      rowCount > 0 &&
      (column.unique_count || 0) / rowCount > 0.8,
  ).length;

  if (numericCount >= 2) {
    return "fact";
  }
  if (numericCount <= 1 && highCardinalityText === 0) {
    return "dimension";
  }
  return "unknown";
}

function inferCardinality(
  fromUniqueCount: number,
  fromRowCount: number,
  toUniqueCount: number,
  toRowCount: number,
): ModelRelationship["cardinality"] {
  const fromMostlyUnique =
    fromRowCount > 0 && fromUniqueCount / fromRowCount > 0.95;
  const toMostlyUnique = toRowCount > 0 && toUniqueCount / toRowCount > 0.95;

  if (fromMostlyUnique && toMostlyUnique) {
    return "one-to-one";
  }
  if (fromMostlyUnique && !toMostlyUnique) {
    return "one-to-many";
  }
  if (!fromMostlyUnique && toMostlyUnique) {
    return "many-to-one";
  }
  return "many-to-many";
}

function buildInitialModelDraft(preview: PreviewData): DataModelDraft {
  const sourceSheets =
    preview.sheets && preview.sheets.length > 0
      ? preview.sheets
      : [
          {
            sheet_name: "Data",
            type: "Raw Data",
            format: preview.format,
            headers: preview.table_headers ?? [],
            rows: preview.row_count,
            pivot_count: 0,
            table_count: 0,
            columns: preview.columns,
            all_rows: preview.all_rows,
            raw_preview: preview.preview,
          },
        ];

  const tables: ModelTable[] = sourceSheets.map((sheet, index) => {
    const rowCount =
      sheet.rows || sheet.all_rows?.length || sheet.raw_preview.length || 0;
    const columns = (sheet.columns ?? []).map((column) => ({
      name: column.name,
      type: column.type,
      uniqueCount: column.unique_count || 0,
      samples: column.samples || [],
      isKeyCandidate: isKeyCandidate(
        column.name,
        column.unique_count || 0,
        rowCount,
      ),
    }));

    const primaryKeyColumn = columns.find(
      (column) => column.isKeyCandidate,
    )?.name;

    return {
      id: `table-${index}`,
      name: sheet.sheet_name || `Table ${index + 1}`,
      sourceSheetIndex: index,
      rowCount,
      included: true,
      role: inferTableRole(sheet.columns ?? [], rowCount),
      primaryKey: primaryKeyColumn,
      columns,
    };
  });

  const relationships: ModelRelationship[] = [];
  for (let i = 0; i < tables.length; i += 1) {
    for (let j = i + 1; j < tables.length; j += 1) {
      const left = tables[i];
      const right = tables[j];

      const leftColumnsByName = new Map(
        left.columns.map((column) => [column.name.toLowerCase(), column]),
      );
      const rightColumnsByName = new Map(
        right.columns.map((column) => [column.name.toLowerCase(), column]),
      );

      const matchingColumn = left.columns.find((column) =>
        rightColumnsByName.has(column.name.toLowerCase()),
      );

      const leftFkPatternMatch = left.columns.find(
        (column) =>
          column.name.toLowerCase() === `${right.name.toLowerCase()}_id`,
      );
      const rightFkPatternMatch = right.columns.find(
        (column) =>
          column.name.toLowerCase() === `${left.name.toLowerCase()}_id`,
      );

      const chosenLeftColumn = leftFkPatternMatch?.name || matchingColumn?.name;
      const chosenRightColumn =
        rightFkPatternMatch?.name ||
        (matchingColumn ? matchingColumn.name : undefined);

      if (!chosenLeftColumn || !chosenRightColumn) {
        continue;
      }

      const leftColumnMeta = leftColumnsByName.get(
        chosenLeftColumn.toLowerCase(),
      );
      const rightColumnMeta = rightColumnsByName.get(
        chosenRightColumn.toLowerCase(),
      );

      relationships.push({
        id: `rel-${left.id}-${right.id}`,
        fromTable: left.name,
        fromColumn: chosenLeftColumn,
        toTable: right.name,
        toColumn: chosenRightColumn,
        cardinality: inferCardinality(
          leftColumnMeta?.uniqueCount || 0,
          left.rowCount,
          rightColumnMeta?.uniqueCount || 0,
          right.rowCount,
        ),
        enforceForeignKey: true,
      });
    }
  }

  return {
    tables,
    relationships,
    updatedAt: new Date().toISOString(),
  };
}

function getUploadErrorInfo(err: any): {
  message: string;
  debug?: string | null;
} {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") {
    return { message: detail };
  }
  if (detail && typeof detail === "object") {
    return {
      message: detail.message || "Upload request failed.",
      debug: detail.debug || null,
    };
  }
  return {
    message: "Upload request failed. Please try again.",
    debug: null,
  };
}

export default function UploadPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("upload");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [debug, setDebug] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [successData, setSuccessData] = useState<any>(null);
  const [modelDraft, setModelDraft] = useState<DataModelDraft | null>(null);
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [editedSheets, setEditedSheets] = useState<Record<number, any[]>>({});
  const [editedRows, setEditedRows] = useState<any[]>([]);

  const {
    setUploadedData,
    setModelDraft: setStoredModelDraft,
    clearModelDraft,
    clearData,
    hasRealData,
    addCustomDashboard,
    removeCustomDashboard,
    customDashboards,
  } = useDataStore((state) => ({
    setUploadedData: state.setUploadedData,
    setModelDraft: state.setModelDraft,
    clearModelDraft: state.clearModelDraft,
    clearData: state.clearData,
    hasRealData: state.hasRealData,
    addCustomDashboard: state.addCustomDashboard,
    removeCustomDashboard: state.removeCustomDashboard,
    customDashboards: state.customDashboards,
  }));

  const fileRef = useRef<HTMLInputElement>(null);

  const clearFileInput = () => {
    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  useEffect(() => {
    if (previewData) {
      setActiveSheetIndex(0);
      setSelectedCategories(
        previewData.categories?.map((category) => category.name) ?? [],
      );
      setEditedSheets(
        Object.fromEntries(
          (previewData.sheets ?? []).map((sheet, index) => [
            index,
            (sheet.all_rows ?? sheet.raw_preview ?? []).map((row: any) => ({
              ...row,
            })),
          ]),
        ),
      );
      setEditedRows(previewData.all_rows.map((row) => ({ ...row })));
      setModelDraft(buildInitialModelDraft(previewData));
    }
  }, [previewData]);

  const updateSheetCell = (
    sheetIndex: number,
    rowIndex: number,
    header: string,
    value: string,
  ) => {
    setEditedSheets((current) => {
      const sheet = current[sheetIndex] ?? [];
      const updated = sheet.map((row, idx) =>
        idx === rowIndex ? { ...row, [header]: value } : row,
      );
      return { ...current, [sheetIndex]: updated };
    });
  };

  const updateRowCell = (rowIndex: number, field: string, value: string) => {
    setEditedRows((current) =>
      current.map((row, idx) =>
        idx === rowIndex ? { ...row, [field]: value } : row,
      ),
    );
  };

  const uploadFile = async (file: File) => {
    const validExtensions = [".csv", ".xlsx", ".xls"];
    const isValidFile = validExtensions.some((ext) =>
      file.name.toLowerCase().endsWith(ext),
    );

    if (!isValidFile) {
      setError(
        "Please upload a CSV or Excel file. Export from your accounting software as CSV or XLSX.",
      );
      return;
    }

    setLoading(true);
    setError("");
    setDebug(null);

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api.post("/upload/preview", form);
      setPreviewData(res.data);
      setStep("preview");
    } catch (err: any) {
      const { message, debug: parsedDebug } = getUploadErrorInfo(err);
      setError(
        message ||
          "Failed to parse file. Please check the format and try again.",
      );
      setDebug(parsedDebug || null);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  };

  const goToModeling = () => {
    if (!previewData) {
      return;
    }
    if ((previewData.validation?.blockers?.length || 0) > 0) {
      setError(
        "Import is blocked by quality validation. Resolve blockers before continuing.",
      );
      return;
    }

    const refreshedDraft = buildInitialModelDraft({
      ...previewData,
      sheets: previewData.sheets?.map((sheet, index) => ({
        ...sheet,
        all_rows: editedSheets[index] ?? sheet.all_rows ?? sheet.raw_preview,
      })),
    });
    setModelDraft(refreshedDraft);
    setStoredModelDraft(refreshedDraft);
    setError("");
    setDebug(null);
    setStep("modeling");
  };

  const handleConfirm = async () => {
    if (!previewData || !modelDraft) return;

    const includedTables = modelDraft.tables.filter((table) => table.included);
    if (includedTables.length === 0) {
      setError("Select at least one table to include before importing.");
      return;
    }

    const factTable =
      includedTables.find((table) => table.role === "fact") ||
      includedTables[0];
    const factRows =
      editedSheets[factTable.sourceSheetIndex] ||
      previewData.sheets?.[factTable.sourceSheetIndex]?.all_rows ||
      previewData.sheets?.[factTable.sourceSheetIndex]?.raw_preview ||
      previewData.all_rows;

    const selectedHeaders = factTable.columns.map((column) => column.name);

    setConfirming(true);
    try {
      const res = await api.post("/upload/confirm", {
        rows: factRows,
        all_tables: modelDraft.tables,
        relationships: modelDraft.relationships,
        table_types: previewData.table_types,
        table_headers: selectedHeaders,
        selected_categories: selectedCategories,
        columns: factTable.columns.map((column) => ({
          name: column.name,
          type: column.type,
          samples: column.samples,
          unique_count: column.uniqueCount,
        })),
        required_fields: ["date", "amount"],
        model_draft: modelDraft,
      });

      const enrichedSuggestions = enrichSuggestions(
        res.data.suggested_dashboards || [],
      );
      setSuccessData({
        ...res.data,
        suggested_dashboards: enrichedSuggestions,
      });

      if (res.data?.all_rows && res.data?.summary) {
        const modeledTables = modelDraft.tables
          .filter((table) => table.included)
          .map((table) => {
            const tableRows =
              editedSheets[table.sourceSheetIndex] ||
              previewData.sheets?.[table.sourceSheetIndex]?.all_rows ||
              previewData.sheets?.[table.sourceSheetIndex]?.raw_preview ||
              [];

            return {
              name: table.name,
              role: table.role,
              primaryKey: table.primaryKey,
              headers: table.columns.map((column) => column.name),
              rows: tableRows,
            };
          });

        setStoredModelDraft(modelDraft);
        setUploadedData(
          {
            ...previewData,
            ...res.data,
            all_rows: res.data.all_rows,
            summary: res.data.summary,
            model_draft: modelDraft,
            modeled_tables: modeledTables,
            model_relationships: modelDraft.relationships,
          },
          res.data.selected_categories || [],
          enrichedSuggestions,
        );
      }
      setStep("success");
    } catch (err: any) {
      const { message, debug: parsedDebug } = getUploadErrorInfo(err);
      setError(message || "Failed to save data. Please try again.");
      setDebug(parsedDebug || null);
    } finally {
      setConfirming(false);
    }
  };

  const reset = () => {
    setStep("upload");
    setPreviewData(null);
    setSuccessData(null);
    setActiveSheetIndex(0);
    setSelectedCategories([]);
    setEditedSheets({});
    setEditedRows([]);
    setModelDraft(null);
    clearModelDraft();
    setError("");
    setDebug(null);
    clearFileInput();
  };

  const updateTable = (tableId: string, updates: Partial<ModelTable>) => {
    setModelDraft((current) => {
      if (!current) return current;
      const next = {
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId ? { ...table, ...updates } : table,
        ),
        updatedAt: new Date().toISOString(),
      };
      setStoredModelDraft(next);
      return next;
    });
  };

  const updateRelationship = (
    relationshipId: string,
    updates: Partial<ModelRelationship>,
  ) => {
    setModelDraft((current) => {
      if (!current) return current;
      const next = {
        ...current,
        relationships: current.relationships.map((relationship) =>
          relationship.id === relationshipId
            ? { ...relationship, ...updates }
            : relationship,
        ),
        updatedAt: new Date().toISOString(),
      };
      setStoredModelDraft(next);
      return next;
    });
  };

  const addRelationship = () => {
    setModelDraft((current) => {
      if (!current) return current;
      const includedTables = current.tables.filter((table) => table.included);
      const fromTable = includedTables[0];
      const toTable = includedTables[1] || includedTables[0];
      const newRelationship: ModelRelationship = {
        id: `rel-${Date.now()}`,
        fromTable: fromTable?.name || "",
        fromColumn: fromTable?.columns[0]?.name || "",
        toTable: toTable?.name || "",
        toColumn: toTable?.columns[0]?.name || "",
        cardinality: "one-to-many",
        enforceForeignKey: true,
      };

      const next = {
        ...current,
        relationships: [...current.relationships, newRelationship],
        updatedAt: new Date().toISOString(),
      };
      setStoredModelDraft(next);
      return next;
    });
  };

  const removeRelationshipById = (relationshipId: string) => {
    setModelDraft((current) => {
      if (!current) return current;
      const next = {
        ...current,
        relationships: current.relationships.filter(
          (relationship) => relationship.id !== relationshipId,
        ),
        updatedAt: new Date().toISOString(),
      };
      setStoredModelDraft(next);
      return next;
    });
  };

  const toggleCategory = (category: string) => {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  };

  const activeSheet = previewData?.sheets?.[activeSheetIndex] ?? null;
  const activeSheetPreview =
    activeSheetIndex in editedSheets
      ? editedSheets[activeSheetIndex].slice(0, 10)
      : (activeSheet?.raw_preview ?? []);
  const fmt = previewData ? FORMAT_LABELS[previewData.format] : null;
  const qualityGate = previewData?.validation;
  const hasQualityBlockers = (qualityGate?.blockers?.length || 0) > 0;
  const hasQualityWarnings = (qualityGate?.warnings?.length || 0) > 0;
  const quickModelDraft = previewData
    ? buildInitialModelDraft({
        ...previewData,
        sheets: previewData.sheets?.map((sheet, index) => ({
          ...sheet,
          all_rows: editedSheets[index] ?? sheet.all_rows ?? sheet.raw_preview,
        })),
      })
    : null;

  if (step === "upload")
    return (
      <div className="cv-content">
        {hasRealData && (
          <div
            style={{
              background: "rgba(245,158,11,0.1)",
              border: "1px solid rgba(245,158,11,0.25)",
              borderRadius: "var(--radius)",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div style={{ color: "var(--text-secondary)", fontSize: 13 }}>
              A dataset is already loaded. Clear it first if you want to build a
              completely new dashboard set.
            </div>
            <button
              type="button"
              onClick={() => {
                const confirmed = window.confirm(
                  "Remove current dataset and dashboards before importing a new one?",
                );
                if (!confirmed) return;
                clearData();
                setPreviewData(null);
                setSuccessData(null);
                setEditedSheets({});
                setEditedRows([]);
                setModelDraft(null);
                clearModelDraft();
                clearFileInput();
              }}
              style={{
                border: "1px solid rgba(239,68,68,0.4)",
                background: "rgba(239,68,68,0.12)",
                color: "#EF4444",
                borderRadius: 8,
                padding: "8px 12px",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Remove Existing Data
            </button>
          </div>
        )}

        <div
          className="cv-kpi-grid"
          style={{ gridTemplateColumns: "repeat(5, 1fr)" }}
        >
          {SA_FORMATS.map((f) => {
            const style = FORMAT_LABELS[f.key];
            return (
              <div
                key={f.key}
                style={{
                  background: "var(--bg-elevated)",
                  border: `1px solid ${style.color}30`,
                  borderRadius: "var(--radius)",
                  padding: 16,
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: style.bg,
                    border: `1px solid ${style.color}40`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: style.color,
                    }}
                  >
                    {f.key === "generic" ? "CSV" : f.name.slice(0, 1)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginBottom: 4,
                  }}
                >
                  {f.name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-muted)",
                    lineHeight: 1.4,
                  }}
                >
                  {f.hint}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="cv-chart-card"
          style={{
            border: `2px dashed ${dragging ? "var(--teal)" : "var(--border-light)"}`,
            background: dragging ? "rgba(0,229,204,0.04)" : "var(--bg-card)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 60,
            cursor: "pointer",
            transition: "all 0.2s",
            minHeight: 280,
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            clearFileInput();
            fileRef.current?.click();
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) {
                uploadFile(file);
              }
            }}
          />

          {loading ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div
                className="cv-spinner"
                style={{ width: 40, height: 40, borderWidth: 3 }}
              />
              <span style={{ color: "var(--text-secondary)", fontSize: 14 }}>
                Detecting format and parsing transactions...
              </span>
            </div>
          ) : (
            <>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.4 }}>
                📂
              </div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  marginBottom: 8,
                }}
              >
                Drop your CSV file here
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "var(--text-secondary)",
                  marginBottom: 24,
                }}
              >
                Supports Xero, Sage, QuickBooks, Pastel, Generic CSV, and Excel
              </div>
              <button
                className="cv-btn-primary"
                style={{ padding: "10px 28px" }}
              >
                Browse Files
              </button>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  marginTop: 16,
                }}
              >
                CSV or Excel files · Max 10MB · Data stays secure and POPIA
                compliant
              </div>
            </>
          )}
        </div>

        {error && (
          <div
            style={{
              background: "rgba(255,71,87,0.1)",
              border: "1px solid rgba(255,71,87,0.3)",
              borderRadius: "var(--radius)",
              padding: 16,
              color: "#FF4757",
              fontSize: 13,
            }}
          >
            <div
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
            {debug && (
              <pre
                style={{
                  marginTop: 12,
                  background: "rgba(255,255,255,0.9)",
                  color: "#333",
                  padding: 12,
                  borderRadius: 8,
                  fontSize: 12,
                  overflowX: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {debug}
              </pre>
            )}
          </div>
        )}

        <div className="cv-table-card">
          <div className="cv-table-header">
            <div>
              <div className="cv-chart-title">
                Don't have accounting software?
              </div>
              <div className="cv-chart-sub">
                Use our Codevault CSV or Excel template — fill in your
                transactions manually
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="cv-btn-ghost"
                onClick={() => {
                  const csv =
                    "Date,Client,Amount,Type,Status,Reference,Description\n2026-03-01,MTN Business,118900,Invoice,Paid,INV-001,Monthly retainer\n2026-03-05,Office Rent,-28500,Expense,Paid,EXP-001,March rent\n2026-03-10,Standard Bank,95200,Invoice,Pending,INV-002,Consulting services";
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "codevault_template.csv";
                  a.click();
                }}
              >
                ↓ CSV Template
              </button>
              <button
                className="cv-btn-ghost"
                onClick={() => {
                  const csv =
                    "Date,Client,Amount,Type,Status,Reference,Description\n2026-03-01,MTN Business,118900,Invoice,Paid,INV-001,Monthly retainer\n2026-03-05,Office Rent,-28500,Expense,Paid,EXP-001,March rent\n2026-03-10,Standard Bank,95200,Invoice,Pending,INV-002,Consulting services";
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "codevault_template.csv";
                  a.click();
                }}
              >
                ↓ Excel Template
              </button>
            </div>
          </div>
          <table className="cv-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Client</th>
                <th>Amount</th>
                <th>Type</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="cv-td-muted">2026-03-01</td>
                <td className="cv-td-bold">MTN Business</td>
                <td className="cv-td-green">118900</td>
                <td>
                  <span className="cv-type-badge cv-type-invoice">Invoice</span>
                </td>
                <td>
                  <span className="cv-status-badge cv-status-paid">Paid</span>
                </td>
                <td className="cv-td-mono">INV-001</td>
                <td className="cv-td-muted">Monthly retainer</td>
              </tr>
              <tr>
                <td className="cv-td-muted">2026-03-05</td>
                <td className="cv-td-bold">Office Rent</td>
                <td className="cv-td-red">-28500</td>
                <td>
                  <span className="cv-type-badge cv-type-expense">Expense</span>
                </td>
                <td>
                  <span className="cv-status-badge cv-status-paid">Paid</span>
                </td>
                <td className="cv-td-mono">EXP-001</td>
                <td className="cv-td-muted">March rent</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );

  if (step === "preview" && previewData)
    return (
      <div className="cv-content">
        <div
          style={{
            background: fmt?.bg,
            border: `1px solid ${fmt?.color}40`,
            borderRadius: "var(--radius)",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <CheckCircle2 size={18} color="#22c55e" />
            <div>
              <span style={{ fontWeight: 600, color: fmt?.color }}>
                {fmt?.name} format detected
              </span>
              <span
                style={{
                  color: "var(--text-secondary)",
                  fontSize: 13,
                  marginLeft: 12,
                }}
              >
                {previewData.filename} · {previewData.row_count} rows ·{" "}
                {previewData.table_headers?.length ||
                  previewData.columns?.length ||
                  0}{" "}
                columns
              </span>
            </div>
          </div>
          <button
            className="cv-btn-ghost"
            onClick={reset}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <ChevronLeft size={14} /> Upload different file
          </button>
        </div>

        {previewData.table_types?.length ? (
          <div className="cv-table-card" style={{ marginTop: 16 }}>
            <div className="cv-table-header">
              <div>
                <div className="cv-chart-title">
                  Detected Sheet / Table Types
                </div>
                <div className="cv-chart-sub">
                  These are the workbook structures found in the uploaded file.
                </div>
              </div>
            </div>
            <table className="cv-table">
              <thead>
                <tr>
                  <th>Sheet</th>
                  <th>Type</th>
                  <th>Format</th>
                  <th>Rows</th>
                  <th>Pivot tables</th>
                  <th>Named tables</th>
                </tr>
              </thead>
              <tbody>
                {previewData.table_types.map((sheet, index) => (
                  <tr key={index}>
                    <td className="cv-td-bold">{sheet.sheet_name}</td>
                    <td>{sheet.type}</td>
                    <td>{sheet.format}</td>
                    <td className="cv-td-muted">{sheet.rows}</td>
                    <td>{sheet.pivot_count}</td>
                    <td>{sheet.table_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {qualityGate && (
          <div className="cv-table-card" style={{ marginTop: 16 }}>
            <div className="cv-table-header">
              <div>
                <div className="cv-chart-title">
                  Import Quality Gate ({qualityGate.stage})
                </div>
                <div className="cv-chart-sub">
                  Backend validation decides whether this import can continue.
                </div>
              </div>
              <div
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  background:
                    qualityGate.status === "blocked"
                      ? "rgba(239,68,68,0.12)"
                      : qualityGate.status === "warning"
                        ? "rgba(245,158,11,0.12)"
                        : "rgba(34,197,94,0.12)",
                  color:
                    qualityGate.status === "blocked"
                      ? "#EF4444"
                      : qualityGate.status === "warning"
                        ? "#F59E0B"
                        : "#22C55E",
                }}
              >
                {qualityGate.status.toUpperCase()} · Score{" "}
                {qualityGate.quality_score}/100
              </div>
            </div>
            <div
              style={{
                padding: "0 16px 16px",
                color: "var(--text-secondary)",
                fontSize: 13,
              }}
            >
              Parse fidelity: {qualityGate.parse_fidelity_pct}%
            </div>
            {hasQualityBlockers && (
              <div style={{ padding: "0 16px 16px" }}>
                <div
                  style={{ color: "#EF4444", fontWeight: 600, marginBottom: 8 }}
                >
                  Blockers ({qualityGate.blockers.length})
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    color: "var(--text-secondary)",
                    fontSize: 13,
                  }}
                >
                  {qualityGate.blockers.map((item, index) => (
                    <li key={`${item.code}-${index}`}>{item.message}</li>
                  ))}
                </ul>
              </div>
            )}
            {hasQualityWarnings && (
              <div style={{ padding: "0 16px 16px" }}>
                <div
                  style={{ color: "#F59E0B", fontWeight: 600, marginBottom: 8 }}
                >
                  Warnings ({qualityGate.warnings.length})
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    color: "var(--text-secondary)",
                    fontSize: 13,
                  }}
                >
                  {qualityGate.warnings.map((item, index) => (
                    <li key={`${item.code}-${index}`}>{item.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {previewData.categories && previewData.categories.length > 0 && (
          <div className="cv-table-card" style={{ marginTop: 16 }}>
            <div className="cv-table-header">
              <div>
                <div className="cv-chart-title">Detected Categories</div>
                <div className="cv-chart-sub">
                  These headers can be used as dashboard categories and filters.
                </div>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                padding: "0 16px 16px",
              }}
            >
              {previewData.categories.map((category) => {
                const selected = selectedCategories.includes(category.name);
                return (
                  <button
                    key={category.name}
                    type="button"
                    onClick={() => toggleCategory(category.name)}
                    style={{
                      border: selected
                        ? "1px solid var(--teal)"
                        : "1px solid var(--border-light)",
                      background: selected
                        ? "rgba(0,229,204,0.15)"
                        : "var(--bg-elevated)",
                      color: selected
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                      borderRadius: 999,
                      padding: "8px 14px",
                      cursor: "pointer",
                      fontSize: 13,
                    }}
                  >
                    {category.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeSheet && (
          <div className="cv-table-card" style={{ marginTop: 16 }}>
            <div
              className="cv-table-header"
              style={{ gap: 12, flexWrap: "wrap" }}
            >
              <div>
                <div className="cv-chart-title">Raw File Preview</div>
                <div className="cv-chart-sub">
                  Showing the first rows from the selected sheet.
                </div>
              </div>
              {previewData.sheets && previewData.sheets.length > 1 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {previewData.sheets.map((sheet, index) => (
                    <button
                      key={sheet.sheet_name}
                      type="button"
                      onClick={() => setActiveSheetIndex(index)}
                      style={{
                        border:
                          index === activeSheetIndex
                            ? "1px solid var(--teal)"
                            : "1px solid var(--border-light)",
                        background:
                          index === activeSheetIndex
                            ? "rgba(0,229,204,0.15)"
                            : "var(--bg-elevated)",
                        color:
                          index === activeSheetIndex
                            ? "var(--text-primary)"
                            : "var(--text-secondary)",
                        borderRadius: 999,
                        padding: "8px 14px",
                        cursor: "pointer",
                        fontSize: 13,
                      }}
                    >
                      {sheet.sheet_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="cv-table" style={{ minWidth: 760 }}>
                <thead>
                  <tr>
                    {(activeSheet.headers as string[]).map(
                      (header: string, idx: number) => (
                        <th key={idx}>{header}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {activeSheetPreview.map(
                    (row: Record<string, any>, index: number) => (
                      <tr key={index}>
                        {(activeSheet.headers as string[]).map(
                          (header: string, headerIdx: number) => (
                            <td key={headerIdx} style={{ padding: 0 }}>
                              <input
                                type="text"
                                value={row[header] ?? ""}
                                onChange={(event) =>
                                  updateSheetCell(
                                    activeSheetIndex,
                                    index,
                                    header,
                                    event.target.value,
                                  )
                                }
                                style={{
                                  width: "100%",
                                  border: "none",
                                  padding: "8px 10px",
                                  background: "transparent",
                                  color: "var(--text-primary)",
                                  fontSize: 13,
                                }}
                              />
                            </td>
                          ),
                        )}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="cv-kpi-grid">
          {[
            {
              label: "Rows Imported",
              value:
                previewData.summary.row_count?.toLocaleString?.() ||
                previewData.summary.row_count ||
                0,
            },
            {
              label: "Total Columns",
              value: previewData.summary.column_count || 0,
            },
            {
              label: "Numeric Metrics",
              value: previewData.summary.numeric_columns || 0,
            },
            {
              label: "Date Columns",
              value: previewData.summary.date_columns || 0,
            },
          ].map((k) => (
            <div key={k.label} className="cv-kpi-card">
              <div className="cv-kpi-label">{k.label}</div>
              <div className="cv-kpi-value">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="cv-table-card">
          <div className="cv-table-header">
            <div>
              <div className="cv-chart-title">Data Preview</div>
              <div className="cv-chart-sub">
                Showing first 10 of {previewData.row_count} rows
              </div>
            </div>
          </div>
          <table className="cv-table">
            <thead>
              <tr>
                {previewData.table_headers &&
                  previewData.table_headers
                    .slice(0, 6)
                    .map((h, idx) => <th key={idx}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {previewData.preview.map((t: any, i: number) => (
                <tr key={i}>
                  {previewData.table_headers &&
                    previewData.table_headers.slice(0, 6).map((h, idx) => (
                      <td key={idx} className="cv-td-muted">
                        {String(t[h] || "—").substring(0, 50)}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {quickModelDraft && (
          <div className="cv-table-card">
            <div className="cv-table-header">
              <div>
                <div className="cv-chart-title">Quick Model Preview</div>
                <div className="cv-chart-sub">
                  This is the visual model that opens in the next step.
                </div>
              </div>
            </div>
            {quickModelDraft.tables.filter((table) => table.included).length <=
              1 && (
              <div
                style={{
                  margin: "0 16px 12px",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid rgba(74,158,255,0.28)",
                  background: "rgba(74,158,255,0.08)",
                  color: "var(--text-secondary)",
                  fontSize: 12,
                }}
              >
                Single-table dataset detected. Relationship links appear when 2
                or more tables are present.
              </div>
            )}
            <div style={{ padding: "0 16px 16px" }}>
              <DataModelGraph
                tables={quickModelDraft.tables}
                relationships={quickModelDraft.relationships}
                compact={true}
                zoom={1.3}
                maxRelationships={Math.max(
                  1,
                  quickModelDraft.relationships.length,
                )}
              />
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              background: "rgba(255,71,87,0.1)",
              border: "1px solid rgba(255,71,87,0.3)",
              borderRadius: "var(--radius)",
              padding: 16,
              color: "#FF4757",
              fontSize: 13,
            }}
          >
            <div
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
            {debug && (
              <pre
                style={{
                  marginTop: 12,
                  background: "rgba(255,255,255,0.9)",
                  color: "#333",
                  padding: 12,
                  borderRadius: 8,
                  fontSize: 12,
                  overflowX: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {debug}
              </pre>
            )}
          </div>
        )}

        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "flex-end",
            paddingBottom: 32,
          }}
        >
          <button className="cv-btn-ghost" onClick={reset}>
            Cancel
          </button>
          <button
            className="cv-btn-primary"
            style={{ padding: "12px 32px", fontSize: 15 }}
            onClick={goToModeling}
            disabled={hasQualityBlockers}
          >
            {hasQualityBlockers ? (
              <>Import Blocked - Resolve Quality Issues</>
            ) : (
              <>
                Continue to Data Modeling <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>
    );

  if (step === "modeling" && modelDraft)
    return (
      <div className="cv-content">
        <div
          style={{
            background: "rgba(0,116,255,0.08)",
            border: "1px solid rgba(0,116,255,0.25)",
            borderRadius: "var(--radius)",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
              Phase 2: Data Modeling
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Set roles and connect keys before import.
            </div>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {modelDraft.tables.filter((table) => table.included).length} tables
            selected · {modelDraft.relationships.length} relationships
          </div>
        </div>

        <DataModelingPanel
          tables={modelDraft.tables}
          relationships={modelDraft.relationships}
          onToggleTableIncluded={(tableId, included) =>
            updateTable(tableId, { included })
          }
          onChangeTableRole={(tableId, role) => updateTable(tableId, { role })}
          onChangePrimaryKey={(tableId, primaryKey) =>
            updateTable(tableId, { primaryKey })
          }
          onChangeRelationship={updateRelationship}
          onAddRelationship={addRelationship}
          onRemoveRelationship={removeRelationshipById}
        />

        {error && (
          <div
            style={{
              background: "rgba(255,71,87,0.1)",
              border: "1px solid rgba(255,71,87,0.3)",
              borderRadius: "var(--radius)",
              padding: 16,
              color: "#FF4757",
              fontSize: 13,
            }}
          >
            <div
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "flex-end",
            paddingBottom: 32,
          }}
        >
          <button
            className="cv-btn-ghost"
            onClick={() => setStep("preview")}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <ChevronLeft size={14} /> Back to Data Preview
          </button>
          <button
            className="cv-btn-primary"
            style={{ padding: "12px 32px", fontSize: 15 }}
            onClick={handleConfirm}
            disabled={confirming}
          >
            {confirming ? (
              <span className="cv-spinner" />
            ) : (
              <span
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                Import Modeled Data <ArrowRight size={14} />
              </span>
            )}
          </button>
        </div>
      </div>
    );

  if (step === "success")
    return (
      <div className="cv-content">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "80px 0",
            gap: 20,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "rgba(0,217,126,0.15)",
              border: "2px solid #00D97E",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
            }}
          >
            <CheckCircle2 size={34} color="#00D97E" />
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            Data Imported Successfully!
          </div>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            {successData?.message || "Your transactions have been saved."}
          </div>

          {successData?.summary && (
            <div
              className="cv-kpi-grid"
              style={{ width: "100%", marginTop: 16 }}
            >
              {[
                {
                  label: "Rows Imported",
                  value:
                    successData.summary.row_count?.toLocaleString?.() ||
                    successData.summary.row_count ||
                    0,
                },
                {
                  label: "Columns",
                  value: successData.summary.column_count || 0,
                },
                {
                  label: "Numeric Metrics",
                  value: successData.summary.numeric_columns || 0,
                },
                {
                  label: "Date Columns",
                  value: successData.summary.date_columns || 0,
                },
              ].map((k) => (
                <div
                  key={k.label}
                  className="cv-kpi-card"
                  style={{ textAlign: "center" }}
                >
                  <div className="cv-kpi-label">{k.label}</div>
                  <div className="cv-kpi-value" style={{ fontSize: 22 }}>
                    {k.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {successData?.selected_categories?.length > 0 && (
            <div
              className="cv-table-card"
              style={{ width: "100%", marginTop: 24 }}
            >
              <div className="cv-table-header">
                <div>
                  <div className="cv-chart-title">
                    Imported Dashboard Categories
                  </div>
                  <div className="cv-chart-sub">
                    These headers were captured from the uploaded file and can
                    be used to build dashboards.
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  padding: "0 16px 16px",
                }}
              >
                {successData.selected_categories.map((category: string) => (
                  <div
                    key={category}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 999,
                      background: "rgba(0,116,255,0.08)",
                      color: "var(--text-primary)",
                      fontSize: 13,
                    }}
                  >
                    {category}
                  </div>
                ))}
              </div>
            </div>
          )}

          {successData?.suggested_dashboards?.length > 0 && (
            <div style={{ width: "100%", marginTop: 24 }}>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  marginBottom: 12,
                }}
              >
                Suggested Dashboards
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 12,
                }}
              >
                {successData.suggested_dashboards.map(
                  (dashboard: any, i: number) => (
                    <div
                      key={i}
                      className="cv-chart-card"
                      style={{
                        padding: 16,
                        border: "1px solid var(--border-light)",
                        borderRadius: "var(--radius)",
                        background: "var(--bg-elevated)",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          marginBottom: 4,
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          {suggestionIcon(
                            String(dashboard.metric || ""),
                            String(dashboard.dimension || ""),
                          )}
                          <span>{dashboard.title}</span>
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--text-secondary)",
                          marginBottom: 12,
                          flex: 1,
                        }}
                      >
                        {dashboard.description}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "4px 8px",
                            borderRadius: 12,
                            fontSize: 10,
                            fontWeight: 500,
                            background:
                              dashboard.priority === "high"
                                ? "rgba(239,68,68,0.1)"
                                : dashboard.priority === "medium"
                                  ? "rgba(245,158,11,0.1)"
                                  : "rgba(34,197,94,0.1)",
                            color:
                              dashboard.priority === "high"
                                ? "#EF4444"
                                : dashboard.priority === "medium"
                                  ? "#F59E0B"
                                  : "#22C55E",
                          }}
                        >
                          {dashboard.priority.toUpperCase()}
                        </div>
                        <button
                          onClick={() => {
                            const newCard = {
                              id: dashboard.id,
                              title: dashboard.title,
                              metric: dashboard.metric,
                              dimension: dashboard.dimension,
                              icon: dashboard.icon,
                            };
                            addCustomDashboard(newCard);
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            color: "var(--teal)",
                            cursor: "pointer",
                            fontWeight: 600,
                            fontSize: 11,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <CirclePlus size={13} /> Add
                        </button>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button className="cv-btn-ghost" onClick={reset}>
              Upload Another File
            </button>
            <button
              className="cv-btn-primary"
              style={{ padding: "10px 24px" }}
              onClick={() => navigate("/dashboard")}
            >
              <span
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                View Dashboard <ArrowRight size={14} />
              </span>
            </button>
          </div>
        </div>
      </div>
    );

  return null;
}
