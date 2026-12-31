import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CheckCircle2, IndianRupee, Scissors, BellRing, Award, CheckCheck } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { getAuth, getCustomerDashboard, markCustomerMessagesRead } from "../api";

export default function CustomerDashboardPage() {
  const user = getAuth()?.user;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user?.customerId) return;
    try {
      const res = await getCustomerDashboard(user.customerId);
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // Auto-poll every 3 seconds so messages from Owner/Manager/Reception appear live!
    const poll = setInterval(load, 3000);
    return () => clearInterval(poll);
  }, [user?.customerId]);

  const unreadMessages = (data?.messages || []).filter((m) => !m.read);

  async function handleMarkRead() {
    if (!user?.customerId) return;
    await markCustomerMessagesRead(user.customerId);
    load();
  }

  return (
    <AppLayout
      title={`Welcome, ${user?.name || "Customer"}`}
      subtitle="Aapki saari salon visits, services history, bills aur live notifications"
    >
      {loading || !data ? (
        <div className="panel-card">Loading your salon dashboard...</div>
      ) : (
        <>
          {unreadMessages.length > 0 && (
            <div className="unread-banner">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <BellRing size={20} />
                <strong>
                  TECH-TEX Salon se {unreadMessages.length} naya message aaya hai!
                </strong>
              </div>
              <button className="btn-sm-primary" onClick={handleMarkRead}>
                <CheckCheck size={14} /> Mark All Read
              </button>
            </div>
          )}

          <div className="kpi-grid">
            <div className="kpi-card kpi-red">
              <div className="kpi-top"><span>Total Salon Visits</span><Calendar size={18} /></div>
              <h3>{data.stats.totalSalonVisits}</h3>
              <p>Aap itni baar TECH-TEX Unisex Salon aaye hain</p>
            </div>

            <div className="kpi-card">
              <div className="kpi-top"><span>Salon Services Done</span><CheckCircle2 size={18} color="#16a34a" /></div>
              <h3>{data.stats.completedServicesCount}</h3>
              <p>Salon team dwara complete ki gayi services</p>
            </div>

            <div className="kpi-card">
              <div className="kpi-top"><span>Upcoming Bookings</span><Scissors size={18} color="#dc2626" /></div>
              <h3>{data.stats.upcomingAppointments}</h3>
              <p>Active / booked appointments</p>
            </div>

            <div className="kpi-card">
              <div className="kpi-top"><span>Total Spent</span><IndianRupee size={18} color="#dc2626" /></div>
              <h3>₹{data.stats.totalSpent.toLocaleString("en-IN")}</h3>
              <p>Gmail: {data.customer.email || "Not set"}</p>
            </div>
          </div>

          {/* Live Notifications & Messages from Owner / Manager / Reception */}
          <div className="panel-card">
            <div className="panel-head">
              <h3>
                <BellRing size={17} color="#dc2626" /> Salon Notifications &amp; Messages{" "}
                {unreadMessages.length > 0 && (
                  <span className="notif-count-badge">{unreadMessages.length} NEW</span>
                )}
              </h3>
              {unreadMessages.length > 0 && (
                <button className="btn-sm-outline" onClick={handleMarkRead}>Mark Read</button>
              )}
            </div>
            {data.messages.length === 0 ? (
              <p className="muted-sm">Abhi koi message nahi aaya hai. Jab Owner, Manager ya Reception aapko message bhejenge to yahan turant dikhega.</p>
            ) : (
              <div className="bills-list">
                {data.messages.map((m) => (
                  <div key={m.id} className={`bill-list-card ${!m.read ? "notif-unread-card" : ""}`}>
                    <div className="bill-list-top">
                      <strong>
                        {!m.read && <span className="unread-dot" />}
                        {m.type}
                      </strong>
                      <span className="muted-sm">{m.sentAt}</span>
                    </div>
                    <p style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.5 }}>{m.text}</p>
                    <div className="muted-sm" style={{ marginTop: 6 }}>
                      From: <strong>{m.sentBy || "TECH-TEX Unisex Salon"}</strong>
                      {m.nextSuggestedDate ? ` · Next Cut / Visit Date: ${m.nextSuggestedDate}` : ""}
                    </div>
                    {m.bookingLink && (
                      <div style={{ marginTop: 10 }}>
                        <Link to={m.bookingLink} className="btn-sm-primary">
                          <Calendar size={13} /> Book Your Appointment Now
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

                    {/* Hair Growth & Care Timeline Card */}
          {data.careTimeline && (
            <div className="panel-card timeline-care-card">
              <div className="panel-head">
                <h3><Scissors size={17} color="#dc2626" /> My Hair &amp; Care Timeline</h3>
                <span className={`status-badge ${data.careTimeline.isDue ? "st-overdue" : "st-completed"}`}>
                  {data.careTimeline.isDue ? "Cut Due Now!" : `${data.careTimeline.daysRemaining} days left`}
                </span>
              </div>
              <div className="timeline-steps-grid">
                <div className="timeline-box">
                  <span className="muted-sm">Last Service</span>
                  <strong>{data.careTimeline.lastServiceName}</strong>
                  <div className="muted-sm">{data.careTimeline.lastVisitDate} ({data.careTimeline.daysSinceLastVisit} din pehle)</div>
                </div>
                <div className="timeline-box">
                  <span className="muted-sm">Care &amp; Growth Advice</span>
                  <p style={{ fontSize: 13, marginTop: 4 }}>{data.careTimeline.careTip}</p>
                </div>
                <div className="timeline-box">
                  <span className="muted-sm">Next Cut / Revisit Date</span>
                  <strong className="text-red">{data.careTimeline.nextDueDate}</strong>
                  <div style={{ marginTop: 8 }}>
                    <Link
                      to={`/book?service=${data.careTimeline.lastServiceId}&name=${encodeURIComponent(data.customer.name)}&mobile=${data.customer.mobile}`}
                      className="btn-sm-primary"
                    >
                      <Calendar size={13} /> Book Appointment
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(data.customer.membership || data.customer.package) && (
            <div className="panel-card">
              <div className="panel-head">
                <h3><Award size={17} color="#dc2626" /> Active Membership &amp; Package</h3>
              </div>
              <div className="two-col-grid">
                {data.customer.membership && (
                  <div className="bill-list-card">
                    <strong>{data.customer.membership.planName}</strong>
                    <div className="muted-sm">
                      {data.customer.membership.discountPercent}% Discount · Valid till {data.customer.membership.validTill}
                    </div>
                  </div>
                )}
                {data.customer.package && (
                  <div className="bill-list-card">
                    <strong>{data.customer.package.pkgName}</strong>
                    <div className="muted-sm">
                      Remaining Credits: {data.customer.package.totalCredits - data.customer.package.usedCredits} / {data.customer.package.totalCredits}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="toolbar-row">
            <div />
            <Link to="/book" className="btn-primary">
              <Calendar size={16} /> Book New Appointment
            </Link>
          </div>

          <div className="two-col-grid">
            <div className="panel-card">
              <h3>Kya-Kya Karwaya Hai (Completed Services)</h3>
              {data.servicesDone.length === 0 ? (
                <p className="muted-sm" style={{ marginTop: 10 }}>Abhi tak koi paid service record nahi hai.</p>
              ) : (
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Service / Product</th>
                        <th>Stylist</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.servicesDone.map((s, idx) => (
                        <tr key={idx}>
                          <td>{s.date}</td>
                          <td><strong>{s.name}</strong></td>
                          <td>{s.staffName}</td>
                          <td>{s.usedPackage ? "Package Credit" : `₹${s.price}`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="panel-card">
              <h3>My Appointments &amp; Live Tokens</h3>
              {data.appointments.length === 0 ? (
                <p className="muted-sm" style={{ marginTop: 10 }}>Abhi koi appointment nahi hai.</p>
              ) : (
                <div className="bills-list" style={{ marginTop: 12 }}>
                  {data.appointments.map((a) => (
                    <div key={a.id} className="bill-list-card">
                      <div className="bill-list-top">
                        <div>
                          <span className="token-pill">{a.token}</span>
                          <strong>{a.serviceName}</strong>
                          <div className="muted-sm">{a.date} · {a.time} · Stylist: {a.staffName}</div>
                          <div className="muted-sm" style={{ marginTop: 3 }}>
                            Payment:{" "}
                            <strong className={a.paymentVerified ? "text-green" : "text-red"}>
                              {a.paymentVerified ? `Paid ✓ (Verified by ${a.paymentVerifiedBy || "Salon"})` : "Pending Verification"}
                            </strong>
                          </div>
                        </div>
                        <span className={`status-badge st-${a.status}`}>{a.status.replace("_", " ")}</span>
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <Link to={`/q/${a.queueCode}`} className="text-link">Track Live Queue →</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AppLayout>
  );
}
