import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserPlus,
  Trash2,
  RefreshCw,
  Shield,
  Eye,
  Users,
  Copy,
  CheckCheck,
} from "lucide-react";
import { api } from "../services/api";
import { useAuthStore } from "../store/authStore";

type Member = {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "manager" | "viewer";
  is_active: boolean;
  created_at: string;
};

type InviteResult = { invite_link: string; role: string; email: string };

const ROLE_INFO = {
  admin: {
    label: "Administrator",
    color: "#00d4a8",
    bg: "rgba(0,212,168,0.1)",
    desc: "Full access — all features, team management",
  },
  manager: {
    label: "Manager",
    color: "#a78bfa",
    bg: "rgba(167,139,250,0.1)",
    desc: "Upload data, create dashboards, view reports",
  },
  viewer: {
    label: "Viewer",
    color: "#4a9eff",
    bg: "rgba(74,158,255,0.1)",
    desc: "Read-only — view dashboards and AI reports",
  },
};

export default function TeamPage() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "manager" | "viewer">(
    "viewer",
  );
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);
  const [inviteError, setInviteError] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const loadTeam = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/auth/team");
      setMembers(data);
    } catch {
      setError("Failed to load team members.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteError("");
    setInviteResult(null);
    try {
      const { data } = await api.post("/auth/invite", {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteResult({
        invite_link: data.invite_link,
        role: data.role,
        email: inviteEmail,
      });
      setInviteEmail("");
    } catch (err: any) {
      setInviteError(err.response?.data?.detail || "Failed to send invite.");
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (userId: string, role: string) => {
    try {
      await api.patch("/auth/team/role", { user_id: userId, role });
      setMembers((prev) =>
        prev.map((m) => (m.id === userId ? { ...m, role: role as any } : m)),
      );
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to update role.");
    }
  };

  const handleRemove = async (userId: string, name: string) => {
    if (
      !confirm(
        `Remove ${name} from your team? They will lose access immediately.`,
      )
    )
      return;
    try {
      await api.delete(`/auth/team/${userId}`);
      setMembers((prev) => prev.filter((m) => m.id !== userId));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to remove user.");
    }
  };

  const copyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const card: React.CSSProperties = {
    background: "var(--cv-card-bg,#111827)",
    border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
    borderRadius: 14,
  };

  return (
    <div className="cv-content" style={{ paddingBottom: 48 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <h1 className="cv-page-title">Team Management</h1>
          <p className="cv-page-subtitle" style={{ marginTop: 2 }}>
            {currentUser?.tenant_name} · {members.length} member
            {members.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 12px",
            borderRadius: 20,
            fontSize: 12,
            background: "rgba(0,212,168,0.1)",
            color: "#00d4a8",
            border: "1px solid rgba(0,212,168,0.2)",
          }}
        >
          <Shield size={12} /> Administrator
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 12,
          marginBottom: 24,
        }}
      >
        {Object.entries(ROLE_INFO).map(([role, info]) => (
          <div key={role} style={{ ...card, padding: "16px 18px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              {role === "admin" && <Shield size={14} color={info.color} />}
              {role === "manager" && <Users size={14} color={info.color} />}
              {role === "viewer" && <Eye size={14} color={info.color} />}
              <span
                style={{ fontSize: 13, fontWeight: 600, color: info.color }}
              >
                {info.label}
              </span>
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted,#4a5568)",
                lineHeight: 1.5,
              }}
            >
              {info.desc}
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...card, padding: "22px 24px", marginBottom: 24 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text-primary,#f0f4ff)",
            marginBottom: 16,
          }}
        >
          Invite Team Member
        </div>
        <form
          onSubmit={handleInvite}
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
            flexWrap: "wrap",
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "var(--text-muted,#4a5568)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginBottom: 5,
              }}
            >
              Email address
            </div>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
              placeholder="colleague@company.co.za"
              style={{
                width: "100%",
                padding: "10px 14px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
                borderRadius: 9,
                color: "var(--text-primary,#f0f4ff)",
                fontSize: 13,
                fontFamily: "inherit",
                outline: "none",
              }}
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "var(--text-muted,#4a5568)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginBottom: 5,
              }}
            >
              Role
            </div>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              style={{
                width: "100%",
                padding: "10px 14px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
                borderRadius: 9,
                color: "var(--text-primary,#f0f4ff)",
                fontSize: 13,
                fontFamily: "inherit",
                cursor: "pointer",
                outline: "none",
                appearance: "none",
              }}
            >
              <option value="viewer">Viewer</option>
              <option value="manager">Manager</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={inviting}
            className="cv-btn-primary"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              height: 42,
            }}
          >
            {inviting ? (
              <span className="cv-spinner" />
            ) : (
              <>
                <UserPlus size={14} /> Send Invite
              </>
            )}
          </button>
        </form>

        {inviteError && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              background: "rgba(255,77,109,0.08)",
              border: "1px solid rgba(255,77,109,0.2)",
              borderRadius: 8,
              fontSize: 13,
              color: "#ff4d6d",
            }}
          >
            ⚠ {inviteError}
          </div>
        )}

        {inviteResult && (
          <div
            style={{
              marginTop: 14,
              padding: "14px 16px",
              background: "rgba(34,197,94,0.06)",
              border: "1px solid rgba(34,197,94,0.2)",
              borderRadius: 10,
            }}
          >
            <div
              style={{
                fontSize: 13,
                color: "#4ade80",
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              ✓ Invite created for <strong>{inviteResult.email}</strong> as{" "}
              {ROLE_INFO[inviteResult.role as keyof typeof ROLE_INFO]?.label}
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted,#4a5568)",
                marginBottom: 8,
              }}
            >
              Share this link with them — it expires in 7 days:
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div
                style={{
                  flex: 1,
                  padding: "8px 12px",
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
                {inviteResult.invite_link}
              </div>
              <button
                onClick={() => copyLink(inviteResult.invite_link)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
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
                    <CheckCheck size={13} /> Copied!
                  </>
                ) : (
                  <>
                    <Copy size={13} /> Copy Link
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={card}>
        <div
          style={{
            padding: "16px 22px",
            borderBottom:
              "1px solid var(--border-light,rgba(255,255,255,0.07))",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary,#f0f4ff)",
            }}
          >
            Team Members
          </div>
          <button
            onClick={loadTeam}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              padding: "5px 10px",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid var(--border-light,rgba(255,255,255,0.07))",
              borderRadius: 7,
              color: "var(--text-muted,#4a5568)",
              cursor: "pointer",
              fontSize: 12,
              fontFamily: "inherit",
            }}
          >
            <RefreshCw size={12} /> Refresh
          </button>
        </div>

        {loading ? (
          <div
            style={{
              padding: "40px",
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div className="cv-spinner" />
          </div>
        ) : error ? (
          <div
            style={{
              padding: "24px",
              color: "#ff4d6d",
              fontSize: 13,
              textAlign: "center",
            }}
          >
            {error}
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
                  {["Member", "Email", "Role", "Status", "Actions"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 20px",
                        textAlign: "left",
                        fontSize: 10.5,
                        fontWeight: 600,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        color: "var(--text-muted,#4a5568)",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map((m, i) => {
                  const ri = ROLE_INFO[m.role] || ROLE_INFO.viewer;
                  const isMe = m.id === currentUser?.id;
                  return (
                    <tr
                      key={m.id}
                      style={{
                        borderBottom:
                          i < members.length - 1
                            ? "1px solid rgba(255,255,255,0.04)"
                            : "none",
                        transition: "background 0.12s",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background =
                          "rgba(255,255,255,0.02)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "transparent")
                      }
                    >
                      <td style={{ padding: "13px 20px" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: "50%",
                              background:
                                "linear-gradient(135deg,#6366f1,#a78bfa)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#fff",
                              flexShrink: 0,
                            }}
                          >
                            {m.full_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: "var(--text-primary,#f0f4ff)",
                              }}
                            >
                              {m.full_name}
                              {isMe && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    color: "#00d4a8",
                                    marginLeft: 4,
                                  }}
                                >
                                  (you)
                                </span>
                              )}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "var(--text-muted,#4a5568)",
                              }}
                            >
                              Joined{" "}
                              {new Date(m.created_at).toLocaleDateString(
                                "en-ZA",
                                { month: "short", year: "numeric" },
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "13px 20px",
                          fontSize: 13,
                          color: "var(--text-secondary,#8892a4)",
                        }}
                      >
                        {m.email}
                      </td>
                      <td style={{ padding: "13px 20px" }}>
                        {isMe ? (
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              padding: "3px 10px",
                              borderRadius: 20,
                              background: ri.bg,
                              color: ri.color,
                            }}
                          >
                            {ri.label}
                          </span>
                        ) : (
                          <select
                            value={m.role}
                            onChange={(e) =>
                              handleRoleChange(m.id, e.target.value)
                            }
                            style={{
                              padding: "4px 10px",
                              background: ri.bg,
                              border: `1px solid ${ri.color}30`,
                              borderRadius: 20,
                              color: ri.color,
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: "pointer",
                              fontFamily: "inherit",
                              outline: "none",
                            }}
                          >
                            <option value="viewer">Viewer</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Administrator</option>
                          </select>
                        )}
                      </td>
                      <td style={{ padding: "13px 20px" }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "3px 9px",
                            borderRadius: 20,
                            background: m.is_active
                              ? "rgba(34,197,94,0.1)"
                              : "rgba(255,77,109,0.1)",
                            color: m.is_active ? "#4ade80" : "#ff4d6d",
                          }}
                        >
                          {m.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td style={{ padding: "13px 20px" }}>
                        {!isMe && (
                          <button
                            onClick={() => handleRemove(m.id, m.full_name)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 5,
                              padding: "6px 12px",
                              background: "rgba(255,77,109,0.06)",
                              border: "1px solid rgba(255,77,109,0.15)",
                              borderRadius: 7,
                              color: "#ff4d6d",
                              fontSize: 12,
                              cursor: "pointer",
                              fontFamily: "inherit",
                            }}
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
