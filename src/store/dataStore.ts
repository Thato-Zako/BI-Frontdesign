import { create } from "zustand";
import type { QuerySpec } from "../utils/queryEngine";

interface Transaction {
  id: string;
  client: string;
  amount: number;
  type: string;
  status: string;
  date: string;
  description: string;
}

interface Summary {
  total_revenue?: number;
  total_expenses?: number;
  net_profit?: number;
  profit_margin?: number;
  transaction_count?: number;
  invoice_count?: number;
  pending_count?: number;
  overdue_count?: number;
  outstanding?: number;
  // Generic fields
  row_count?: number;
  column_count?: number;
  numeric_columns?: number;
  date_columns?: number;
  text_columns?: number;
  sample_columns?: string[];
  numeric_stats?: Record<
    string,
    { sum: number; avg: number; min: number; max: number; count: number }
  >;
}

interface DashboardCard {
  id: string;
  title: string;
  metric: string;
  dimension: string;
  sourceTable?: string;
  icon?: string;
  filters?: Record<string, string[]>;
  aggregationType?: "sum" | "count" | "avg" | "min" | "max";
}

interface DashboardSuggestion {
  id: string;
  title: string;
  description: string;
  metric: string;
  dimension: string;
  priority: "high" | "medium" | "low";
  icon: string;
}

interface DataView {
  id: string;
  name: string;
  description?: string;
  mode: "sql" | "visual" | "query";
  sqlQuery?: string;
  querySpec?: QuerySpec;
  visual?: {
    sourceTable: string;
    columns: string[];
    filters?: Array<{ column: string; operator: string; value: string }>;
    joins?: Array<{
      table: string;
      leftKey: string;
      rightKey: string;
      type: "inner" | "left" | "right";
    }>;
    sort?: Array<{ column: string; direction: "asc" | "desc" }>;
  };
  createdAt: string;
  updatedAt: string;
}

interface DashboardWidget {
  id: string;
  type: "table" | "kpi" | "chart" | "map";
  title: string;
  dataViewId: string;
  config: {
    // for KPI
    valueColumn?: string;
    labelColumn?: string;
    // for chart
    chartType?: "bar" | "line" | "pie" | "area";
    xAxis?: string;
    yAxis?: string;
    color?: string;
    // for table
    columns?: string[];
    pageSize?: number;
    // for map
    latColumn?: string;
    lngColumn?: string;
  };
  layout?: { x: number; y: number; w: number; h: number };
}

interface DashboardLayout {
  id: string;
  name: string;
  description?: string;
  widgets: DashboardWidget[];
  theme?: string;
  createdAt: string;
  updatedAt: string;
}

interface ModelColumn {
  name: string;
  type: string;
  uniqueCount: number;
  samples: string[];
  isKeyCandidate: boolean;
}

interface ModelTable {
  id: string;
  name: string;
  sourceSheetIndex: number;
  rowCount: number;
  included: boolean;
  role: "fact" | "dimension" | "bridge" | "unknown";
  primaryKey?: string;
  columns: ModelColumn[];
}

interface ModelRelationship {
  id: string;
  fromTable: string;
  fromColumn: string;
  toTable: string;
  toColumn: string;
  cardinality: "one-to-many" | "many-to-one" | "one-to-one" | "many-to-many";
  enforceForeignKey: boolean;
}

interface DataModelDraft {
  tables: ModelTable[];
  relationships: ModelRelationship[];
  updatedAt: string;
}

interface ModeledTableDataset {
  name: string;
  role: ModelTable["role"];
  primaryKey?: string;
  headers: string[];
  rows: Record<string, any>[];
}

interface DataState {
  transactions: Transaction[];
  rows: Record<string, any>[];
  tableHeaders: string[];
  summary: Summary | null;
  categories: string[];
  lastUploaded: string | null;
  hasRealData: boolean;
  suggestedDashboards: DashboardSuggestion[];
  customDashboards: DashboardCard[];
  modeledTables: ModeledTableDataset[];
  modelRelationships: ModelRelationship[];
  dataViews: DataView[];
  dashboardLayouts: DashboardLayout[];
  modelDraft: DataModelDraft | null;
  setUploadedData: (
    data: any,
    categories: string[],
    suggestions?: DashboardSuggestion[],
  ) => void;
  setModelDraft: (draft: DataModelDraft) => void;
  clearModelDraft: () => void;
  addCustomDashboard: (card: DashboardCard) => void;
  updateDashboard: (id: string, updates: Partial<DashboardCard>) => void;
  removeCustomDashboard: (id: string) => void;
  addDataView: (view: DataView) => void;
  updateDataView: (id: string, view: Partial<DataView>) => void;
  deleteDataView: (id: string) => void;
  saveDashboard: (layout: DashboardLayout) => void;
  updateDashboardLayout: (id: string, layout: Partial<DashboardLayout>) => void;
  deleteDashboard: (id: string) => void;
  clearData: () => void;
}

const defaultSummary: Summary = {
  total_revenue: 421000,
  total_expenses: 247000,
  net_profit: 174000,
  profit_margin: 41.3,
  transaction_count: 6,
  invoice_count: 4,
  pending_count: 1,
  overdue_count: 1,
  outstanding: 157500,
};

const STORAGE_KEY = "codevault-dashboard-data";

// Load from localStorage
const loadFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.warn("Failed to load from localStorage:", e);
  }
  return null;
};

// Save to localStorage
const saveToStorage = (
  state: Omit<DataState, keyof typeof useDataStore.getState>,
) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        transactions: state.transactions,
        rows: state.rows,
        tableHeaders: state.tableHeaders,
        summary: state.summary,
        categories: state.categories,
        lastUploaded: state.lastUploaded,
        hasRealData: state.hasRealData,
        suggestedDashboards: state.suggestedDashboards,
        customDashboards: state.customDashboards,
        modeledTables: state.modeledTables,
        modelRelationships: state.modelRelationships,
        dataViews: state.dataViews,
        dashboardLayouts: state.dashboardLayouts,
        modelDraft: state.modelDraft,
      }),
    );
  } catch (e) {
    console.warn("Failed to save to localStorage:", e);
  }
};

const initialState = loadFromStorage() || {
  transactions: [],
  rows: [],
  tableHeaders: [],
  summary: null,
  categories: [],
  lastUploaded: null,
  hasRealData: false,
  suggestedDashboards: [],
  customDashboards: [],
  modeledTables: [],
  modelRelationships: [],
  dataViews: [],
  dashboardLayouts: [],
  modelDraft: null,
};

export const useDataStore = create<DataState>((set) => ({
  ...initialState,
  setUploadedData: (data, categories, suggestions = []) => {
    const modeledTables = (data.modeled_tables || []) as ModeledTableDataset[];
    const modelRelationships = (data.model_relationships ||
      []) as ModelRelationship[];

    const newState = {
      transactions: data.all_rows || data.transactions || [],
      rows: data.all_rows || data.transactions || [],
      tableHeaders: data.table_headers || [],
      summary: data.summary || null,
      categories,
      lastUploaded: new Date().toLocaleString("en-ZA"),
      hasRealData: true,
      suggestedDashboards: suggestions,
      customDashboards: [],
      dataViews: [],
      dashboardLayouts: [],
      modeledTables,
      modelRelationships,
      modelDraft: data.model_draft || null,
    };
    set(newState);
    saveToStorage(newState as any);
  },
  setModelDraft: (draft) =>
    set((state) => {
      const newState = {
        ...state,
        modelDraft: {
          ...draft,
          updatedAt: new Date().toISOString(),
        },
      };
      saveToStorage(newState as any);
      return newState;
    }),
  clearModelDraft: () =>
    set((state) => {
      const newState = {
        ...state,
        modelDraft: null,
      };
      saveToStorage(newState as any);
      return newState;
    }),
  addCustomDashboard: (card) =>
    set((state) => {
      const existing = state.customDashboards.find((d) => d.id === card.id);
      if (existing) return state;
      const newDashboards = [...state.customDashboards, card];
      const newState = {
        ...state,
        customDashboards: newDashboards,
      };
      saveToStorage(newState as any);
      return newState;
    }),
  updateDashboard: (id, updates) =>
    set((state) => {
      const newDashboards = state.customDashboards.map((d) =>
        d.id === id ? { ...d, ...updates } : d,
      );
      const newState = {
        ...state,
        customDashboards: newDashboards,
      };
      saveToStorage(newState as any);
      return newState;
    }),
  removeCustomDashboard: (id) =>
    set((state) => {
      const newDashboards = state.customDashboards.filter((d) => d.id !== id);
      const newState = {
        ...state,
        customDashboards: newDashboards,
      };
      saveToStorage(newState as any);
      return newState;
    }),
  addDataView: (view) =>
    set((state) => {
      const newViews = [...state.dataViews, view];
      const newState = { ...state, dataViews: newViews };
      saveToStorage(newState as any);
      return newState;
    }),
  updateDataView: (id, view) =>
    set((state) => {
      const newViews = state.dataViews.map((v) =>
        v.id === id
          ? { ...v, ...view, updatedAt: new Date().toISOString() }
          : v,
      );
      const newState = { ...state, dataViews: newViews };
      saveToStorage(newState as any);
      return newState;
    }),
  deleteDataView: (id) =>
    set((state) => {
      const newViews = state.dataViews.filter((v) => v.id !== id);
      const newState = { ...state, dataViews: newViews };
      saveToStorage(newState as any);
      return newState;
    }),
  saveDashboard: (layout) =>
    set((state) => {
      const existing = state.dashboardLayouts.find((d) => d.id === layout.id);
      const newLayouts = existing
        ? state.dashboardLayouts.map((d) => (d.id === layout.id ? layout : d))
        : [...state.dashboardLayouts, layout];
      const newState = { ...state, dashboardLayouts: newLayouts };
      saveToStorage(newState as any);
      return newState;
    }),
  updateDashboardLayout: (id, layout) =>
    set((state) => {
      const newLayouts = state.dashboardLayouts.map((d) =>
        d.id === id
          ? { ...d, ...layout, updatedAt: new Date().toISOString() }
          : d,
      );
      const newState = { ...state, dashboardLayouts: newLayouts };
      saveToStorage(newState as any);
      return newState;
    }),
  deleteDashboard: (id) =>
    set((state) => {
      const newLayouts = state.dashboardLayouts.filter((d) => d.id !== id);
      const newState = { ...state, dashboardLayouts: newLayouts };
      saveToStorage(newState as any);
      return newState;
    }),
  clearData: () => {
    const newState = {
      transactions: [],
      rows: [],
      tableHeaders: [],
      summary: null,
      categories: [],
      lastUploaded: null,
      hasRealData: false,
      suggestedDashboards: [],
      customDashboards: [],
      modeledTables: [],
      modelRelationships: [],
      dataViews: [],
      dashboardLayouts: [],
      modelDraft: null,
    };
    set(newState);
    localStorage.removeItem(STORAGE_KEY);
  },
}));

export { defaultSummary };
export type {
  Transaction,
  Summary,
  DashboardCard,
  DashboardSuggestion,
  DataView,
  DashboardWidget,
  DashboardLayout,
  ModeledTableDataset,
  ModelColumn,
  ModelTable,
  ModelRelationship,
  DataModelDraft,
};
export type { QuerySpec };
