import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { getAuth } from "./api";

import LoginPage from "./pages/LoginPage";
import CustomerDashboardPage from "./pages/CustomerDashboardPage";
import DashboardPage from "./pages/DashboardPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import PosBillingPage from "./pages/PosBillingPage";
import CustomersPage from "./pages/CustomersPage";
import FollowUpsPage from "./pages/FollowUpsPage";
import StaffPage from "./pages/StaffPage";
import StaffPortalPage from "./pages/StaffPortalPage";
import InventoryPage from "./pages/InventoryPage";
import ReportsPage from "./pages/ReportsPage";
import PublicBookingPage from "./pages/PublicBookingPage";
import LiveQueuePage from "./pages/LiveQueuePage";
import DemoRequestPage from "./pages/DemoRequestPage";

function Protected({ roles, children }) {
  const auth = getAuth();
  if (!auth?.user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(auth.user.role)) {
    if (auth.user.role === "customer") return <Navigate to="/customer-dashboard" replace />;
    if (auth.user.role === "staff") return <Navigate to="/staff-portal" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/book" element={<PublicBookingPage />} />
      <Route path="/q/:code" element={<LiveQueuePage />} />
      <Route path="/demo" element={<DemoRequestPage />} />

      <Route path="/customer-dashboard" element={<Protected roles={["customer"]}><CustomerDashboardPage /></Protected>} />
      <Route path="/dashboard" element={<Protected roles={["owner", "manager", "reception"]}><DashboardPage /></Protected>} />
      <Route path="/appointments" element={<Protected roles={["owner", "manager", "reception"]}><AppointmentsPage /></Protected>} />
      <Route path="/pos" element={<Protected roles={["owner", "manager", "reception"]}><PosBillingPage /></Protected>} />
      <Route path="/customers" element={<Protected roles={["owner", "manager", "reception"]}><CustomersPage /></Protected>} />
      <Route path="/followups" element={<Protected roles={["owner", "manager", "reception"]}><FollowUpsPage /></Protected>} />
      <Route path="/staff" element={<Protected roles={["owner", "manager"]}><StaffPage /></Protected>} />
      <Route path="/inventory" element={<Protected roles={["owner", "manager"]}><InventoryPage /></Protected>} />
      <Route path="/reports" element={<Protected roles={["owner"]}><ReportsPage /></Protected>} />
      <Route path="/staff-portal" element={<Protected roles={["staff"]}><StaffPortalPage /></Protected>} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
