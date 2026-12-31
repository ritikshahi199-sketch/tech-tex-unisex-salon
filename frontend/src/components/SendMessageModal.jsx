import React, { useState } from "react";
import { X, Send, Sparkles, Calendar } from "lucide-react";
import { getAuth, sendMessageApi } from "../api";

export default function SendMessageModal({ customer, onClose, onSent }) {
  const user = getAuth()?.user;
  const [type, setType] = useState("Custom Salon Notification");
  const [nextDate, setNextDate] = useState("");
  const [includeBookingLink, setIncludeBookingLink] = useState(true);
  const [text, setText] = useState(
    `Hi ${customer?.name || "Client"}, TECH-TEX Unisex Salon ki taraf se aapke liye update hai: `
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  if (!customer) return null;

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return setError("Please write a message first.");
    setError("");
    setSending(true);
    try {
      const bookingLink = includeBookingLink
        ? `/book?service=${customer.serviceId || "srv-1"}&name=${encodeURIComponent(customer.name || "")}&mobile=${customer.mobile || ""}`
        : "";

      await sendMessageApi({
        customerId: customer.id || customer.customerId || "",
        customerName: customer.name || customer.customerName || "Client",
        mobile: customer.mobile || "",
        staffId: user?.staffId || "",
        sentBy: `${user?.name || "Salon"} (${user?.role?.toUpperCase() || "TEAM"})`,
        nextSuggestedDate: nextDate,
        bookingLink,
        channel: "Firebase + Customer Dashboard",
        type,
        text: text.trim()
      });
      if (onSent) onSent(`Notification sent to ${customer.name || customer.customerName}!`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="msg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="msg-modal-head">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="msg-icon-badge">
              <Sparkles size={18} color="#fff" />
            </div>
            <div>
              <h3>Send Notification to Client</h3>
              <p className="muted-sm">
                To: <strong>{customer.name || customer.customerName}</strong> (+91 {customer.mobile})
              </p>
            </div>
          </div>
          <button type="button" className="icon-close-dark" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSend}>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Notification Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option>Custom Salon Notification</option>
                <option>Next Visit &amp; Haircut Reminder</option>
                <option>Appointment Update</option>
                <option>Special Offer / Discount</option>
                <option>Payment / Bill Update</option>
              </select>
            </div>

            <div className="form-group">
              <label><Calendar size={13} /> Next Suggested Date (Optional)</label>
              <input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label>Write Your Message</label>
            <textarea
              rows={4}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Jo bhi customer ko bhejna ho yahan likhein..."
            />
          </div>

          <label className="checkbox-inline" style={{ marginBottom: 14 }}>
            <input
              type="checkbox"
              checked={includeBookingLink}
              onChange={(e) => setIncludeBookingLink(e.target.checked)}
            />
            <span>Include "Book Your Appointment Now" button in notification</span>
          </label>

          {error && <div className="alert-error">{error}</div>}

          <div className="msg-modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={sending}>
              <Send size={15} /> {sending ? "Sending..." : "Send Notification"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
