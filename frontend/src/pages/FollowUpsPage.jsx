import React, { useEffect, useState } from "react";
import { Send, CheckCheck, Clock, Flame, MessageSquarePlus } from "lucide-react";
import AppLayout from "../components/AppLayout";
import {
  getAuth,
  getCustomers,
  getFollowups,
  getMeta,
  sendMessageApi,
  sendStaffNotificationApi,
  updateServiceRevisit
} from "../api";
import { isFirebaseConfigured } from "../firebase";

export default function FollowUpsPage() {
  const user = getAuth()?.user;
  const [meta, setMeta] = useState({ branches: [], staff: [] });
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [data, setData] = useState({ services: [], followups: [], messages: [] });
  const [customers, setCustomers] = useState([]);

  // Custom Message to Existing Client (Owner / Manager / Reception)
  const [selectedCustId, setSelectedCustId] = useState("");
  const [nextDate, setNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 28);
    return d.toISOString().slice(0, 10);
  });
  const [customMsgText, setCustomMsgText] = useState("");
  const [msgType, setMsgType] = useState("Next Visit & Service Update");

  const [notifForm, setNotifForm] = useState({ staffId: "st-1", title: "Priority Client Alert", text: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [m, f, custs] = await Promise.all([
      getMeta(),
      getFollowups(selectedBranch),
      getCustomers(selectedBranch)
    ]);
    setMeta(m);
    setData(f);
    setCustomers(custs);
    if (!selectedCustId && custs.length > 0) {
      setSelectedCustId(custs[0].id);
      const c = custs[0];
      setCustomMsgText(
        `Hi ${c.name}, pichli visit par aapne ${c.lastServiceName || "Salon Service"} karwaya tha. Aapki agli visit ${nextDate} ko karwana best rahega! Book karne ke liye TECH-TEX Unisex Salon portal kholein ya +91 7237042741 par call karein.`
      );
    }
  }

  useEffect(() => {
    load().catch(() => {});
  }, [selectedBranch]);

  function handleSelectClient(custId, newDate = nextDate) {
    setSelectedCustId(custId);
    const c = customers.find((x) => x.id === custId);
    if (c) {
      const f = data.followups.find((x) => x.customerId === custId);
      const daysAgo = f ? f.daysSinceLastVisit : 30;
      const svcName = c.lastServiceName || "Hair Cut";
      const careTip = f?.careTip || "Regular care rakhein aur samay par trim karwayein.";
      setCustomMsgText(
        `Hi ${c.name}, ${daysAgo} din pehle aapka ${svcName} hua tha! ${careTip} Aaj aapka next date (${newDate}) hai, so please book your appointment now!`
      );
    }
  }

  async function handleSendCustomClientMessage(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    const cust = customers.find((c) => c.id === selectedCustId);
    if (!cust) return setError("Please select an existing client first.");
    if (!customMsgText.trim()) return setError("Please write a message.");

    try {
      await sendMessageApi({
        customerId: cust.id,
        customerName: cust.name,
        mobile: cust.mobile,
        sentBy: `${user?.name || "Admin"} (${user?.role?.toUpperCase() || "ADMIN"})`,
        nextSuggestedDate: nextDate,
        bookingLink: `/book?service=${cust.lastServiceId || "srv-1"}&name=${encodeURIComponent(cust.name)}&mobile=${cust.mobile}`,
        channel: "Firebase + Customer Dashboard",
        type: msgType,
        text: customMsgText.trim()
      });
      setMsg(`Message sent to ${cust.name}! Ab jab ${cust.name} apna Customer Dashboard login karenge, unhe live notification dikhega.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSendReminder(item) {
    const text = `Hi ${item.customerName}, ${item.daysSinceLastVisit} din pehle aapka ${item.lastServiceName} hua tha! ${item.careTip} Aaj aapka due date (${item.dueDate}) hai — so please book your appointment now!`;
    await sendMessageApi({
      customerId: item.customerId,
      customerName: item.customerName,
      mobile: item.mobile,
      sentBy: `${user?.name || "Admin"} (${user?.role?.toUpperCase() || "ADMIN"})`,
      nextSuggestedDate: item.dueDate,
      bookingLink: `/book?service=${item.lastServiceId || "srv-1"}&name=${encodeURIComponent(item.customerName)}&mobile=${item.mobile}`,
      channel: "Firebase + Customer Dashboard",
      type: item.bucket === "overdue" ? "Hair Growth Due — Book Now" : "Care Timeline Reminder",
      text
    });
    setMsg(`Reminder sent to ${item.customerName}'s Customer Dashboard!`);
    load();
  }

  async function handleSendStaffNotif(e) {
    e.preventDefault();
    await sendStaffNotificationApi(notifForm);
    setNotifForm({ ...notifForm, text: "" });
    setMsg("Notification sent to Staff Portal (synced with Firebase)!");
  }

  return (
    <AppLayout
      title="Follow-Up Intelligence & Client Messaging"
      subtitle="Owner, Manager & Reception se purane clients ko direct message aur next-visit date bhejein"
      branches={meta.branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      <div className="alert-info" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Flame size={16} />
        <span>
          Firebase Sync Status:{" "}
          <strong>{isFirebaseConfigured ? "Connected to Cloud Firestore" : "Hybrid Live Mode (Customer Dashboard + Staff Portal synced)"}</strong>
        </span>
      </div>

      {msg && <div className="alert-success">{msg}</div>}
      {error && <div className="alert-error">{error}</div>}

      {/* Direct Custom Message to Existing Client */}
      <div className="panel-card">
        <h3><MessageSquarePlus size={18} color="#dc2626" /> Send Message to Existing Client (Goes to Client Dashboard)</h3>
        <p className="muted-sm" style={{ marginTop: 4, marginBottom: 14 }}>
          Purane client ko unki pichli service aur agli suggested visit date ke saath direct notification bhejein.
        </p>

        {customers.length === 0 ? (
          <p className="muted-sm">Abhi koi registered client nahi hai. Pehle Customers page ya Customer Sign Up se client add karein.</p>
        ) : (
          <form onSubmit={handleSendCustomClientMessage}>
            <div className="form-grid-3">
              <div className="form-group">
                <label>Select Client</label>
                <select
                  value={selectedCustId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (+91 {c.mobile}) — {c.lastServiceName || "Client"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Next Suggested Visit Date</label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => {
                    setNextDate(e.target.value);
                    handleSelectClient(selectedCustId, e.target.value);
                  }}
                />
              </div>

              <div className="form-group">
                <label>Message Type</label>
                <select value={msgType} onChange={(e) => setMsgType(e.target.value)}>
                  <option>Next Visit &amp; Service Update</option>
                  <option>Rebooking Reminder</option>
                  <option>Special Offer / Discount</option>
                  <option>Service Summary</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Message to Client (Editable)</label>
              <textarea
                rows={3}
                required
                value={customMsgText}
                onChange={(e) => setCustomMsgText(e.target.value)}
                placeholder="Write what service the client did & when they should visit next..."
              />
            </div>

            <button type="submit" className="btn-primary">
              <Send size={15} /> Send Notification to Client Dashboard
            </button>
          </form>
        )}
      </div>

      {/* Due & Overdue Clients */}
      <div className="panel-card">
        <h3>Due &amp; Overdue Clients</h3>
        {data.followups.length === 0 ? (
          <p className="muted-sm" style={{ marginTop: 10 }}>No clients yet.</p>
        ) : (
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Last Service</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.followups.map((f) => (
                  <tr key={f.customerId}>
                    <td><strong>{f.customerName}</strong><div className="muted-sm">+91 {f.mobile}</div></td>
                    <td>{f.lastServiceName} ({f.revisitWindowDays}d)</td>
                    <td>{f.dueDate}</td>
                    <td>
                      <span className={`status-badge st-${f.bucket}`}>
                        {f.bucket === "overdue" ? `Overdue (${f.daysOverdue}d)` : f.bucket === "due_today" ? "Due Now" : "Upcoming"}
                      </span>
                    </td>
                    <td>
                      <button className="btn-sm-primary" onClick={() => handleSendReminder(f)}>
                        <Send size={13} /> Send Reminder
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="two-col-grid">
        <div className="panel-card">
          <h3>Send Notification to Staff Portal (Firebase)</h3>
          <form onSubmit={handleSendStaffNotif} style={{ marginTop: 12 }}>
            <div className="form-group">
              <label>Select Staff</label>
              <select value={notifForm.staffId} onChange={(e) => setNotifForm({ ...notifForm, staffId: e.target.value })}>
                <option value="all">All Staff Members</option>
                {meta.staff.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.roleTitle})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Title</label>
              <input required value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Message / Instruction</label>
              <textarea required rows={2} value={notifForm.text} onChange={(e) => setNotifForm({ ...notifForm, text: e.target.value })} placeholder="e.g. VIP client arriving at 5 PM..." />
            </div>
            <button type="submit" className="btn-primary full-width">
              <Send size={15} /> Push Notification to Staff
            </button>
          </form>

          <h3 style={{ marginTop: 22 }}><Clock size={16} /> Service Revisit Windows</h3>
          <div className="bills-list" style={{ marginTop: 10 }}>
            {data.services.slice(0, 5).map((s) => (
              <div key={s.id} className="draft-line">
                <strong>{s.name}</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="number"
                    className="mini-num-input"
                    defaultValue={s.revisitDays}
                    onBlur={(e) => updateServiceRevisit(s.id, e.target.value).then(() => setMsg("Revisit window updated!"))}
                  />
                  <span className="muted-sm">days</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <h3><CheckCheck size={16} /> Sent Messages Log</h3>
          {data.messages.length === 0 ? (
            <p className="muted-sm" style={{ marginTop: 10 }}>No messages sent yet.</p>
          ) : (
            <div className="bills-list" style={{ marginTop: 12 }}>
              {data.messages.map((m) => (
                <div key={m.id} className="bill-list-card">
                  <div className="bill-list-top">
                    <strong>{m.customerName}</strong>
                    <span className="badge-green">{m.status}</span>
                  </div>
                  <p style={{ fontSize: 13, margin: "6px 0" }}>{m.text}</p>
                  <div className="muted-sm">
                    {m.type} · By: {m.sentBy || "Salon"} · {m.sentAt}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
