import React, { useEffect, useState } from "react";
import { CheckCircle2, Trash2, UserPlus, KeyRound, Eye, EyeOff, BadgeCheck } from "lucide-react";
import AppLayout from "../components/AppLayout";
import {
  createStaffApi,
  deleteStaffApi,
  getAuth,
  getMeta,
  getStaffPerformance,
  updateStaffApi
} from "../api";

export default function StaffPage() {
  const user = getAuth()?.user;
  const canManage = user?.role === "owner" || user?.role === "manager";
  const canDelete = user?.role === "owner";

  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [staff, setStaff] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    branchId: "br-1",
    roleTitle: "Senior Stylist",
    loginId: "staff4",
    password: "",
    commissionRate: 15,
    monthlyTarget: 45000
  });

  async function load() {
    const [m, st] = await Promise.all([getMeta(), getStaffPerformance(selectedBranch)]);
    setBranches(m.branches || []);
    setStaff(st);
    const nextNum = (m.staff?.length || st.length) + 1;
    setForm((prev) => ({
      ...prev,
      loginId: prev.name ? prev.loginId : `staff${nextNum}`
    }));
  }

  useEffect(() => {
    load().catch(() => {});
  }, [selectedBranch]);

  async function handleCreateStaff(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const res = await createStaffApi(form);
      setMsg(`New Staff "${res.staff.name}" created! Login ID: ${res.credentials.loginId} | Password: ${form.password}`);
      setShowAdd(false);
      setForm({
        name: "",
        branchId: branches[0]?.id || "br-1",
        roleTitle: "Stylist",
        loginId: `staff${staff.length + 2}`,
        password: "",
        commissionRate: 15,
        monthlyTarget: 45000
      });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdate(id, payload, feedback) {
    setError("");
    await updateStaffApi(id, payload);
    setMsg(feedback);
    load();
  }

  async function handleResetPassword(st) {
    const newPass = window.prompt(`Enter new password for ${st.name} (Login ID: ${st.loginId || st.id}):`);
    if (!newPass || newPass.trim().length < 3) return;
    await updateStaffApi(st.id, { password: newPass.trim() });
    setMsg(`Password updated for ${st.name} (Login ID: ${st.loginId})!`);
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Remove staff member "${name}" and delete their login ID?`)) return;
    await deleteStaffApi(id);
    setMsg(`Staff "${name}" removed.`);
    load();
  }

  return (
    <AppLayout
      title="Staff Management, Login IDs & Commissions"
      subtitle="Naye staff ka ID/Password banayein, performance track karein aur commission settle karein"
      branches={branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      {canManage && (
        <div className="toolbar-row">
          <p className="muted-sm">
            Har staff apni Login ID (jaise <strong>staff1</strong>, <strong>staff2</strong>, <strong>staff3</strong>) aur password se Staff Portal login kar sakta hai.
          </p>
          <button className="btn-primary" onClick={() => setShowAdd(!showAdd)}>
            <UserPlus size={16} /> {showAdd ? "Close Form" : "Add New Staff (Create ID & Password)"}
          </button>
        </div>
      )}

      {msg && <div className="alert-success">{msg}</div>}
      {error && <div className="alert-error">{error}</div>}

      {showAdd && canManage && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 14 }}>Create New Staff Account</h3>
          <form className="form-grid-3" onSubmit={handleCreateStaff}>
            <div className="form-group">
              <label>Staff Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aman Verma"
              />
            </div>

            <div className="form-group">
              <label>Branch</label>
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Role / Specialty</label>
              <input
                required
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                placeholder="e.g. Hair & Beard Stylist"
              />
            </div>

            <div className="form-group">
              <label>Staff Login ID (e.g. staff4)</label>
              <input
                required
                value={form.loginId}
                onChange={(e) => setForm({ ...form, loginId: e.target.value.replace(/\s+/g, "").toLowerCase() })}
                placeholder="staff4"
              />
            </div>

            <div className="form-group">
              <label>Login Password</label>
              <div className="input-icon-wrap">
                <input
                  required
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create password"
                />
                <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Commission (%) / Target (₹)</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 8 }}>
                <input
                  type="number"
                  value={form.commissionRate}
                  onChange={(e) => setForm({ ...form, commissionRate: e.target.value })}
                  placeholder="15%"
                />
                <input
                  type="number"
                  value={form.monthlyTarget}
                  onChange={(e) => setForm({ ...form, monthlyTarget: e.target.value })}
                  placeholder="45000"
                />
              </div>
            </div>

            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
              <button type="submit" className="btn-primary">
                <UserPlus size={16} /> Save Staff &amp; Activate Login ID
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="staff-cards-grid">
        {staff.map((st) => (
          <div key={st.id} className="panel-card">
            <div className="bill-list-top">
              <div>
                <h3>{st.name}</h3>
                <p className="muted-sm">{st.roleTitle}</p>
                <span className="staff-id-pill">
                  <BadgeCheck size={12} /> Login ID: <strong>{st.loginId || st.id}</strong>
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className={`status-badge ${st.available ? "st-completed" : "st-cancelled"}`}>
                  {st.available ? "Available" : "Busy"}
                </span>
                {canDelete && (
                  <button className="icon-danger" onClick={() => handleDelete(st.id, st.name)} title="Remove Staff">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            <div className="staff-metrics">
              <div><span>Clients</span><strong>{st.clientsServed}</strong></div>
              <div><span>Services</span><strong>{st.servicesCount}</strong></div>
              <div><span>Revenue</span><strong className="text-red">₹{st.revenueGenerated.toLocaleString("en-IN")}</strong></div>
            </div>

            <div className="progress-wrap">
              <div className="progress-label">
                <span>Monthly Target (₹{st.monthlyTarget.toLocaleString("en-IN")})</span>
                <strong>{st.targetProgress}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${st.targetProgress}%` }} />
              </div>
            </div>

            <div className="form-grid-2" style={{ marginTop: 14 }}>
              <div className="form-group">
                <label>Commission (%)</label>
                <input
                  type="number"
                  defaultValue={st.commissionRate}
                  onBlur={(e) => handleUpdate(st.id, { commissionRate: e.target.value }, `Updated ${st.name}'s commission.`)}
                />
              </div>
              <div className="form-group">
                <label>Target (₹)</label>
                <input
                  type="number"
                  defaultValue={st.monthlyTarget}
                  onBlur={(e) => handleUpdate(st.id, { monthlyTarget: e.target.value }, `Updated ${st.name}'s target.`)}
                />
              </div>
            </div>

            <div className="bill-summary-box">
              <div><span>Earned Commission</span><strong>₹{st.earnedCommission}</strong></div>
              <div><span>Settled</span><strong>₹{st.settledAmount}</strong></div>
              <div><span>Pending</span><strong className="text-red">₹{st.pendingSettlement}</strong></div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              {canManage && (
                <button className="btn-sm-outline" onClick={() => handleResetPassword(st)}>
                  <KeyRound size={13} /> Change Password
                </button>
              )}
              {st.pendingSettlement > 0 && (
                <button
                  className="btn-sm-primary"
                  onClick={() => handleUpdate(st.id, { settleAmount: st.pendingSettlement }, `Settled ₹${st.pendingSettlement} for ${st.name}!`)}
                >
                  <CheckCircle2 size={14} /> Settle ₹{st.pendingSettlement}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
