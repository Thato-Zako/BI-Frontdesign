import { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  Plug,
  FileText,
  Settings,
  LogOut,
  Upload,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";

const mainItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/upload", icon: Upload, label: "Upload Data" },
  { to: "/ask", icon: MessageSquare, label: "Ask Vuyo" },
  { to: "/reports", icon: FileText, label: "Reports" },
];

const systemItems = [
  { to: "/integrations", icon: Plug, label: "Integrations" },
  { to: "/team", icon: Users, label: "Team" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <aside
        className="dashboard-sidebar"
        style={{
          width: collapsed ? 64 : "var(--sidebar-w, 220px)",
          minWidth: collapsed ? 64 : "var(--sidebar-w, 220px)",
          transition: "width 0.25s ease, min-width 0.25s ease",
          overflow: "hidden",
          position: "static",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
        }}
      >
        {/* Logo + collapse button */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            padding: collapsed ? "16px 0" : "16px 12px",
            borderBottom: "1px solid var(--border-light)",
          }}
        >
          {!collapsed && (
            <div className="logo-area" style={{ margin: 0 }}>
              <img
                src="/Codevault No Bg.svg"
                alt="Codevault Logo"
                className="logo-icon"
              />
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 6,
              borderRadius: 6,
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
            }}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="nav-section" style={{ flex: 1, overflowY: "auto" }}>
          {!collapsed && <div className="nav-label">Main</div>}
          {mainItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                isActive ? "nav-item active" : "nav-item"
              }
              style={
                collapsed
                  ? { justifyContent: "center", padding: "12px 0" }
                  : undefined
              }
            >
              <Icon size={18} />
              {!collapsed && label}
            </NavLink>
          ))}

          {!collapsed && <div className="nav-label">System</div>}
          {collapsed && <div style={{ height: 12 }} />}
          {systemItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                isActive ? "nav-item active" : "nav-item"
              }
              style={
                collapsed
                  ? { justifyContent: "center", padding: "12px 0" }
                  : undefined
              }
            >
              <Icon size={18} />
              {!collapsed && label}
            </NavLink>
          ))}
        </nav>

        {/* User area */}
        {!collapsed && (
          <div className="sidebar-user" onClick={() => navigate("/settings")}>
            <div className="user-avatar">
              {user?.full_name
                ? user.full_name
                    .split(" ")
                    .map((p: string) => p[0]?.toUpperCase())
                    .join("")
                : "U"}
            </div>
            <div>
              <div className="user-name">{user?.full_name || "User"}</div>
              <div className="user-email">
                {user?.email || "you@example.com"}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          title={collapsed ? "Sign Out" : undefined}
          style={{
            margin: collapsed ? "8px auto" : "12px 12px 16px",
            width: collapsed ? 40 : "calc(100% - 24px)",
            height: collapsed ? 40 : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: 10,
            padding: collapsed ? 0 : "11px 16px",
            borderRadius: 10,
            border: "none",
            background: "rgba(239,68,68,0.12)",
            color: "#ff6b81",
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <LogOut size={18} />
          {!collapsed && "Sign Out"}
        </button>
      </aside>

      <main
        className="dashboard-main"
        style={{ flex: 1, overflow: "auto", width: "100%" }}
      >
        <Outlet />
      </main>
    </div>
  );
}
