import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ExternalLink, Calendar as CalIcon, Trash2, MessageSquare } from "lucide-react";
import SendMessageModal from "../components/SendMessageModal";
import AppLayout from "../components/AppLayout";
import { createAppointment, deleteAppointment, getAppointments, getAuth, getMeta, updateAppointment } from "../api";

const STATUSES = ["booked", "checked_in", "stylist_assigned", "in_service", "completed", "cancelled"];

export default function AppointmentsPage() {
  const user = getAuth()?.user;
  const canDelete = user?.role === "owner" || user?.role === "manager";
  const [meta, setMeta] = useState({ branches: [], services: [], staff: [] });
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [appointments, setAppointments] = useState([]);
  const [showNew, setShowNew] = useState(false);

  const [form, setForm] = useState({
    branchId: user?.branchId && user.branchId !== "all" ? user.branchId : "br-1",
    customerName: "",
    mobile: "",
    serviceId: "srv-1",
    staffId: "st-1",
    date: new Date().toISOString().slice(0, 10),
    time: "4:00 PM",
    type: "Walk-in"
  });
  const [msg, setMsg] = useState("");
  const [msgTarget, setMsgTarget] = useState(null);

  async function load() {
    const [m, appts] = await Promise.all([getMeta(), getAppointments(selectedBranch)]);
    setMeta(m);
    setAppointments(appts);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [selectedBranch]);

  async function handleCreate(e) {
    e.preventDefault();
    setMsg("");
    try {
      await createAppointment(form);
      setShowNew(false);
      setForm({ ...form, customerName: "", mobile: "" });
      setMsg("Appointment added & staff notified!");
      load();
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this appointment?")) return;
    await deleteAppointment(id);
    setMsg("Appointment deleted.");
    load();
  }

  return (
    <AppLayout
      title="Appointments & Branch Calendar"
      subtitle="Manage online website bookings, walk-ins, and staff schedule"
      branches={meta.branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      <div className="toolbar-row">
        <Link to="/book" className="btn-outline"><CalIcon size={16} /> Public Website Booking</Link>
        <button className="btn-primary" onClick={() => setShowNew(!showNew)}>
          <Plus size={16} /> {showNew ? "Close Form" : "New Walk-in / Booking"}
        </button>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      {showNew && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 14 }}>Add Walk-in or Phone Appointment</h3>
          <form className="form-grid-3" onSubmit={handleCreate}>
            <div className="form-group">
              <label>Entry Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="Walk-in">Walk-in</option>
                <option value="Phone Booking">Phone Booking</option>
                <option value="Website Booking">Website Booking</option>
              </select>
            </div>
            <div className="form-group">
              <label>Branch</label>
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {meta.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Customer Name</label>
              <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Client full name" />
            </div>
            <div className="form-group">
              <label>Mobile Number</label>
              <input required maxLength={10} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, "") })} placeholder="10-digit mobile" />
            </div>
            <div className="form-group">
              <label>Service</label>
              <select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })}>
                {meta.services.map((s) => <option key={s.id} value={s.id}>{s.name} — ₹{s.price}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Assign Staff</label>
              <select value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })}>
                {meta.staff.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Time Slot</label>
              <input value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
            <div className="form-group" style={{ display: "flex", alignItems: "flex-end" }}>
              <button type="submit" className="btn-primary full-width">Save Appointment</button>
            </div>
          </form>
        </div>
      )}

      <div className="panel-card">
        {appointments.length === 0 ? (
          <p className="muted-sm">No appointments yet. Click "New Walk-in / Booking" above to add one.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Client</th>
                  <th>Service</th>
                  <th>Date &amp; Slot</th>
                  <th>Staff</th>
                  <th>Status</th>
                  <th>Payment (Tick to Confirm)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id}>
                    <td><span className="token-pill">{a.token}</span></td>
                    <td><strong>{a.customerName}</strong><div className="muted-sm">{a.mobile} · {a.type}</div></td>
                    <td>{a.serviceName}<div className="muted-sm">₹{a.servicePrice}</div></td>
                    <td>{a.date}<div className="muted-sm">{a.time}</div></td>
                    <td>
                      <select className="inline-select" value={a.staffId} onChange={(e) => updateAppointment(a.id, { staffId: e.target.value }).then(load)}>
                        {meta.staff.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                      </select>
                    </td>
                    <td>
                      <select className="inline-select" value={a.status} onChange={(e) => updateAppointment(a.id, { status: e.target.value }).then(load)}>
                        {STATUSES.map((st) => <option key={st} value={st}>{st.replace("_", " ")}</option>)}
                      </select>
                    </td>
                    <td>
                      <label className="pay-verify-tick">
                        <input
                          type="checkbox"
                          checked={Boolean(a.paymentVerified)}
                          onChange={(e) =>
                            updateAppointment(a.id, {
                              paymentVerified: e.target.checked,
                              verifiedBy: `${user?.name || "Admin"} (${user?.role?.toUpperCase()})`
                            }).then(() => {
                              setMsg(e.target.checked ? `Payment verified & marked PAID for ${a.customerName}!` : `Payment set back to Pending.`);
                              load();
                            })
                          }
                        />
                        <span className={`status-badge ${a.paymentVerified ? "st-paid" : "st-overdue"}`}>
                          {a.paymentVerified ? "Paid ✓" : "Pending"}
                        </span>
                      </label>
                      {a.paymentVerifiedBy && <div className="muted-sm">By: {a.paymentVerifiedBy}</div>}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <Link to={`/q/${a.queueCode}`} className="text-link">Track <ExternalLink size={12} /></Link>
                        <button type="button" className="btn-sm-outline" onClick={() => setMsgTarget({ id: a.customerId, name: a.customerName, mobile: a.mobile, serviceId: a.serviceId })} title="Message Client"><MessageSquare size={13} /> Msg</button>
                        {canDelete && (
                          <button className="icon-danger" onClick={() => handleDelete(a.id)} title="Delete">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <SendMessageModal customer={msgTarget} onClose={() => setMsgTarget(null)} onSent={(m) => setMsg(m)} />
    </AppLayout>
  );
}
