import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Scissors, Heart, Calendar } from "lucide-react";
import { getLiveQueue } from "../api";

const STEPS = [
  { key: "checked_in", label: "Checked in" },
  { key: "stylist_assigned", label: "Stylist assigned" },
  { key: "in_service", label: "In service" },
  { key: "completed", label: "Completed" }
];

export default function LiveQueuePage() {
  const { code } = useParams();
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await getLiveQueue(code);
        if (active) setEntry(res);
      } catch (err) {
        if (active) setError(err.message);
      }
    }
    load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [code]);

  const stepIdx = entry ? Math.max(0, STEPS.findIndex((s) => s.key === entry.status)) : 0;

  return (
    <div className="public-shell">
      <header className="public-red-header">
        <div className="public-container">
          <div className="public-header-row">
            <div className="public-brand"><Scissors size={22} /><strong>TECH-TEX Smart Queue</strong></div>
            <Link to="/book" className="login-pill-link">Book Next Visit</Link>
          </div>
          <h1>{entry?.branchName || "TECH-TEX Unisex Salon"}</h1>
          <p>This page updates by itself · Support: +91 7237042741</p>
        </div>
      </header>

      <main className="public-container" style={{ marginTop: -36 }}>
        {error ? (
          <div className="panel-card">{error}</div>
        ) : !entry ? (
          <div className="panel-card">Loading live queue token...</div>
        ) : (
          <div className="two-col-grid">
            <div className="panel-card">
              <div className="bill-list-top">
                <div>
                  <p className="muted-sm">Welcome to TECH-TEX Unisex Salon</p>
                  <h2>Hi {entry.customerName}</h2>
                </div>
                <div className="token-big-box">
                  <span>YOUR NUMBER</span>
                  <strong>{entry.token}</strong>
                </div>
              </div>

              <div className="stepper-row-4">
                {STEPS.map((st, idx) => (
                  <div key={st.key} className="step-col">
                    <div className={`step-dot ${idx <= stepIdx ? "done" : ""}`}><Check size={15} /></div>
                    <span>{st.label}</span>
                  </div>
                ))}
              </div>

              <div className="bill-summary-box" style={{ marginTop: 18 }}>
                <div><span>Service</span><strong>{entry.serviceName} (₹{entry.servicePrice})</strong></div>
                <div><span>Stylist</span><strong>{entry.staffName}</strong></div>
                <div><span>Slot</span><strong>{entry.date} · {entry.time}</strong></div>
                <div>
                  <span>Payment</span>
                  <strong className={entry.paymentVerified ? "text-green" : "text-red"}>
                    {entry.paymentVerified ? `Paid ✓ (Verified by ${entry.paymentVerifiedBy || "Salon"})` : "Pending Verification"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="panel-card" style={{ textAlign: "center" }}>
              <Heart size={32} fill="#dc2626" color="#dc2626" />
              <h3 style={{ marginTop: 8 }}>Thank you, {entry.customerName}!</h3>
              <p className="muted-sm" style={{ margin: "6px 0 14px" }}>
                Your next {entry.serviceName.toLowerCase()} is due around <strong>{entry.nextDueDate}</strong>.
              </p>
              {entry.invoice ? (
                <div className="alert-info">Invoice <strong>{entry.invoice.id}</strong> Ready — Total Paid: <strong>₹{entry.invoice.total}</strong></div>
              ) : (
                <div className="alert-info">Your digital invoice will appear here as soon as your bill is completed.</div>
              )}
              <Link to="/book" className="btn-primary full-width" style={{ marginTop: 12 }}>
                <Calendar size={16} /> Book My Next Visit
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
