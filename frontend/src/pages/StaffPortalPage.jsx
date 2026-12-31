import React, { useEffect, useState } from "react";
import { IndianRupee, Target, Calendar, BellRing, Send, RefreshCw, CheckCheck } from "lucide-react";
import AppLayout from "../components/AppLayout";
import SendMessageModal from "../components/SendMessageModal";
import {
  getAppointments,
  getAuth,
  getStaffNotifications,
  getStaffPerformance,
  markStaffNotificationsRead,
  sendMessageApi,
  updateAppointment
} from "../api";
import { subscribeStaffNotifications } from "../firebase";

export default function StaffPortalPage() {
  const user = getAuth()?.user;
  const staffId = user?.staffId || "st-1";
  const [perf, setPerf] = useState(null);
  const [visits, setVisits] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [msg, setMsg] = useState("");
  const [msgTarget, setMsgTarget] = useState(null);

  async function load() {
    const [p, appts, notifs] = await Promise.all([
      getStaffPerformance("all", staffId),
      getAppointments("all", staffId),
      getStaffNotifications(staffId)
    ]);
    setPerf(p[0] || null);
    setVisits(appts);
    setNotifications(notifs);
  }

  useEffect(() => {
    load().catch(() => {});
    const unsub = subscribeStaffNotifications(staffId, (cloudList) => {
      if (cloudList.length) {
        setNotifications((prev) => {
          const ids = new Set(cloudList.map((c) => c.id));
          return [...cloudList, ...prev.filter((p) => !ids.has(p.id))];
        });
      }
    });
    // Real-time 2.5s polling so new bookings & notifications appear immediately!
    const poll = setInterval(() => {
      load().catch(() => {});
    }, 2500);
    return () => {
      unsub();
      clearInterval(poll);
    };
  }, [staffId]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleMarkAllRead() {
    await markStaffNotificationsRead(staffId);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  async function markStatus(id, status) {
    await updateAppointment(id, { status });
    setMsg(`Visit updated to ${status.replace("_", " ")}!`);
    load();
  }

  async function notifyCustomer(v) {
    await sendMessageApi({
      customerId: v.customerId,
      customerName: v.customerName,
      mobile: v.mobile,
      staffId,
      channel: "Firebase + Staff Portal",
      type: "Stylist Update",
      text: `Hi ${v.customerName}, your stylist ${user?.name} is ready for your ${v.serviceName} (${v.token})!`
    });
    setMsg(`Notification sent to ${v.customerName}!`);
    load();
  }

  return (
    <AppLayout
      title={`My Staff Portal — ${user?.name} (${user?.loginId || staffId})`}
      subtitle="Live booking notifications, assigned salon visits, personal earnings & targets"
    >
      {unreadCount > 0 && (
        <div className="unread-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BellRing size={20} />
            <strong>
              You have {unreadCount} new booking notification{unreadCount > 1 ? "s" : ""}!
            </strong>
          </div>
          <button className="btn-sm-primary" onClick={handleMarkAllRead}>
            <CheckCheck size={14} /> Mark All Read
          </button>
        </div>
      )}

      {msg && <div className="alert-success">{msg}</div>}

      {perf && (
        <div className="kpi-grid">
          <div className="kpi-card kpi-red">
            <div className="kpi-top"><span>My Commission Earned</span><IndianRupee size={18} /></div>
            <h3>₹{perf.earnedCommission.toLocaleString("en-IN")}</h3>
            <p>Rate: {perf.commissionRate}% · Pending: ₹{perf.pendingSettlement}</p>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span>My Revenue</span><Target size={18} color="#dc2626" /></div>
            <h3>₹{perf.revenueGenerated.toLocaleString("en-IN")}</h3>
            <p>Target: ₹{perf.monthlyTarget.toLocaleString("en-IN")} ({perf.targetProgress}%)</p>
          </div>
          <div className="kpi-card">
            <div className="kpi-top"><span>Assigned Visits</span><Calendar size={18} color="#dc2626" /></div>
            <h3>{visits.length}</h3>
            <p>Clients Served: {perf.clientsServed}</p>
          </div>
        </div>
      )}

      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-head">
            <h3>My Assigned Salon Visits ({visits.length})</h3>
            <button className="btn-sm-outline" onClick={() => load()}>
              <RefreshCw size={13} /> Refresh
            </button>
          </div>
          {visits.length === 0 ? (
            <p className="muted-sm">No visits booked for you yet. Jab koi aapko book karega, yahan turant dikhega.</p>
          ) : (
            <div className="bills-list">
              {visits.map((v) => (
                <div key={v.id} className="bill-list-card">
                  <div className="bill-list-top">
                    <div>
                      <span className="token-pill">{v.token}</span>
                      <strong>{v.customerName}</strong>
                      <div className="muted-sm">{v.serviceName} · {v.date} {v.time}</div>
                    </div>
                    <span className={`status-badge st-${v.status}`}>{v.status.replace("_", " ")}</span>
                  </div>
                  <div className="bill-card-actions">
                    {v.status !== "completed" && (
                      <>
                        <button className="btn-sm-outline" onClick={() => markStatus(v.id, "in_service")}>Start</button>
                        <button className="btn-sm-primary" onClick={() => markStatus(v.id, "completed")}>Complete</button>
                      </>
                    )}
                    <label className="pay-verify-tick">
                      <input
                        type="checkbox"
                        checked={Boolean(v.paymentVerified)}
                        onChange={(e) =>
                          updateAppointment(v.id, {
                            paymentVerified: e.target.checked,
                            verifiedBy: `${user?.name || "Staff"} (STAFF)`
                          }).then(() => {
                            setMsg(e.target.checked ? `Payment verified PAID for ${v.customerName}!` : `Payment marked Pending.`);
                            load();
                          })
                        }
                      />
                      <span className={`status-badge ${v.paymentVerified ? "st-paid" : "st-overdue"}`}>
                        {v.paymentVerified ? "Payment Paid ✓" : "Verify Payment"}
                      </span>
                    </label>
                    <button className="btn-sm-outline" onClick={() => setMsgTarget({ id: v.customerId, name: v.customerName, mobile: v.mobile, serviceId: v.serviceId })}>
                      <Send size={12} /> Message Client
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-head">
            <h3>
              <BellRing size={16} color="#dc2626" /> Live Notifications{" "}
              {unreadCount > 0 && <span className="notif-count-badge">{unreadCount} NEW</span>}
            </h3>
            {notifications.length > 0 && (
              <button className="btn-sm-outline" onClick={handleMarkAllRead}>Mark Read</button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="muted-sm">Abhi koi notification nahi hai. Koi customer aapko book karega to notification yahan turant aa jayega.</p>
          ) : (
            <div className="bills-list">
              {notifications.map((n) => (
                <div key={n.id} className={`bill-list-card ${!n.read ? "notif-unread-card" : ""}`}>
                  <div className="bill-list-top">
                    <strong>{!n.read && <span className="unread-dot" />}{n.title}</strong>
                    <span className="muted-sm">{n.createdAt}</span>
                  </div>
                  <p style={{ fontSize: 13, marginTop: 5 }}>{n.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <SendMessageModal customer={msgTarget} onClose={() => setMsgTarget(null)} onSent={(m) => { setMsg(m); load(); }} />
    </AppLayout>
  );
}
