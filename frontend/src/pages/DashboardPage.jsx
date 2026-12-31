import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IndianRupee,
  Calendar,
  TrendingUp,
  Users,
  AlertTriangle,
  Receipt,
  ArrowUpRight,
  MessageSquare
} from "lucide-react";
import SendMessageModal from "../components/SendMessageModal";
import AppLayout from "../components/AppLayout";
import { getAuth, getDashboard, getMeta } from "../api";

export default function DashboardPage() {
  const user = getAuth()?.user;
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msgTarget, setMsgTarget] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    getMeta().then((m) => setBranches(m.branches || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    getDashboard(selectedBranch)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedBranch]);

  const kpis = data?.kpis || {};

  return (
    <AppLayout
      title="Live Business Dashboard"
      subtitle="Real-time revenue, appointments, repeat rate, and multi-branch overview"
      branches={branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      {loading || !data ? (
        <div className="panel-card">Loading live dashboard...</div>
      ) : (
        <>
          {toast && <div className="alert-success">{toast}</div>}
          <div className="kpi-grid">
            <div className="kpi-card kpi-red">
              <div className="kpi-top">
                <span>Net Revenue</span>
                <IndianRupee size={18} />
              </div>
              <h3>₹{kpis.netRevenue?.toLocaleString("en-IN")}</h3>
              <p>Avg Bill: ₹{kpis.avgBill} · Refunds: ₹{kpis.totalRefunds}</p>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Net Profit</span>
                <TrendingUp size={18} color="#16a34a" />
              </div>
              <h3 className={kpis.netProfit >= 0 ? "text-green" : "text-red"}>
                ₹{kpis.netProfit?.toLocaleString("en-IN")}
              </h3>
              <p>Total Expenses: ₹{kpis.totalExpenses?.toLocaleString("en-IN")}</p>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Appointments &amp; Queue</span>
                <Calendar size={18} color="#dc2626" />
              </div>
              <h3>{kpis.todayAppointments}</h3>
              <p>{kpis.activeQueue} active · {kpis.draftBills} open draft bills</p>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Repeat Visit Rate</span>
                <Users size={18} color="#dc2626" />
              </div>
              <h3>{kpis.repeatRate}%</h3>
              <p>Low stock alerts: {kpis.lowStockCount} items</p>
            </div>
          </div>

          <div className="two-col-grid">
            <div className="panel-card">
              <div className="panel-head">
                <h3>Multi-Branch Performance</h3>
                <Link to="/reports" className="text-link">Full Reports <ArrowUpRight size={14} /></Link>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Branch</th>
                      <th>Revenue</th>
                      <th>Expenses</th>
                      <th>Net Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.branchSummary.map((b) => (
                      <tr key={b.branchId}>
                        <td>
                          <strong>{b.branchName}</strong>
                          <div className="muted-sm">{b.appointmentsCount} visits</div>
                        </td>
                        <td>₹{b.revenue.toLocaleString("en-IN")}</td>
                        <td>₹{b.expenses.toLocaleString("en-IN")}</td>
                        <td className={b.profit >= 0 ? "text-green bold" : "text-red bold"}>
                          ₹{b.profit.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel-card">
              <div className="panel-head">
                <h3>Payment Reconciliation</h3>
                <Link to="/pos" className="text-link">Open POS <ArrowUpRight size={14} /></Link>
              </div>
              <div className="split-bars">
                {Object.entries(data.paymentSplit || {}).map(([mode, amt]) => (
                  <div key={mode} className="split-bar-row">
                    <span>{mode}</span>
                    <strong>₹{Number(amt).toLocaleString("en-IN")}</strong>
                  </div>
                ))}
              </div>

              <div className="quick-action-grid" style={{ marginTop: 18 }}>
                <Link to="/pos" className="btn-primary"><Receipt size={16} /> New POS Bill</Link>
                <Link to="/appointments" className="btn-outline"><Calendar size={16} /> Calendar</Link>
              </div>

              {kpis.lowStockCount > 0 && (
                <div className="alert-warn" style={{ marginTop: 14 }}>
                  <AlertTriangle size={16} />
                  <span>{kpis.lowStockCount} inventory items are at or below minimum stock!</span>
                </div>
              )}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-head">
              <h3>Live Salon Flow</h3>
              <Link to="/appointments" className="text-link">Manage All</Link>
            </div>
            {data.recentAppointments.length === 0 ? (
              <p className="muted-sm">No appointments yet. Add a walk-in or customer booking from Appointments or Website Booking.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Stylist</th>
                      <th>Slot</th>
                      <th>Status</th>
                      <th>Live Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentAppointments.map((a) => (
                      <tr key={a.id}>
                        <td><span className="token-pill">{a.token}</span></td>
                        <td><strong>{a.customerName}</strong><div className="muted-sm">{a.type}</div></td>
                        <td>{a.serviceName}</td>
                        <td>{a.staffName}</td>
                        <td>{a.time}</td>
                        <td><span className={`status-badge st-${a.status}`}>{a.status.replace("_", " ")}</span></td>
                        <td><div style={{ display: "flex", gap: 8, alignItems: "center" }}><Link to={`/q/${a.queueCode}`} className="text-link">Track</Link><button type="button" className="btn-sm-outline" onClick={() => setMsgTarget({ id: a.customerId, name: a.customerName, mobile: a.mobile, serviceId: a.serviceId })}><MessageSquare size={12} /> Msg</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      <SendMessageModal customer={msgTarget} onClose={() => setMsgTarget(null)} onSent={(m) => setToast(m)} />
    </AppLayout>
  );
}
