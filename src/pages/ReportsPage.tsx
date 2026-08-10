import { useState, useEffect } from "react";
import {
  Download,
  Share2,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  Trash2,
  Calendar,
  X,
  Copy,
  CheckCheck,
  FileText,
  Mail,
} from "lucide-react";
import { api } from "../services/api";

const card: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border-light)",
  borderRadius: 14,
};
const label: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--text-muted,#4a5568)",
  marginBottom: 6,
};
const muted: React.CSSProperties = {
  fontSize: 12,
  color: "var(--text-muted,#4a5568)",
};

const TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  Financial: { bg: "rgba(0,212,168,0.1)", color: "#00d4a8" },
  Sales: { bg: "rgba(167,139,250,0.1)", color: "#a78bfa" },
  Tax: { bg: "rgba(245,166,35,0.1)", color: "#f5a623" },
  Compliance: { bg: "rgba(34,197,94,0.1)", color: "#22c55e" },
  Executive: { bg: "rgba(255,77,109,0.1)", color: "#ff4d6d" },
  "BI Export": { bg: "rgba(74,158,255,0.1)", color: "#4a9eff" },
};

type Template = {
  id: string;
  name: string;
  type: string;
  icon: string;
  desc: string;
};
type ReportEntry = {
  id: string;
  name: string;
  type: string;
  icon: string;
  format: string;
  generated_by: string;
  generated_at: string;
  size_kb: number;
  share_link?: string;
};
type Schedule = {
  id: string;
  name: string;
  frequency: string;
  format: string;
  recipients: string[];
  next_run: string;
  active: boolean;
};

export function ReportsPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [reports, setReports] = useState<ReportEntry[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  const [showGenModal, setShowGenModal] = useState(false);
  const [genTemplate, setGenTemplate] = useState<Template | null>(null);
  const [genFormat, setGenFormat] = useState("pdf");
  const [generating, setGenerating] = useState(false);
  const [generatedMsg, setGeneratedMsg] = useState("");

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [schedTemplate, setSchedTemplate] = useState<Template | null>(null);
  const [schedFreq, setSchedFreq] = useState("monthly");
  const [schedEmails, setSchedEmails] = useState("");
  const [scheduling, setScheduling] = useState(false);

  const [shareModalId, setShareModalId] = useState<string | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const types = [
    "All",
    "Financial",
    "Sales",
    "Tax",
    "Compliance",
    "Executive",
    "BI Export",
  ];

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tRes, rRes, sRes] = await Promise.all([
        api.get("/reports/templates"),
        api.get("/reports/"),
        api.get("/reports/schedules"),
      ]);
      setTemplates(tRes.data);
      setReports(rRes.data);
      setSchedules(sRes.data);
    } catch {
      setError("Could not load reports. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredReports =
    filter === "All" ? reports : reports.filter((r) => r.type === filter);

  const openGenerate = (t: Template) => {
    setGenTemplate(t);
    setGenFormat("pdf");
    setShowGenModal(true);
  };

  const handleGenerate = async () => {
    if (!genTemplate) return;
    setGenerating(true);
    try {
      const { data } = await api.post("/reports/generate", {
        template_id: genTemplate.id,
        format: genFormat,
      });
      setReports((prev) => [data.report, ...prev]);
      setGeneratedMsg(`"${genTemplate.name}" generated successfully.`);
      setShowGenModal(false);
      setTimeout(() => setGeneratedMsg(""), 4000);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to generate report.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (report: ReportEntry) => {
    try {
      const res = await api.get(
        `/reports/${report.id}/download?fmt=${report.format}`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${report.name.replace(/\s+/g, "_")}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to download report.");
    }
  };

  const handleShare = async (reportId: string) => {
    try {
      const { data } = await api.post(`/reports/${reportId}/share`);
      setShareLink(data.share_link);
      setShareModalId(reportId);
      setCopied(false);
    } catch {
      setError("Failed to create share link.");
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async (reportId: string) => {
    try {
      await api.delete(`/reports/${report.id}`);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch {
      setError("Failed to delete report.");
    }
  };

  const openSchedule = (t: Template) => {
    setSchedTemplate(t);
    setSchedFreq("monthly");
    setSchedEmails("");
    setShowScheduleModal(true);
  };

  const handleCreateSchedule = async () => {
    if (!schedTemplate) return;
    setScheduling(true);
    try {
      const recipients = schedEmails
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean);
      const { data } = await api.post("/reports/schedules", {
        template_id: schedTemplate.id,
        frequency: schedFreq,
        format: "pdf",
        recipients,
      });
      setSchedules((prev) => [...prev, data.schedule]);
      setShowScheduleModal(false);
    } catch {
      setError("Failed to create schedule.");
    } finally {
      setScheduling(false);
    }
  };

  const removeSchedule = async (id: string) => {
    try {
      await api.delete(`/reports/schedules/${id}`);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Failed to remove schedule.");
    }
  };

  const handlePowerBIExport = async () => {
    try {
      const res = await api.get("/reports/powerbi-export", {
        responseType: "blob",
      });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "codevault_powerbi_dataset.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to export Power BI dataset.");
    }
  };

  const kpis = [
    {
      label: "Reports Generated",
      value: String(reports.length),
      sub: "All time",
      color: "#00d4a8",
    },
    {
      label: "Last Generated",
      value: reports[0]
        ? new Date(reports[0].generated_at).toLocaleDateString("en-ZA", {
            day: "2-digit",
            month: "short",
          })
        : "—",
      sub: reports[0]?.generated_by || "No reports yet",
      color: "#22c55e",
    },
    {
      label: "Scheduled",
      value: String(schedules.length),
      sub: "Auto-generate",
      color: "#a78bfa",
    },
    {
      label: "Storage Used",
      value: `${reports.reduce((s, r) => s + (r.size_kb || 0), 0).toFixed(1)} KB`,
      sub: "of 10 GB",
      color: "#4a9eff",
    },
  ];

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
          <h1 className="cv-page-title">Reports</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
            Generate, download, share, and schedule reports
          </p>
        </div>
        <button
          onClick={loadAll}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            padding: "8px 14px",
            borderRadius: 9,
            border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
            background: "rgba(255,255,255,0.03)",
            color: "var(--text-muted,#4a5568)",
            cursor: "pointer",
            fontSize: 12,
            fontFamily: "inherit",
          }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {generatedMsg && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 16px",
            background: "rgba(34,197,94,0.1)",
            border: "1px solid rgba(34,197,94,0.2)",
            borderRadius: 10,
            marginBottom: 20,
            fontSize: 13,
            color: "#4ade80",
          }}
        >
          <CheckCircle size={15} /> {generatedMsg}
        </div>
      )}
      {error && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            padding: "12px 16px",
            background: "rgba(255,77,109,0.1)",
            border: "1px solid rgba(255,77,109,0.2)",
            borderRadius: 10,
            marginBottom: 20,
            fontSize: 13,
            color: "#ff4d6d",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AlertCircle size={15} /> {error}
          </span>
          <button
            onClick={() => setError("")}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#ff4d6d",
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 14,
          marginBottom: 20,
        }}
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            style={{
              ...card,
              padding: "18px 20px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: 3,
                background: `linear-gradient(90deg,${k.color},transparent)`,
              }}
            />
            <div style={label}>{k.label}</div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: "var(--text-primary,#f0f4ff)",
                letterSpacing: "-0.5px",
                lineHeight: 1,
                marginBottom: 6,
              }}
            >
              {k.value}
            </div>
            <div style={muted}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          ...card,
          padding: "18px 22px",
          marginBottom: 24,
          background:
            "linear-gradient(135deg,rgba(74,158,255,0.08),rgba(167,139,250,0.08))",
          border: "1px solid rgba(74,158,255,0.2)",
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            background: "rgba(74,158,255,0.15)",
            border: "1px solid rgba(74,158,255,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            flexShrink: 0,
          }}
        >
          ⚡
        </div>
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "var(--text-primary,#f0f4ff)",
              marginBottom: 3,
            }}
          >
            Power BI Integration
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary,#8892a4)" }}>
            Download a real JSON dataset and connect it to Power BI Desktop for
            live refreshes.
          </div>
        </div>
        <button
          onClick={handlePowerBIExport}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 16px",
            background: "rgba(74,158,255,0.15)",
            border: "1px solid rgba(74,158,255,0.3)",
            borderRadius: 8,
            color: "#4a9eff",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
            flexShrink: 0,
          }}
        >
          <ExternalLink size={13} /> Export Dataset
        </button>
      </div>

      <div style={{ marginBottom: 28 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text-primary,#f0f4ff)",
            marginBottom: 14,
          }}
        >
          Report Templates
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 12,
          }}
        >
          {templates.map((t) => {
            const tc = TYPE_COLORS[t.type] || TYPE_COLORS.Financial;
            return (
              <div
                key={t.id}
                style={{
                  ...card,
                  padding: 16,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{t.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: "var(--text-primary,#f0f4ff)",
                      }}
                    >
                      {t.name}
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: "1px 7px",
                        borderRadius: 20,
                        background: tc.bg,
                        color: tc.color,
                      }}
                    >
                      {t.type}
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: "var(--text-muted,#4a5568)",
                    lineHeight: 1.4,
                  }}
                >
                  {t.desc}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => openGenerate(t)}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                      padding: "7px 10px",
                      background: "rgba(0,212,168,0.1)",
                      border: "1px solid rgba(0,212,168,0.2)",
                      borderRadius: 7,
                      color: "#00d4a8",
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    <Plus size={11} /> Generate
                  </button>
                  <button
                    onClick={() => openSchedule(t)}
                    title="Schedule recurring report"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "7px 9px",
                      background: "rgba(255,255,255,0.04)",
                      border:
                        "1px solid var(--border-light,rgba(255,255,255,0.07))",
                      borderRadius: 7,
                      color: "var(--text-muted,#4a5568)",
                      cursor: "pointer",
                    }}
                  >
                    <Calendar size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {schedules.length > 0 && (
        <div style={{ ...card, padding: "18px 22px", marginBottom: 24 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "var(--text-primary,#f0f4ff)",
              marginBottom: 14,
            }}
          >
            Active Schedules
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {schedules.map((s) => (
              <div
                key={s.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  background: "rgba(255,255,255,0.02)",
                  borderRadius: 9,
                  border:
                    "1px solid var(--border-light,rgba(255,255,255,0.06))",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Clock size={14} color="#a78bfa" />
                  <div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "var(--text-primary,#f0f4ff)",
                      }}
                    >
                      {s.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted,#4a5568)",
                      }}
                    >
                      {s.frequency.charAt(0).toUpperCase() +
                        s.frequency.slice(1)}{" "}
                      · {s.recipients.length} recipient
                      {s.recipients.length !== 1 ? "s" : ""}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => removeSchedule(s.id)}
                  style={{
                    background: "rgba(255,77,109,0.06)",
                    border: "1px solid rgba(255,77,109,0.15)",
                    borderRadius: 7,
                    padding: "5px 9px",
                    color: "#ff4d6d",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}
      >
        {types.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            style={{
              padding: "6px 14px",
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 500,
              border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.15s",
              background:
                filter === t
                  ? "rgba(0,212,168,0.12)"
                  : "var(--cv-card-bg,#111827)",
              color: filter === t ? "#00d4a8" : "var(--text-muted,#4a5568)",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <div style={card}>
        {loading ? (
          <div
            style={{ padding: 40, display: "flex", justifyContent: "center" }}
          >
            <div className="cv-spinner" />
          </div>
        ) : filteredReports.length === 0 ? (
          <div style={{ padding: "48px 20px", textAlign: "center" }}>
            <FileText size={36} style={{ opacity: 0.25, marginBottom: 10 }} />
            <div style={{ fontSize: 14, color: "var(--text-muted,#4a5568)" }}>
              No reports generated yet
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted,#4a5568)",
                marginTop: 4,
              }}
            >
              Choose a template above and click Generate
            </div>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr
                  style={{
                    borderBottom:
                      "1px solid var(--border-light,rgba(255,255,255,0.07))",
                  }}
                >
                  {["Report", "Type", "Generated", "By", "Actions"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "14px 20px",
                        textAlign: "left",
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        color: "var(--text-muted,#4a5568)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((r, i) => {
                  const tc = TYPE_COLORS[r.type] || TYPE_COLORS.Financial;
                  return (
                    <tr
                      key={r.id}
                      style={{
                        borderBottom:
                          i < filteredReports.length - 1
                            ? "1px solid var(--border-light,rgba(255,255,255,0.07))"
                            : "none",
                      }}
                    >
                      <td style={{ padding: "14px 20px" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <span style={{ fontSize: 18 }}>{r.icon}</span>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: "var(--text-primary,#f0f4ff)",
                            }}
                          >
                            {r.name}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "14px 20px" }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "3px 9px",
                            borderRadius: 20,
                            background: tc.bg,
                            color: tc.color,
                          }}
                        >
                          {r.type}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "14px 20px",
                          fontSize: 12,
                          color: "var(--text-secondary,#8892a4)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {new Date(r.generated_at).toLocaleDateString("en-ZA", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td
                        style={{
                          padding: "14px 20px",
                          fontSize: 12,
                          color: "var(--text-muted,#4a5568)",
                        }}
                      >
                        {r.generated_by}
                      </td>
                      <td style={{ padding: "14px 20px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            onClick={() => handleDownload(r)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 5,
                              padding: "6px 12px",
                              background: "rgba(0,212,168,0.1)",
                              border: "1px solid rgba(0,212,168,0.2)",
                              borderRadius: 7,
                              color: "#00d4a8",
                              fontSize: 12,
                              cursor: "pointer",
                              fontFamily: "inherit",
                            }}
                          >
                            <Download size={12} /> Download
                          </button>
                          <button
                            onClick={() => handleShare(r.id)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 5,
                              padding: "6px 12px",
                              background: "rgba(255,255,255,0.04)",
                              border:
                                "1px solid var(--border-light,rgba(255,255,255,0.07))",
                              borderRadius: 7,
                              color: "var(--text-muted,#4a5568)",
                              fontSize: 12,
                              cursor: "pointer",
                              fontFamily: "inherit",
                            }}
                          >
                            <Share2 size={12} /> Share
                          </button>
                          <button
                            onClick={() => handleDelete(r.id)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              padding: "6px 9px",
                              background: "rgba(255,77,109,0.06)",
                              border: "1px solid rgba(255,77,109,0.15)",
                              borderRadius: 7,
                              color: "#ff4d6d",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showGenModal && genTemplate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowGenModal(false)}
        >
          <div
            style={{ ...card, width: 420, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--text-primary,#f0f4ff)",
                }}
              >
                {genTemplate.icon} Generate {genTemplate.name}
              </div>
              <button
                onClick={() => setShowGenModal(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted,#4a5568)",
                  cursor: "pointer",
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div style={label}>Export Format</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              {["pdf", "xlsx", "csv"].map((f) => (
                <button
                  key={f}
                  onClick={() => setGenFormat(f)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: `1px solid ${genFormat === f ? "rgba(0,212,168,0.4)" : "var(--border-light,rgba(255,255,255,0.07))"}`,
                    background:
                      genFormat === f
                        ? "rgba(0,212,168,0.1)"
                        : "rgba(255,255,255,0.03)",
                    color:
                      genFormat === f ? "#00d4a8" : "var(--text-muted,#4a5568)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textTransform: "uppercase",
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="cv-btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
            >
              {generating ? <span className="cv-spinner" /> : "Generate Report"}
            </button>
          </div>
        </div>
      )}

      {showScheduleModal && schedTemplate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowScheduleModal(false)}
        >
          <div
            style={{ ...card, width: 440, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--text-primary,#f0f4ff)",
                }}
              >
                📅 Schedule {schedTemplate.name}
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted,#4a5568)",
                  cursor: "pointer",
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div style={label}>Frequency</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {["daily", "weekly", "monthly"].map((f) => (
                <button
                  key={f}
                  onClick={() => setSchedFreq(f)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 8,
                    border: `1px solid ${schedFreq === f ? "rgba(167,139,250,0.4)" : "var(--border-light,rgba(255,255,255,0.07))"}`,
                    background:
                      schedFreq === f
                        ? "rgba(167,139,250,0.1)"
                        : "rgba(255,255,255,0.03)",
                    color:
                      schedFreq === f ? "#a78bfa" : "var(--text-muted,#4a5568)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textTransform: "capitalize",
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <div style={label}>Email recipients (comma-separated)</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 20,
              }}
            >
              <Mail
                size={14}
                color="var(--text-muted,#4a5568)"
                style={{ flexShrink: 0 }}
              />
              <input
                value={schedEmails}
                onChange={(e) => setSchedEmails(e.target.value)}
                placeholder="finance@company.co.za, ceo@company.co.za"
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  background: "rgba(255,255,255,0.04)",
                  border:
                    "1px solid var(--border-light,rgba(255,255,255,0.07))",
                  borderRadius: 9,
                  color: "var(--text-primary,#f0f4ff)",
                  fontSize: 13,
                  fontFamily: "inherit",
                  outline: "none",
                }}
              />
            </div>
            <button
              onClick={handleCreateSchedule}
              disabled={scheduling}
              className="cv-btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
            >
              {scheduling ? <span className="cv-spinner" /> : "Create Schedule"}
            </button>
          </div>
        </div>
      )}

      {shareModalId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShareModalId(null)}
        >
          <div
            style={{ ...card, width: 440, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--text-primary,#f0f4ff)",
                }}
              >
                🔗 Share Report
              </div>
              <button
                onClick={() => setShareModalId(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted,#4a5568)",
                  cursor: "pointer",
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted,#4a5568)",
                marginBottom: 12,
              }}
            >
              This link expires in 30 days and can be viewed without a Codevault
              login.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <div
                style={{
                  flex: 1,
                  padding: "10px 12px",
                  background: "rgba(255,255,255,0.04)",
                  border:
                    "1px solid var(--border-light,rgba(255,255,255,0.07))",
                  borderRadius: 8,
                  fontSize: 12,
                  fontFamily: "monospace",
                  color: "var(--text-secondary,#8892a4)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {shareLink}
              </div>
              <button
                onClick={copyShareLink}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "9px 14px",
                  background: copied
                    ? "rgba(34,197,94,0.1)"
                    : "rgba(0,212,168,0.1)",
                  border: `1px solid ${copied ? "rgba(34,197,94,0.3)" : "rgba(0,212,168,0.25)"}`,
                  borderRadius: 8,
                  color: copied ? "#4ade80" : "#00d4a8",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  flexShrink: 0,
                }}
              >
                {copied ? (
                  <>
                    <CheckCheck size={13} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={13} /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
