import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Scissors, ArrowLeft, Clock } from "lucide-react";
import { createAppointment, getAuth, getMeta, getSlots } from "../api";

export default function PublicBookingPage() {
  const user = getAuth()?.user;
  const [searchParams] = useSearchParams();
  const [meta, setMeta] = useState({ branches: [], services: [], staff: [] });
  const [branchId, setBranchId] = useState("br-1");
  const [serviceId, setServiceId] = useState(searchParams.get("service") || "srv-1");
  const [staffId, setStaffId] = useState("any");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [time, setTime] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [customerName, setCustomerName] = useState(
    searchParams.get("name") || (user?.role === "customer" ? user.name : "")
  );
  const [mobile, setMobile] = useState(
    searchParams.get("mobile") || (user?.role === "customer" ? user.mobile : "")
  );
  const [confirmed, setConfirmed] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMeta().then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    getSlots(date, branchId, staffId).then((res) => setSlots(res.slots || [])).catch(() => {});
  }, [date, branchId, staffId]);

  const selectedService = meta.services.find((s) => s.id === serviceId);

  async function handleBook(e) {
    e.preventDefault();
    setError("");
    if (!time) return setError("Please select a time slot.");
    try {
      const appt = await createAppointment({
        branchId,
        serviceId,
        staffId,
        date,
        time,
        customerName,
        mobile,
        paymentMode,
        type: "Website Booking"
      });
      setConfirmed(appt);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="public-shell">
      <header className="public-red-header">
        <div className="public-container">
          <div className="public-header-row">
            <div className="public-brand"><Scissors size={22} /><strong>TECH-TEX Unisex Salon</strong></div>
            <Link to={user?.role === "customer" ? "/customer-dashboard" : "/login"} className="login-pill-link">
              {user?.role === "customer" ? "My Dashboard" : "Sign In / Login"}
            </Link>
          </div>
          <h1>Direct Online Appointment Booking</h1>
          <p>Contact: +91 7237042741 · ritikshahi199@gmail.com</p>
        </div>
      </header>

      <main className="public-container" style={{ marginTop: -36 }}>
        <div className="panel-card">
          {confirmed ? (
            <div style={{ textAlign: "center", padding: "24px 10px" }}>
              <CheckCircle2 size={50} color="#dc2626" />
              <h2 style={{ marginTop: 10 }}>Appointment Booked!</h2>
              <p className="muted-sm" style={{ margin: "6px 0 12px" }}>
                Token: <strong>{confirmed.token}</strong> · {confirmed.serviceName} on {confirmed.date} at {confirmed.time} · Stylist Notified: <strong>{confirmed.staffName}</strong>
              </p>
              <div className="alert-warn" style={{ justifyContent: "center", marginBottom: 18 }}>
                <Clock size={16} />
                <span>
                  Payment Status: <strong>Pending Verification</strong> ({confirmed.paymentMode}) — Salon Staff / Manager / Admin tick karne ke baad hi Payment Complete dikhega.
                </span>
              </div>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <Link to={`/q/${confirmed.queueCode}`} className="btn-primary">Track Live Queue Status</Link>
                <button className="btn-outline" onClick={() => setConfirmed(null)}>Book Another</button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBook}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label>Select Branch</label>
                  <select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                    {meta.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Select Service</label>
                  <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                    {meta.services.map((s) => <option key={s.id} value={s.id}>{s.name} — ₹{s.price} ({s.duration} min)</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Preferred Stylist</label>
                  <select value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                    <option value="any">Any Available Stylist</option>
                    {meta.staff.filter((st) => st.branchId === branchId).map((st) => (
                      <option key={st.id} value={st.id}>{st.name} ({st.roleTitle})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Date</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
              </div>

              {selectedService?.careTip && (
                <div className="alert-info">
                  <strong>Care &amp; Growth Timeline ({selectedService.revisitDays} Days):</strong> {selectedService.careTip}
                </div>
              )}

              <div className="form-group">
                <label>Available Time Slots</label>
                <div className="slot-grid">
                  {slots.slice(0, 24).map((s) => (
                    <button key={s.time} type="button" disabled={!s.available} className={`slot-btn ${time === s.time ? "active" : ""}`} onClick={() => setTime(s.time)}>
                      {s.time}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-3">
                <div className="form-group"><label>Your Name</label><input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} /></div>
                <div className="form-group"><label>Mobile Number</label><input required maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))} /></div>
                <div className="form-group">
                  <label>Payment Mode</label>
                  <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                    <option value="UPI">UPI (Verify at Salon)</option>
                    <option value="Card">Card (Verify at Salon)</option>
                    <option value="Cash">Cash at Salon</option>
                  </select>
                </div>
              </div>

              <p className="muted-sm" style={{ marginBottom: 12 }}>
                * Note: Payment status <strong>Pending</strong> rahega jab tak Staff, Manager, Reception ya Admin payment verify karke tick nahi kar dete.
              </p>

              {error && <div className="alert-error">{error}</div>}
              <button type="submit" className="btn-primary full-width">Confirm Appointment</button>
            </form>
          )}
        </div>
        <div style={{ textAlign: "center", marginTop: 14 }}>
          <Link to="/login" className="text-link"><ArrowLeft size={14} /> Back to Sign In</Link>
        </div>
      </main>
    </div>
  );
}
