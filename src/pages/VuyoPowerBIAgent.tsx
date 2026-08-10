import { useState, useRef, useEffect, useCallback } from "react";

// ── Types ────────────────────────────────────────────────────────────────────
type Tab = "chat" | "dax" | "mcode" | "visuals" | "schema";
type MsgRole = "user" | "assistant" | "system";
type Msg = {
  id: string;
  role: MsgRole;
  content: string;
  time: string;
  tab?: Tab;
  code?: string;
  lang?: string;
};
type SchemaTable = {
  name: string;
  columns: { name: string; type: string; desc: string }[];
};

// ── Helpers ──────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () =>
  new Date().toLocaleTimeString("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
  });

const SYSTEM_PROMPT = `You are Vuyo, an expert Power BI AI agent built into the Codevault BAaaS platform. You specialise in South African business intelligence.

You can help with:
1. DAX formulas and measures (always use correct DAX syntax)
2. Power Query M code for data transformation
3. Data model design and schema optimisation
4. Visualisation recommendations
5. Performance optimisation
6. South African business context (VAT, POPIA, ZAR currency, SARS reporting)

Rules:
- For DAX requests: always output valid, production-ready DAX wrapped in \`\`\`dax code blocks
- For M code requests: always output valid Power Query M wrapped in \`\`\`m code blocks  
- For visualisation requests: describe the exact chart type, fields, and formatting
- Always use ZAR (R) currency formatting where relevant
- Reference SA-specific datasets and use cases when appropriate
- Be concise but thorough — include explanations after code blocks
- When generating measures, include both the formula AND a brief plain-English explanation

Format responses clearly with headers, code blocks, and bullet points.`;

const QUICK_ACTIONS = [
  {
    id: "revenue_measure",
    icon: "📊",
    label: "Total Revenue Measure",
    prompt:
      "Write a DAX measure for Total Revenue with YTD comparison and % change vs previous year",
  },
  {
    id: "profit_margin",
    icon: "💹",
    label: "Profit Margin DAX",
    prompt:
      "Write a DAX measure for Profit Margin % with conditional formatting rules",
  },
  {
    id: "vat_calc",
    icon: "🧾",
    label: "VAT Calculation (SA)",
    prompt:
      "Write DAX measures for VAT at 15% (South Africa) — Input VAT, Output VAT, and Net VAT payable",
  },
  {
    id: "cashflow_m",
    icon: "💧",
    label: "Cash Flow M Transform",
    prompt:
      "Write Power Query M code to transform a raw bank statement CSV into a clean cash flow table with categories",
  },
  {
    id: "client_rank",
    icon: "🏆",
    label: "Client Revenue Ranking",
    prompt:
      "Write a DAX measure to rank clients by revenue and show the top 10 with percentage of total",
  },
  {
    id: "bee_score",
    icon: "✅",
    label: "BEE Scorecard Model",
    prompt:
      "Design a Power BI data model and DAX measures for a B-BBEE scorecard dashboard",
  },
  {
    id: "time_intel",
    icon: "📅",
    label: "Time Intelligence Set",
    prompt:
      "Generate a complete set of DAX time intelligence measures: MTD, QTD, YTD, PY, rolling 12M",
  },
  {
    id: "schema_design",
    icon: "🗄️",
    label: "Star Schema Design",
    prompt:
      "Design a star schema for a South African retail business with Fact_Sales, Dim_Date, Dim_Product, Dim_Customer, Dim_Store",
  },
];

const SAMPLE_SCHEMA: SchemaTable[] = [
  {
    name: "Fact_Transactions",
    columns: [
      { name: "TransactionID", type: "Integer", desc: "Primary key" },
      { name: "DateKey", type: "Integer", desc: "FK to Dim_Date" },
      { name: "ClientKey", type: "Integer", desc: "FK to Dim_Client" },
      { name: "Amount", type: "Decimal", desc: "Transaction amount (ZAR)" },
      { name: "Type", type: "Text", desc: "Invoice | Expense | Refund" },
      { name: "Status", type: "Text", desc: "Paid | Pending | Overdue" },
      { name: "VATAmount", type: "Decimal", desc: "15% VAT portion" },
    ],
  },
  {
    name: "Dim_Date",
    columns: [
      { name: "DateKey", type: "Integer", desc: "YYYYMMDD" },
      { name: "Date", type: "Date", desc: "Full date" },
      { name: "Year", type: "Integer", desc: "Calendar year" },
      { name: "Month", type: "Integer", desc: "Month number" },
      { name: "MonthName", type: "Text", desc: "Month name" },
      { name: "Quarter", type: "Integer", desc: "Q1–Q4" },
      { name: "FiscalYear", type: "Text", desc: "SA fiscal year (Mar–Feb)" },
      { name: "IsWeekend", type: "Boolean", desc: "Weekend flag" },
    ],
  },
  {
    name: "Dim_Client",
    columns: [
      { name: "ClientKey", type: "Integer", desc: "Primary key" },
      { name: "ClientName", type: "Text", desc: "Company name" },
      { name: "Industry", type: "Text", desc: "Industry sector" },
      { name: "Region", type: "Text", desc: "SA province" },
      { name: "BEELevel", type: "Integer", desc: "B-BBEE contributor level" },
      { name: "IsActive", type: "Boolean", desc: "Active client flag" },
    ],
  },
  {
    name: "Dim_Product",
    columns: [
      { name: "ProductKey", type: "Integer", desc: "Primary key" },
      { name: "ServiceName", type: "Text", desc: "Service/product name" },
      { name: "Category", type: "Text", desc: "Service category" },
      { name: "BasePrice", type: "Decimal", desc: "Base price (ZAR ex VAT)" },
      { name: "IsVATExempt", type: "Boolean", desc: "VAT exemption flag" },
    ],
  },
];

// ── Code block renderer ──────────────────────────────────────────────────────
function CodeBlock({
  code,
  lang,
  onCopy,
}: {
  code: string;
  lang: string;
  onCopy: (c: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    onCopy(code);
    setTimeout(() => setCopied(false), 2000);
  };
  const langColor: Record<string, string> = {
    dax: "#f5a623",
    m: "#4a9eff",
    sql: "#a78bfa",
    json: "#22c55e",
  };
  const color = langColor[lang.toLowerCase()] || "#8892a4";
  return (
    <div
      style={{
        margin: "10px 0",
        borderRadius: 10,
        overflow: "hidden",
        border: `1px solid ${color}30`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 14px",
          background: `${color}12`,
          borderBottom: `1px solid ${color}20`,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
          }}
        >
          {lang}
        </span>
        <button
          onClick={copy}
          style={{
            fontSize: 11,
            padding: "3px 10px",
            borderRadius: 5,
            border: `1px solid ${color}30`,
            background: copied ? `${color}20` : "transparent",
            color: copied ? color : "#8892a4",
            cursor: "pointer",
            fontFamily: "inherit",
            transition: "all 0.15s",
          }}
        >
          {copied ? "✓ Copied" : "Copy"}
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: "14px 16px",
          background: "rgba(0,0,0,0.4)",
          overflowX: "auto",
          fontSize: 12.5,
          lineHeight: 1.65,
          color: "#e2e8f0",
          fontFamily:
            "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

// ── Message renderer ─────────────────────────────────────────────────────────
function MessageContent({
  content,
  onCopy,
}: {
  content: string;
  onCopy: (c: string) => void;
}) {
  const parts: { type: "text" | "code"; content: string; lang: string }[] = [];
  const codeRegex = /```(\w+)?\n?([\s\S]*?)```/g;
  let last = 0,
    m: RegExpExecArray | null;
  while ((m = codeRegex.exec(content)) !== null) {
    if (m.index > last)
      parts.push({
        type: "text",
        content: content.slice(last, m.index),
        lang: "",
      });
    parts.push({ type: "code", content: m[2].trim(), lang: m[1] || "code" });
    last = m.index + m[0].length;
  }
  if (last < content.length)
    parts.push({ type: "text", content: content.slice(last), lang: "" });

  return (
    <div>
      {parts.map((p, i) =>
        p.type === "code" ? (
          <CodeBlock key={i} code={p.content} lang={p.lang} onCopy={onCopy} />
        ) : (
          <div
            key={i}
            style={{
              fontSize: 13.5,
              lineHeight: 1.75,
              color: "var(--text-primary, #e8ecf4)",
            }}
          >
            {p.content.split("\n").map((line, j) => {
              if (!line.trim()) return <br key={j} />;
              const html = line
                .replace(
                  /\*\*(.*?)\*\*/g,
                  "<strong style='color:#f0f4ff;font-weight:700'>$1</strong>",
                )
                .replace(
                  /`([^`]+)`/g,
                  "<code style='background:rgba(0,212,168,0.12);color:#00d4a8;padding:1px 5px;border-radius:4px;font-size:12px;font-family:monospace'>$1</code>",
                )
                .replace(
                  /^### (.*)/,
                  "<h3 style='font-size:13px;font-weight:700;color:#f0f4ff;margin:12px 0 4px;letter-spacing:-0.2px'>$1</h3>",
                )
                .replace(
                  /^## (.*)/,
                  "<h2 style='font-size:14px;font-weight:700;color:#f0f4ff;margin:14px 0 6px;letter-spacing:-0.3px'>$1</h2>",
                )
                .replace(
                  /^# (.*)/,
                  "<h1 style='font-size:15px;font-weight:800;color:#f0f4ff;margin:16px 0 8px'>$1</h1>",
                )
                .replace(
                  /^[-•]\s(.*)/,
                  "<div style='display:flex;gap:8px;margin:2px 0'><span style='color:#00d4a8;flex-shrink:0;margin-top:2px'>▸</span><span>$1</span></div>",
                )
                .replace(
                  /^(\d+)\.\s(.*)/,
                  "<div style='display:flex;gap:8px;margin:2px 0'><span style='color:#f5a623;font-weight:700;flex-shrink:0'>$1.</span><span>$2</span></div>",
                );
              return <div key={j} dangerouslySetInnerHTML={{ __html: html }} />;
            })}
          </div>
        ),
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function VuyoPowerBIAgent() {
  const [tab, setTab] = useState<Tab>("chat");
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: uid(),
      role: "assistant",
      content: `# Welcome to Vuyo Power BI Agent ⚡\n\nI'm your dedicated **Power BI AI analyst** for Codevault BAaaS. I can help you build:\n\n- **DAX measures** — Revenue, margins, time intelligence, rankings\n- **Power Query M code** — Data transformations, cleaning, merging\n- **Data model design** — Star schemas, relationships, optimisation\n- **Visualisation strategy** — Chart types, formatting, UX best practices\n- **SA-specific analytics** — VAT calculations, POPIA compliance, BEE scorecards\n\nTry a quick action below or ask me anything about your Power BI model.`,
      time: now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastCopied, setLastCopied] = useState<string | null>(null);
  const [daxHistory, setDaxHistory] = useState<
    { label: string; code: string }[]
  >([]);
  const [mHistory, setMHistory] = useState<{ label: string; code: string }[]>(
    [],
  );
  const [tokenCount, setTokenCount] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 140) + "px";
    }
  }, [input]);

  // Extract code blocks and save to history
  const extractAndSave = useCallback((content: string) => {
    const daxMatch = content.match(/```dax\n?([\s\S]*?)```/i);
    const mMatch = content.match(/```m\n?([\s\S]*?)```/i);
    if (daxMatch) {
      const label =
        content.split("\n")[0].replace(/^#+ /, "").slice(0, 40) ||
        "DAX Measure";
      setDaxHistory((p) =>
        [{ label, code: daxMatch[1].trim() }, ...p].slice(0, 20),
      );
    }
    if (mMatch) {
      const label =
        content.split("\n")[0].replace(/^#+ /, "").slice(0, 40) || "M Query";
      setMHistory((p) =>
        [{ label, code: mMatch[1].trim() }, ...p].slice(0, 20),
      );
    }
  }, []);

  const send = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");

    const userMsg: Msg = { id: uid(), role: "user", content: msg, time: now() };
    setMsgs((p) => [...p, userMsg]);
    setLoading(true);

    const history = [...msgs, userMsg]
      .filter((m) => m.role !== "system")
      .slice(-20)
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: history,
        }),
      });
      const data = await res.json();
      const reply =
        data.content?.map((c: any) => c.text || "").join("") ||
        "Sorry, I couldn't process that. Please try again.";
      const usage = data.usage?.output_tokens || 0;
      setTokenCount((p) => p + usage);
      extractAndSave(reply);
      setMsgs((p) => [
        ...p,
        { id: uid(), role: "assistant", content: reply, time: now() },
      ]);
    } catch {
      // Fallback
      const fallback = getFallbackResponse(msg);
      extractAndSave(fallback);
      setMsgs((p) => [
        ...p,
        { id: uid(), role: "assistant", content: fallback, time: now() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMsgs([
      {
        id: uid(),
        role: "assistant",
        content:
          "Chat cleared. Ready for your next Power BI question — what would you like to build?",
        time: now(),
      },
    ]);
    setTokenCount(0);
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "chat", label: "AI Chat", icon: "💬" },
    { id: "dax", label: `DAX Library (${daxHistory.length})`, icon: "📐" },
    { id: "mcode", label: `M Code (${mHistory.length})`, icon: "⚙️" },
    { id: "visuals", label: "Visual Guide", icon: "📊" },
    { id: "schema", label: "Schema", icon: "🗄️" },
  ];

  return (
    <div
      style={{
        fontFamily: "'DM Sans', -apple-system, sans-serif",
        background: "#070b14",
        minHeight: "100vh",
        color: "#e2e8f4",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ── HEADER ── */}
      <div
        style={{
          background: "linear-gradient(135deg, #0d1320 0%, #0a1128 100%)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          padding: "0 28px",
          display: "flex",
          alignItems: "center",
          gap: 16,
          height: 60,
          flexShrink: 0,
        }}
      >
        {/* Logo + title */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #00d4a8, #6366f1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              flexShrink: 0,
              boxShadow: "0 0 16px rgba(0,212,168,0.3)",
            }}
          >
            ⚡
          </div>
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: "#f0f4ff",
                letterSpacing: "-0.3px",
                lineHeight: 1,
              }}
            >
              Vuyo{" "}
              <span
                style={{
                  background: "linear-gradient(90deg,#00d4a8,#6366f1)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                Power BI Agent
              </span>
            </div>
            <div
              style={{
                fontSize: 10,
                color: "#4a5568",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Codevault BAaaS · South Africa
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            gap: 2,
            marginLeft: 24,
            flex: 1,
            overflowX: "auto",
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: 12,
                fontWeight: 500,
                background:
                  tab === t.id ? "rgba(0,212,168,0.12)" : "transparent",
                color: tab === t.id ? "#00d4a8" : "#8892a4",
                transition: "all 0.14s",
                whiteSpace: "nowrap",
                borderBottom:
                  tab === t.id ? "2px solid #00d4a8" : "2px solid transparent",
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: 11, color: "#4a5568" }}>
            <span style={{ color: "#00d4a8", fontWeight: 600 }}>
              {tokenCount.toLocaleString()}
            </span>{" "}
            tokens used
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11,
              color: "#4ade80",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#22c55e",
                boxShadow: "0 0 5px #22c55e",
                display: "inline-block",
              }}
            />
            Live
          </div>
          <button
            onClick={clearChat}
            style={{
              padding: "5px 12px",
              borderRadius: 7,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.07)",
              color: "#8892a4",
              fontSize: 11,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Clear
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div
        style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}
      >
        {/* ── SIDEBAR: Quick actions ── */}
        <div
          style={{
            width: 230,
            flexShrink: 0,
            background: "#0a0f1e",
            borderRight: "1px solid rgba(255,255,255,0.05)",
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              padding: "16px 14px 8px",
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#4a5568",
            }}
          >
            Quick Actions
          </div>
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setTab("chat");
                send(a.prompt);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 14px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontFamily: "inherit",
                textAlign: "left",
                width: "100%",
                color: "#8892a4",
                fontSize: 12,
                transition: "all 0.14s",
                borderRadius: 0,
                borderLeft: "2px solid transparent",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "rgba(0,212,168,0.06)";
                (e.currentTarget as HTMLElement).style.color = "#f0f4ff";
                (e.currentTarget as HTMLElement).style.borderLeftColor =
                  "#00d4a8";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background =
                  "transparent";
                (e.currentTarget as HTMLElement).style.color = "#8892a4";
                (e.currentTarget as HTMLElement).style.borderLeftColor =
                  "transparent";
              }}
            >
              <span style={{ fontSize: 16, flexShrink: 0 }}>{a.icon}</span>
              <span style={{ lineHeight: 1.3 }}>{a.label}</span>
            </button>
          ))}

          {/* Model info */}
          <div
            style={{
              marginTop: "auto",
              padding: "14px",
              borderTop: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div
              style={{
                fontSize: 10,
                color: "#374151",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Model
            </div>
            <div style={{ fontSize: 11, color: "#4a5568", lineHeight: 1.5 }}>
              claude-sonnet-4
              <br />
              <span style={{ color: "#374151" }}>Power BI specialist</span>
            </div>
          </div>
        </div>

        {/* ── MAIN PANEL ── */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            minHeight: 0,
          }}
        >
          {/* ── CHAT TAB ── */}
          {tab === "chat" && (
            <>
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "20px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 20,
                }}
              >
                {msgs.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: "flex",
                      gap: 14,
                      alignItems: "flex-start",
                      flexDirection: m.role === "user" ? "row-reverse" : "row",
                    }}
                  >
                    {/* Avatar */}
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        flexShrink: 0,
                        background:
                          m.role === "assistant"
                            ? "linear-gradient(135deg,#00d4a8,#6366f1)"
                            : "linear-gradient(135deg,#f5a623,#f59e0b)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                        boxShadow:
                          m.role === "assistant"
                            ? "0 0 12px rgba(0,212,168,0.25)"
                            : "0 0 12px rgba(245,166,35,0.25)",
                      }}
                    >
                      {m.role === "assistant" ? "⚡" : "👤"}
                    </div>

                    {/* Bubble */}
                    <div
                      style={{
                        maxWidth: "78%",
                        background:
                          m.role === "assistant"
                            ? "rgba(255,255,255,0.035)"
                            : "rgba(245,166,35,0.08)",
                        border: `1px solid ${m.role === "assistant" ? "rgba(255,255,255,0.07)" : "rgba(245,166,35,0.2)"}`,
                        borderRadius:
                          m.role === "assistant"
                            ? "4px 14px 14px 14px"
                            : "14px 4px 14px 14px",
                        padding: "14px 18px",
                      }}
                    >
                      <MessageContent
                        content={m.content}
                        onCopy={(c) => setLastCopied(c)}
                      />
                      <div
                        style={{ fontSize: 10, color: "#374151", marginTop: 8 }}
                      >
                        {m.role === "assistant" ? "Vuyo · " : ""}
                        {m.time}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Loading */}
                {loading && (
                  <div
                    style={{
                      display: "flex",
                      gap: 14,
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "linear-gradient(135deg,#00d4a8,#6366f1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                      }}
                    >
                      ⚡
                    </div>
                    <div
                      style={{
                        background: "rgba(255,255,255,0.035)",
                        border: "1px solid rgba(255,255,255,0.07)",
                        borderRadius: "4px 14px 14px 14px",
                        padding: "16px 20px",
                        display: "flex",
                        gap: 5,
                        alignItems: "center",
                      }}
                    >
                      {[0, 1, 2].map((d) => (
                        <div
                          key={d}
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: "50%",
                            background: "#00d4a8",
                            animation: "vPulse 1.2s ease-in-out infinite",
                            animationDelay: `${d * 0.2}s`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Copy toast */}
              {lastCopied && (
                <div
                  style={{
                    position: "fixed",
                    bottom: 80,
                    right: 32,
                    padding: "8px 16px",
                    background: "rgba(34,197,94,0.15)",
                    border: "1px solid rgba(34,197,94,0.3)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "#4ade80",
                    zIndex: 100,
                  }}
                >
                  ✓ Code copied to clipboard
                </div>
              )}

              {/* Input */}
              <div
                style={{
                  padding: "14px 28px 20px",
                  borderTop: "1px solid rgba(255,255,255,0.05)",
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-end",
                  background: "rgba(0,0,0,0.2)",
                }}
              >
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder="Ask me about DAX measures, Power Query M, data models, visualisations… (Enter to send)"
                  rows={1}
                  style={{
                    flex: 1,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 12,
                    padding: "12px 16px",
                    color: "#e2e8f4",
                    fontSize: 13.5,
                    fontFamily: "inherit",
                    resize: "none",
                    outline: "none",
                    lineHeight: 1.5,
                    transition: "border-color 0.15s",
                  }}
                  onFocus={(e) =>
                    (e.target.style.borderColor = "rgba(0,212,168,0.4)")
                  }
                  onBlur={(e) =>
                    (e.target.style.borderColor = "rgba(255,255,255,0.07)")
                  }
                />
                <button
                  onClick={() => send()}
                  disabled={!input.trim() || loading}
                  style={{
                    height: 44,
                    width: 44,
                    borderRadius: 10,
                    border: "none",
                    cursor: "pointer",
                    background:
                      input.trim() && !loading
                        ? "linear-gradient(135deg,#00d4a8,#06b6d4)"
                        : "rgba(255,255,255,0.05)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 18,
                    transition: "all 0.15s",
                    flexShrink: 0,
                    boxShadow:
                      input.trim() && !loading
                        ? "0 4px 16px rgba(0,212,168,0.3)"
                        : "none",
                  }}
                >
                  {loading ? "⏳" : "↑"}
                </button>
              </div>
            </>
          )}

          {/* ── DAX LIBRARY TAB ── */}
          {tab === "dax" && (
            <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
              <div style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#f0f4ff",
                    letterSpacing: "-0.4px",
                    marginBottom: 4,
                  }}
                >
                  DAX Library
                </div>
                <div style={{ fontSize: 13, color: "#4a5568" }}>
                  All DAX measures generated in this session. Click to copy.
                </div>
              </div>

              {daxHistory.length === 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "60px 0",
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 48, opacity: 0.3 }}>📐</div>
                  <div style={{ color: "#4a5568", fontSize: 14 }}>
                    No DAX measures yet
                  </div>
                  <div style={{ color: "#374151", fontSize: 12 }}>
                    Generate some via the chat or quick actions
                  </div>
                  <button
                    onClick={() => {
                      setTab("chat");
                      send(
                        "Write a complete set of financial KPI DAX measures: Total Revenue, Total Expenses, Net Profit, Profit Margin %, YTD Revenue, Revenue vs PY",
                      );
                    }}
                    style={{
                      marginTop: 8,
                      padding: "8px 18px",
                      background: "rgba(245,166,35,0.12)",
                      border: "1px solid rgba(245,166,35,0.25)",
                      borderRadius: 9,
                      color: "#f5a623",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Generate Starter Pack →
                  </button>
                </div>
              ) : (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 16 }}
                >
                  {daxHistory.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        background: "rgba(255,255,255,0.03)",
                        border: "1px solid rgba(245,166,35,0.15)",
                        borderRadius: 12,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          padding: "12px 16px",
                          background: "rgba(245,166,35,0.05)",
                          borderBottom: "1px solid rgba(245,166,35,0.1)",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#f5a623",
                          }}
                        >
                          📐 {item.label}
                        </span>
                      </div>
                      <CodeBlock
                        code={item.code}
                        lang="dax"
                        onCopy={(c) => setLastCopied(c)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── M CODE TAB ── */}
          {tab === "mcode" && (
            <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
              <div style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#f0f4ff",
                    letterSpacing: "-0.4px",
                    marginBottom: 4,
                  }}
                >
                  Power Query M Library
                </div>
                <div style={{ fontSize: 13, color: "#4a5568" }}>
                  All M code transformations generated in this session.
                </div>
              </div>
              {mHistory.length === 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "60px 0",
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 48, opacity: 0.3 }}>⚙️</div>
                  <div style={{ color: "#4a5568", fontSize: 14 }}>
                    No M code yet
                  </div>
                  <button
                    onClick={() => {
                      setTab("chat");
                      send(
                        "Write Power Query M code to transform a raw CSV with Date, Description, Amount, Reference columns into a clean financial transactions table with proper types, category detection, and error handling",
                      );
                    }}
                    style={{
                      marginTop: 8,
                      padding: "8px 18px",
                      background: "rgba(74,158,255,0.12)",
                      border: "1px solid rgba(74,158,255,0.25)",
                      borderRadius: 9,
                      color: "#4a9eff",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Generate CSV Transform →
                  </button>
                </div>
              ) : (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 16 }}
                >
                  {mHistory.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        background: "rgba(255,255,255,0.03)",
                        border: "1px solid rgba(74,158,255,0.15)",
                        borderRadius: 12,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          padding: "12px 16px",
                          background: "rgba(74,158,255,0.05)",
                          borderBottom: "1px solid rgba(74,158,255,0.1)",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#4a9eff",
                          }}
                        >
                          ⚙️ {item.label}
                        </span>
                      </div>
                      <CodeBlock
                        code={item.code}
                        lang="m"
                        onCopy={(c) => setLastCopied(c)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── VISUAL GUIDE TAB ── */}
          {tab === "visuals" && (
            <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
              <div style={{ marginBottom: 24 }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#f0f4ff",
                    letterSpacing: "-0.4px",
                    marginBottom: 4,
                  }}
                >
                  Visualisation Guide
                </div>
                <div style={{ fontSize: 13, color: "#4a5568" }}>
                  Recommended Power BI visuals for Codevault financial
                  dashboards
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: 14,
                }}
              >
                {[
                  {
                    icon: "📊",
                    title: "Revenue KPI Card",
                    type: "Card Visual",
                    desc: "Use for: Total Revenue, Net Profit, Margin %",
                    fields:
                      "Measure: [Total Revenue], Comparison: [Revenue PY]",
                    tips: "Enable conditional formatting — green if ↑, red if ↓. Add trend sparkline.",
                    color: "#00d4a8",
                  },
                  {
                    icon: "📈",
                    title: "Revenue Trend",
                    type: "Line Chart",
                    desc: "Use for: Monthly/quarterly revenue over time",
                    fields: "X: Date[Month], Y: [Total Revenue], [Revenue PY]",
                    tips: "Add forecast line for next 3 months. Use area chart variant for impact.",
                    color: "#4a9eff",
                  },
                  {
                    icon: "📉",
                    title: "Expense Breakdown",
                    type: "Donut Chart",
                    desc: "Use for: Expense categories as % of total",
                    fields: "Legend: Category, Values: [Total Expenses]",
                    tips: "Limit to top 6 categories. Use % labels. Align colours to brand.",
                    color: "#f5a623",
                  },
                  {
                    icon: "🏆",
                    title: "Client Revenue",
                    type: "Bar Chart",
                    desc: "Use for: Revenue by client, top N",
                    fields: "Y: Client[Name], X: [Total Revenue], TopN filter",
                    tips: "Sort descending. Add data label %. Use RANKX measure for dynamic top N.",
                    color: "#a78bfa",
                  },
                  {
                    icon: "💧",
                    title: "Cash Flow Waterfall",
                    type: "Waterfall",
                    desc: "Use for: Inflows, outflows, net position",
                    fields:
                      "Category: Type, Y: [Net Amount], Breakdown: Direction",
                    tips: "Colour inflows green, outflows red. Add running total line overlay.",
                    color: "#22c55e",
                  },
                  {
                    icon: "📅",
                    title: "Sales Heatmap",
                    type: "Matrix",
                    desc: "Use for: Revenue by week/day patterns",
                    fields:
                      "Rows: Date[DayOfWeek], Cols: Date[WeekNum], Values: [Revenue]",
                    tips: "Apply background colour scale. Identifies seasonal patterns instantly.",
                    color: "#f0c060",
                  },
                  {
                    icon: "🗺️",
                    title: "SA Provincial Map",
                    type: "Filled Map",
                    desc: "Use for: Revenue/client density by province",
                    fields:
                      "Location: Client[Province], Colour: [Total Revenue]",
                    tips: "Set map style to Dark. Use bubble map if data is sparse.",
                    color: "#06b6d4",
                  },
                  {
                    icon: "📋",
                    title: "Transaction Table",
                    type: "Table/Matrix",
                    desc: "Use for: Detailed transaction drill-through",
                    fields: "All transaction columns, sorted by Date desc",
                    tips: "Add conditional formatting on Amount and Status columns. Enable drill-through.",
                    color: "#ff4d6d",
                  },
                ].map((v) => (
                  <div
                    key={v.title}
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: `1px solid ${v.color}25`,
                      borderRadius: 12,
                      padding: 18,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 10,
                      }}
                    >
                      <span style={{ fontSize: 24 }}>{v.icon}</span>
                      <div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "#f0f4ff",
                          }}
                        >
                          {v.title}
                        </div>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            padding: "1px 7px",
                            borderRadius: 20,
                            background: `${v.color}18`,
                            color: v.color,
                          }}
                        >
                          {v.type}
                        </span>
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "#8892a4",
                        marginBottom: 8,
                      }}
                    >
                      {v.desc}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "#4a5568",
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ color: "#374151", fontWeight: 600 }}>
                        Fields:{" "}
                      </span>
                      {v.fields}
                    </div>
                    <div style={{ fontSize: 11, color: "#4a5568" }}>
                      <span style={{ color: "#00d4a8", fontWeight: 600 }}>
                        💡{" "}
                      </span>
                      {v.tips}
                    </div>
                    <button
                      onClick={() => {
                        setTab("chat");
                        send(
                          `Give me detailed Power BI setup instructions for the ${v.title} visual including DAX measures, field configuration, and formatting settings`,
                        );
                      }}
                      style={{
                        marginTop: 12,
                        padding: "5px 12px",
                        background: `${v.color}10`,
                        border: `1px solid ${v.color}25`,
                        borderRadius: 7,
                        color: v.color,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Generate Setup →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── SCHEMA TAB ── */}
          {tab === "schema" && (
            <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 24,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: "#f0f4ff",
                      letterSpacing: "-0.4px",
                      marginBottom: 4,
                    }}
                  >
                    Data Model Schema
                  </div>
                  <div style={{ fontSize: 13, color: "#4a5568" }}>
                    Recommended star schema for Codevault Power BI reports
                  </div>
                </div>
                <button
                  onClick={() => {
                    setTab("chat");
                    send(
                      "Generate complete DAX measures for all tables in the Codevault star schema: Fact_Transactions, Dim_Date, Dim_Client, Dim_Product",
                    );
                  }}
                  style={{
                    padding: "8px 16px",
                    background: "rgba(0,212,168,0.1)",
                    border: "1px solid rgba(0,212,168,0.25)",
                    borderRadius: 9,
                    color: "#00d4a8",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Generate All Measures →
                </button>
              </div>

              {/* Relationship diagram (text-based) */}
              <div
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 20,
                  fontSize: 12,
                  fontFamily: "monospace",
                  color: "#4a5568",
                  lineHeight: 1.8,
                }}
              >
                <div
                  style={{
                    color: "#00d4a8",
                    fontWeight: 700,
                    marginBottom: 8,
                    fontSize: 11,
                    letterSpacing: "0.08em",
                  }}
                >
                  STAR SCHEMA RELATIONSHIPS
                </div>
                <div>
                  Dim_Date{" "}
                  <span style={{ color: "#374151" }}>──────────────────┐</span>
                </div>
                <div>
                  Dim_Client{" "}
                  <span style={{ color: "#374151" }}>──────────────────┤</span>{" "}
                  <span style={{ color: "#f5a623", fontWeight: 700 }}>
                    Fact_Transactions
                  </span>
                </div>
                <div>
                  Dim_Product{" "}
                  <span style={{ color: "#374151" }}>─────────────────┤</span>
                </div>
                <div style={{ marginTop: 6, color: "#374151", fontSize: 11 }}>
                  All dimension tables use 1:* relationship on Key columns
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: 14,
                }}
              >
                {SAMPLE_SCHEMA.map((table) => (
                  <div
                    key={table.name}
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: table.name.startsWith("Fact")
                        ? "1px solid rgba(245,166,35,0.25)"
                        : "1px solid rgba(0,212,168,0.15)",
                      borderRadius: 12,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "12px 16px",
                        background: table.name.startsWith("Fact")
                          ? "rgba(245,166,35,0.06)"
                          : "rgba(0,212,168,0.06)",
                        borderBottom: "1px solid rgba(255,255,255,0.05)",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 14 }}>
                        {table.name.startsWith("Fact") ? "📊" : "📋"}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: table.name.startsWith("Fact")
                            ? "#f5a623"
                            : "#00d4a8",
                        }}
                      >
                        {table.name}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          color: "#4a5568",
                          marginLeft: "auto",
                        }}
                      >
                        {table.columns.length} columns
                      </span>
                    </div>
                    <table
                      style={{ width: "100%", borderCollapse: "collapse" }}
                    >
                      <thead>
                        <tr
                          style={{
                            borderBottom: "1px solid rgba(255,255,255,0.04)",
                          }}
                        >
                          {["Column", "Type", "Description"].map((h) => (
                            <th
                              key={h}
                              style={{
                                padding: "7px 12px",
                                textAlign: "left",
                                fontSize: 10,
                                fontWeight: 600,
                                color: "#374151",
                                letterSpacing: "0.06em",
                                textTransform: "uppercase",
                              }}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.columns.map((col, i) => (
                          <tr
                            key={col.name}
                            style={{
                              borderBottom:
                                i < table.columns.length - 1
                                  ? "1px solid rgba(255,255,255,0.03)"
                                  : "none",
                            }}
                          >
                            <td
                              style={{
                                padding: "7px 12px",
                                fontSize: 12,
                                fontFamily: "monospace",
                                color: "#a78bfa",
                              }}
                            >
                              {col.name}
                            </td>
                            <td style={{ padding: "7px 12px", fontSize: 11 }}>
                              <span
                                style={{
                                  padding: "1px 6px",
                                  borderRadius: 4,
                                  fontSize: 10,
                                  fontWeight: 600,
                                  background:
                                    {
                                      Integer: "rgba(74,158,255,0.12)",
                                      Text: "rgba(34,197,94,0.12)",
                                      Decimal: "rgba(245,166,35,0.12)",
                                      Date: "rgba(0,212,168,0.12)",
                                      Boolean: "rgba(167,139,250,0.12)",
                                    }[col.type] || "rgba(255,255,255,0.06)",
                                  color:
                                    {
                                      Integer: "#4a9eff",
                                      Text: "#4ade80",
                                      Decimal: "#f5a623",
                                      Date: "#00d4a8",
                                      Boolean: "#a78bfa",
                                    }[col.type] || "#8892a4",
                                }}
                              >
                                {col.type}
                              </span>
                            </td>
                            <td
                              style={{
                                padding: "7px 12px",
                                fontSize: 11,
                                color: "#4a5568",
                              }}
                            >
                              {col.desc}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes vPulse {
          0%,80%,100% { transform: scale(0.75); opacity: 0.4; }
          40%          { transform: scale(1);    opacity: 1;   }
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 2px; }
      `}</style>
    </div>
  );
}

// ── Fallback responses ────────────────────────────────────────────────────────
function getFallbackResponse(input: string): string {
  const l = input.toLowerCase();

  if (l.includes("revenue") && l.includes("dax"))
    return `## Total Revenue Measures

\`\`\`dax
-- Basic Total Revenue
Total Revenue = 
    SUMX(
        Fact_Transactions,
        IF(Fact_Transactions[Type] = "Invoice" && Fact_Transactions[Status] = "Paid",
           Fact_Transactions[Amount], 0)
    )

-- Year-to-Date Revenue  
Revenue YTD = 
    TOTALYTD([Total Revenue], Dim_Date[Date])

-- Revenue Previous Year
Revenue PY = 
    CALCULATE([Total Revenue], SAMEPERIODLASTYEAR(Dim_Date[Date]))

-- Revenue % Change vs PY
Revenue vs PY % = 
    DIVIDE([Total Revenue] - [Revenue PY], [Revenue PY], 0)

-- Revenue Running Total
Revenue Running Total = 
    CALCULATE(
        [Total Revenue],
        FILTER(
            ALL(Dim_Date),
            Dim_Date[Date] <= MAX(Dim_Date[Date])
        )
    )
\`\`\`

**Explanation:**
- **Total Revenue** filters for paid invoices only using SUMX
- **Revenue YTD** uses TOTALYTD for automatic year reset
- **Revenue PY** uses SAMEPERIODLASTYEAR for parallel period comparison
- **% Change** uses DIVIDE with 0 as fallback to avoid division errors`;

  if (l.includes("vat"))
    return `## South African VAT Measures (15%)

\`\`\`dax
-- Output VAT (collected from clients)
Output VAT = 
    SUMX(
        FILTER(Fact_Transactions, NOT Fact_Transactions[IsVATExempt]),
        Fact_Transactions[Amount] * 0.15
    )

-- Input VAT (paid on expenses)
Input VAT = 
    SUMX(
        FILTER(Fact_Transactions, Fact_Transactions[Type] = "Expense"),
        ABS(Fact_Transactions[Amount]) * 0.15
    )

-- Net VAT Payable to SARS
Net VAT Payable = 
    [Output VAT] - [Input VAT]

-- Revenue Exclusive of VAT
Revenue Excl VAT = 
    DIVIDE([Total Revenue], 1.15)

-- VAT as % of Revenue
VAT Rate Check = 
    DIVIDE([Output VAT], [Revenue Excl VAT])
\`\`\`

**SA VAT Notes:**
- Current VAT rate: **15%** (updated May 2025)
- VAT returns due on the **25th** of each month
- Standard-rated vs zero-rated supplies handled via IsVATExempt flag`;

  if (l.includes("time intelligence") || l.includes("ytd") || l.includes("mtd"))
    return `## Complete Time Intelligence Measures

\`\`\`dax
-- Month-to-Date
Revenue MTD = TOTALMTD([Total Revenue], Dim_Date[Date])

-- Quarter-to-Date  
Revenue QTD = TOTALQTD([Total Revenue], Dim_Date[Date])

-- Year-to-Date
Revenue YTD = TOTALYTD([Total Revenue], Dim_Date[Date])

-- Previous Month
Revenue PM = 
    CALCULATE([Total Revenue], PREVIOUSMONTH(Dim_Date[Date]))

-- Previous Quarter
Revenue PQ = 
    CALCULATE([Total Revenue], PREVIOUSQUARTER(Dim_Date[Date]))

-- Previous Year
Revenue PY = 
    CALCULATE([Total Revenue], SAMEPERIODLASTYEAR(Dim_Date[Date]))

-- Rolling 12 Months
Revenue R12M = 
    CALCULATE(
        [Total Revenue],
        DATESINPERIOD(Dim_Date[Date], LASTDATE(Dim_Date[Date]), -12, MONTH)
    )

-- MoM Growth %
MoM Growth = 
    DIVIDE([Total Revenue] - [Revenue PM], [Revenue PM], 0)

-- YoY Growth %
YoY Growth = 
    DIVIDE([Total Revenue] - [Revenue PY], [Revenue PY], 0)
\`\`\`

All measures depend on a proper **Dim_Date** table marked as a date table in Power BI.`;

  if (
    l.includes("m code") ||
    l.includes("power query") ||
    l.includes("transform")
  )
    return `## Power Query M — Financial CSV Transform

\`\`\`m
let
    // 1. Load source CSV
    Source = Csv.Document(
        File.Contents("transactions.csv"),
        [Delimiter=",", Columns=7, Encoding=65001, QuoteStyle=QuoteStyle.None]
    ),
    
    // 2. Promote headers
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    
    // 3. Set correct data types
    TypedTable = Table.TransformColumnTypes(Headers, {
        {"Date",      type date},
        {"Amount",    type number},
        {"Reference", type text},
        {"Client",    type text},
        {"Type",      type text},
        {"Status",    type text},
        {"Description", type text}
    }),
    
    // 4. Detect transaction direction
    WithDirection = Table.AddColumn(TypedTable, "Direction",
        each if [Amount] > 0 then "Inflow" else "Outflow", type text),
    
    // 5. Auto-categorise expenses
    WithCategory = Table.AddColumn(WithDirection, "Category",
        each if Text.Contains(Text.Lower([Description]), "salary") or 
                Text.Contains(Text.Lower([Description]), "payroll") then "Payroll"
             else if Text.Contains(Text.Lower([Description]), "aws") or 
                     Text.Contains(Text.Lower([Description]), "cloud") then "Cloud"
             else if Text.Contains(Text.Lower([Description]), "rent") or 
                     Text.Contains(Text.Lower([Description]), "office") then "Office"
             else if Text.Contains(Text.Lower([Description]), "saas") or 
                     Text.Contains(Text.Lower([Description]), "software") then "Software"
             else "Other", type text),
    
    // 6. Add month key for relationships
    WithMonthKey = Table.AddColumn(WithCategory, "MonthKey",
        each Date.Year([Date]) * 100 + Date.Month([Date]), Int32.Type),
    
    // 7. Calculate VAT column (15% SA VAT)
    WithVAT = Table.AddColumn(WithMonthKey, "VATAmount",
        each [Amount] * 0.15, type number),
    
    // 8. Remove nulls and errors
    CleanTable = Table.SelectRows(WithVAT, 
        each [Amount] <> null and [Date] <> null),
    
    // 9. Sort by date descending
    Sorted = Table.Sort(CleanTable, {{"Date", Order.Descending}})
in
    Sorted
\`\`\`

**Steps explained:**
1. Load CSV with UTF-8 encoding
2. Auto-promote headers
3. Set proper types for all columns
4. Add direction (Inflow/Outflow)
5. Auto-categorise by keyword matching
6. Add MonthKey for Dim_Date relationships
7. Calculate 15% SA VAT per transaction
8. Remove null rows
9. Sort newest first`;

  return `## Power BI Agent Ready ⚡

I can help you with:

**DAX Measures**
- KPI measures (Revenue, Profit, Margin %)
- Time intelligence (MTD, QTD, YTD, PY, R12M)
- SA-specific (VAT at 15%, BEE scoring, SARS metrics)
- Rankings, percentages, conditional measures

**Power Query M Code**
- CSV/Excel transformation pipelines
- Data cleaning and type conversion
- Auto-categorisation logic
- Multi-source data merging

**Data Model Design**
- Star schema recommendations
- Relationship optimisation
- Calculated columns vs measures
- Performance best practices

**Try asking:**
- "Write a DAX measure for profit margin with YTD"
- "Generate M code to clean my bank statement CSV"
- "Design a star schema for my business data"
- "What visuals should I use for cash flow reporting?"`;
}
