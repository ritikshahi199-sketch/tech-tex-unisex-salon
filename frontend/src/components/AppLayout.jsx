import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Receipt,
  Users,
  BellRing,
  UserCog,
  Package,
  BarChart3,
  LogOut,
  Menu,
  X,
  Scissors,
  Globe,
  Sparkles,
  UserCheck,
  Heart
} from "lucide-react";
import { getAuth, logoutApi } from "../api";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Live Dashboard", icon: LayoutDashboard, roles: ["owner", "manager", "reception"] },
  { to: "/appointments", label: "Appointments & Calendar", icon: Calendar, roles: ["owner", "manager", "reception"] },
  { to: "/pos", label: "Walk-in & POS Billing", icon: Receipt, roles: ["owner", "manager", "reception"] },
  { to: "/customers", label: "Customers & Memberships", icon: Users, roles: ["owner", "manager", "reception"] },
  { to: "/followups", label: "Follow-up & Firebase Msg", icon: BellRing, roles: ["owner", "manager", "reception"] },
  { to: "/staff", label: "Staff & Commissions", icon: UserCog, roles: ["owner", "manager"] },
  { to: "/inventory", label: "Inventory & Expenses", icon: Package, roles: ["owner", "manager"] },
  { to: "/reports", label: "Business Reports", icon: BarChart3, roles: ["owner"] },
  { to: "/staff-portal", label: "My Staff Portal", icon: UserCheck, roles: ["staff"] },
  { to: "/customer-dashboard", label: "My Visits & History", icon: Heart, roles: ["customer"] }
];

export default function AppLayout({ title, subtitle, branches = [], selectedBranch, onBranchChange, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const auth = getAuth();
  const user = auth?.user;

  const allowedNav = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  async function handleLogout() {
    await logoutApi();
    navigate("/login");
  }

  return (
    <div className="os-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`os-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-badge">
            <Scissors size={20} color="#fff" />
          </div>
          <div>
            <h2>TECH-TEX</h2>
            <span>Unisex Salon OS</span>
          </div>
          <button className="mobile-close-btn" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-section-label">WORKSPACE ({user?.role?.toUpperCase()})</p>
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`sidebar-link ${active ? "active" : ""}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <p className="nav-section-label" style={{ marginTop: 18 }}>PUBLIC &amp; SUPPORT</p>
          <Link to="/book" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
            <Globe size={18} />
            <span>Website Booking</span>
          </Link>
          <Link to="/demo" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
            <Sparkles size={18} />
            <span>Get Started / Demo</span>
          </Link>
          <div className="sidebar-contact-box">
            <strong>Admin Contact</strong>
            <span>+91 7237042741</span>
            <span>ritikshahi199@gmail.com</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-mini-card">
            <div className="user-avatar">{user?.name?.charAt(0) || "T"}</div>
            <div className="user-mini-info">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.role?.toUpperCase()}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="os-main">
        <header className="os-topbar">
          <div className="topbar-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)}>
              <Menu size={22} />
            </button>
            <div>
              <h1 className="page-title">{title}</h1>
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="topbar-right">
            {branches.length > 0 && onBranchChange && user?.role === "owner" && (
              <select
                className="branch-select"
                value={selectedBranch}
                onChange={(e) => onBranchChange(e.target.value)}
              >
                <option value="all">All Branches ({branches.length})</option>
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name}
                  </option>
                ))}
              </select>
            )}
            <span className="role-chip">{user?.role?.toUpperCase()}</span>
          </div>
        </header>

        <main className="os-content">{children}</main>
      </div>
    </div>
  );
}
