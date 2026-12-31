import React, { useEffect, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { deleteDemoRequest, getDashboard, getDemoRequests, getMeta, getStaffPerformance } from "../api";

export default function ReportsPage() {
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [dash, setDash] = useState(null);
  const [staff, setStaff] = useState([]);
  const [demos, setDemos] = useState([]);

  async function load() {
    const [m, d, s, dm] = await Promise.all([
      getMeta(),
      getDashboard(selectedBranch),
      getStaffPerformance(selectedBranch),
      getDemoRequests()
    ]);
    setBranches(m.branches || []);
    setDash(d);
    setStaff(s);
    setDemos(dm);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [selectedBranch]);

  function exportCSV() {
    if (!dash) return;
    const rows = [
      ["Branch", "Revenue", "Expenses", "Net Profit", "Bills", "Visits"],
      ...dash.branchSummary.map((b) => [b.branchName, b.revenue, b.expenses, b.profit, b.billsCount, b.appointmentsCount])
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tech-tex-business-report.csv";
    a.click();
  }

  return (
    <AppLayout
      title="Owner Business Reports"
      subtitle="Organization-wide Profit & Loss, staff leaderboard & incoming demo requests"
      branches={branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      <div className="toolbar-row">
        <div />
        <button className="btn-primary" onClick={exportCSV}><Download size={16} /> Export CSV Report</button>
      </div>

      {dash && (
        <>
          <div className="panel-card">
            <h3>Branch-Wise Profit &amp; Loss</h3>
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table className="data-table">
                <thead>
                  <tr><th>Branch</th><th>City</th><th>Bills</th><th>Revenue</th><th>Expenses</th><th>Net Profit</th></tr>
                </thead>
                <tbody>
                  {dash.branchSummary.map((b) => (
                    <tr key={b.branchId}>
                      <td><strong>{b.branchName}</strong></td>
                      <td>{b.city}</td>
                      <td>{b.billsCount}</td>
                      <td>₹{b.revenue.toLocaleString("en-IN")}</td>
                      <td>₹{b.expenses.toLocaleString("en-IN")}</td>
                      <td className={b.profit >= 0 ? "text-green bold" : "text-red bold"}>₹{b.profit.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel-card">
            <h3>Incoming Plan &amp; Demo Requests</h3>
            {demos.length === 0 ? (
              <p className="muted-sm" style={{ marginTop: 10 }}>No demo requests yet.</p>
            ) : (
              <div className="bills-list" style={{ marginTop: 12 }}>
                {demos.map((d) => (
                  <div key={d.id} className="draft-line">
                    <div>
                      <strong>{d.salonName} ({d.salonIcon}) — {d.name}</strong>
                      <div className="muted-sm">{d.phone} · {d.email} · {d.branchCount} branches</div>
                    </div>
                    <button className="icon-danger" onClick={() => deleteDemoRequest(d.id).then(load)} title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AppLayout>
  );
}
