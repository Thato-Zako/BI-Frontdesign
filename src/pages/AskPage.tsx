import { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Sparkles,
  TrendingUp,
  FileText,
  HelpCircle,
  Zap,
} from "lucide-react";

type Message = { role: "user" | "assistant"; text: string; time: string };

const SUGGESTED = [
  { icon: TrendingUp, label: "Analyse my revenue trend" },
  { icon: FileText, label: "Summarise this month's P&L" },
  { icon: Zap, label: "Which clients owe me money?" },
  { icon: HelpCircle, label: "How do I improve my profit margin?" },
];

const R: Record<string, string> = {
  default:
    "Hi! I'm **Vuyo**, your Codevault AI business analyst 👋\n\nI can help you understand your financials, analyse trends, and give actionable insights. Try asking me about your revenue, expenses, outstanding invoices, or compliance status.",
  revenue:
    "📈 Your revenue is **R 421,000** this month — up **12.4%** from last month (R 374,700).\n\nYour strongest income comes from client retainers. I recommend converting your 2 outstanding invoices worth **R 157,500** to further improve cash flow.",
  profit:
    "💰 Net profit is **R 174,000** with a margin of **41.3%** — well above the SA SME average of 28–32%.\n\nYou're exceeding your 40% target. To push higher, review SaaS subscriptions (R 8,200/month) and cloud costs (R 12,400/month).",
  expenses:
    "📊 Total expenses this month: **R 247,000**\n\n• Payroll: R 67,000 (27%)\n• Cloud/Infrastructure: R 12,400 (5%)\n• SaaS Subscriptions: R 8,200 (3.3%)\n\nPayroll is healthy at under 30% of revenue. Cloud costs grew 8.1% month-on-month — worth watching.",
  invoice:
    "⚠️ You have **2 outstanding invoices** totalling **R 157,500** — both overdue.\n\nRecommended actions:\n1. Send a payment reminder today\n2. Offer a 2% early-payment discount\n3. Escalate to formal demand after 7 days\n\nWould you like help drafting a reminder email?",
  margin:
    "To improve your 41.3% margin further:\n\n1. Renegotiate cloud contracts (15–20% potential saving)\n2. Audit recurring SaaS tools — consolidate overlapping ones\n3. Increase retainer rates 8–10% at next renewal\n4. Automate billing to cut admin time",
  popia:
    "✅ Your account is **POPIA compliant** with a score of **98/100**.\n\nAll customer data is processed per POPIA regulations. Next scheduled compliance review: Q3 2026.",
  vat: "📋 Next VAT return due: **25 March 2026**\n\nEstimated net payable: **R 22,620**. Ensure all invoices are reconciled before submission. I can generate a VAT summary report if you need one.",
  cashflow:
    "💧 Cash flow looks healthy overall.\n\n• Inflows this month: R 421,000\n• Outflows: R 247,000\n• Net: +R 174,000\n\nRisk: R 157,500 in overdue receivables. If uncollected, next month's free cash drops significantly. Chase those invoices now.",
};

function getResponse(input: string): string {
  const l = input.toLowerCase();
  if (l.includes("revenue") || l.includes("income")) return R.revenue;
  if (
    l.includes("profit") ||
    l.includes("margin") ||
    l.includes("p&l") ||
    l.includes("improve")
  )
    return R.profit;
  if (l.includes("expense") || l.includes("cost")) return R.expenses;
  if (
    l.includes("invoice") ||
    l.includes("outstanding") ||
    l.includes("owe") ||
    l.includes("client")
  )
    return R.invoice;
  if (l.includes("cash") || l.includes("flow")) return R.cashflow;
  if (l.includes("popia") || l.includes("compliance")) return R.popia;
  if (l.includes("vat") || l.includes("sars") || l.includes("tax"))
    return R.vat;
  if (l.includes("summar") || l.includes("month") || l.includes("overview"))
    return R.profit;
  return R.default;
}

function Bubble({ text }: { text: string }) {
  return (
    <div
      style={{
        fontSize: 13,
        color: "var(--text-primary,#f0f4ff)",
        lineHeight: 1.65,
      }}
    >
      {text.split("\n").map((line, i) => {
        const html = line.replace(
          /\*\*(.*?)\*\*/g,
          "<strong style='color:#f0f4ff'>$1</strong>",
        );
        return (
          <p
            key={i}
            style={{ margin: "1px 0" }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </div>
  );
}

export function AskPage() {
  const now = () =>
    new Date().toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
    });
  const [msgs, setMsgs] = useState<Message[]>([
    {
      role: "assistant",
      text: "Hi! I'm **Vuyo**, your Codevault AI business analyst 👋\n\nAsk me anything about your revenue, expenses, invoices, cash flow, POPIA compliance, or VAT. I'm here to help you make smarter decisions.",
      time: now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [showSuggested, setShowSuggested] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, typing]);

  const send = (text?: string) => {
    const msg = (text || input).trim();
    if (!msg) return;
    setShowSuggested(false);
    setMsgs((p) => [...p, { role: "user", text: msg, time: now() }]);
    setInput("");
    setTyping(true);
    setTimeout(
      () => {
        setTyping(false);
        setMsgs((p) => [
          ...p,
          { role: "assistant", text: getResponse(msg), time: now() },
        ]);
      },
      900 + Math.random() * 700,
    );
  };

  const cardBase: React.CSSProperties = {
    background: "var(--cv-card-bg,#111827)",
    border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
    borderRadius: 14,
  };

  return (
    <div
      className="cv-content"
      style={{
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 32px)",
        paddingBottom: 0,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 11,
            background: "linear-gradient(135deg,#00d4a8,#6366f1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Sparkles size={19} color="#fff" />
        </div>
        <div>
          <h1 className="cv-page-title" style={{ marginBottom: 0 }}>
            Ask Vuyo
          </h1>
          <p className="cv-page-subtitle" style={{ marginTop: 1 }}>
            AI-powered business analyst · South Africa focused
          </p>
        </div>
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 12px",
            borderRadius: 20,
            fontSize: 12,
            background: "rgba(34,197,94,0.1)",
            color: "#4ade80",
            border: "1px solid rgba(34,197,94,0.2)",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "#22c55e",
              boxShadow: "0 0 6px #22c55e",
              display: "inline-block",
            }}
          />
          Online
        </div>
      </div>

      {/* Suggested prompts */}
      {showSuggested && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,1fr)",
            gap: 10,
            marginBottom: 16,
          }}
        >
          {SUGGESTED.map((s) => (
            <button
              key={s.label}
              onClick={() => send(s.label)}
              style={{
                ...cardBase,
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                cursor: "pointer",
                textAlign: "left",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "rgba(0,212,168,0.35)";
                el.style.background = "var(--cv-card-hover,#151e2e)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor =
                  "var(--border-light,rgba(255,255,255,0.07))";
                el.style.background = "var(--cv-card-bg,#111827)";
              }}
            >
              <s.icon size={16} color="#00d4a8" />
              <span
                style={{
                  fontSize: 12,
                  color: "var(--text-secondary,#8892a4)",
                  lineHeight: 1.4,
                }}
              >
                {s.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Chat */}
      <div
        style={{
          ...cardBase,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          minHeight: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {msgs.map((m, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
                flexDirection: m.role === "user" ? "row-reverse" : "row",
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background:
                    m.role === "assistant"
                      ? "linear-gradient(135deg,#00d4a8,#6366f1)"
                      : "linear-gradient(135deg,#6366f1,#a78bfa)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {m.role === "assistant" ? (
                  <Bot size={15} color="#fff" />
                ) : (
                  <User size={15} color="#fff" />
                )}
              </div>
              <div
                style={{
                  maxWidth: "72%",
                  background:
                    m.role === "assistant"
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(0,212,168,0.08)",
                  border: `1px solid ${m.role === "assistant" ? "var(--border-light,rgba(255,255,255,0.07))" : "rgba(0,212,168,0.2)"}`,
                  borderRadius:
                    m.role === "assistant"
                      ? "4px 14px 14px 14px"
                      : "14px 4px 14px 14px",
                  padding: "12px 16px",
                }}
              >
                <Bubble text={m.text} />
                <div
                  style={{
                    fontSize: 10,
                    color: "var(--text-muted,#4a5568)",
                    marginTop: 7,
                  }}
                >
                  {m.role === "assistant" ? "Vuyo · " : ""}
                  {m.time}
                </div>
              </div>
            </div>
          ))}
          {typing && (
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background: "linear-gradient(135deg,#00d4a8,#6366f1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Bot size={15} color="#fff" />
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border:
                    "1px solid var(--border-light,rgba(255,255,255,0.07))",
                  borderRadius: "4px 14px 14px 14px",
                  padding: "14px 18px",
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
                      animation: "vuyoPulse 1.2s ease-in-out infinite",
                      animationDelay: `${d * 0.2}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid var(--border-light,rgba(255,255,255,0.07))",
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask about revenue, expenses, invoices, VAT, POPIA… (Enter to send)"
            rows={1}
            style={{
              flex: 1,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
              borderRadius: 10,
              padding: "10px 14px",
              color: "var(--text-primary,#f0f4ff)",
              fontSize: 13,
              fontFamily: "inherit",
              resize: "none",
              outline: "none",
              lineHeight: 1.5,
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "rgba(0,212,168,0.4)")
            }
            onBlur={(e) =>
              (e.target.style.borderColor =
                "var(--border-light,rgba(255,255,255,0.07))")
            }
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || typing}
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              background:
                input.trim() && !typing ? "#00d4a8" : "rgba(255,255,255,0.06)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.15s",
            }}
          >
            <Send
              size={16}
              color={input.trim() && !typing ? "#080c14" : "#4a5568"}
            />
          </button>
        </div>
      </div>
      <style>{`@keyframes vuyoPulse{0%,80%,100%{transform:scale(0.75);opacity:0.4}40%{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}
