import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Phone,
  Mail,
  Scissors,
  Sparkles,
  Crown,
  Gem,
  Heart,
  Palette,
  Star,
  Flame,
  Sun,
  Flower2,
  Smile,
  Award
} from "lucide-react";
import { submitDemoRequest } from "../api";

const SALON_ICONS = [
  { name: "Scissors", label: "Scissors", Comp: Scissors },
  { name: "Sparkles", label: "Glow", Comp: Sparkles },
  { name: "Crown", label: "Royal", Comp: Crown },
  { name: "Gem", label: "Luxury", Comp: Gem },
  { name: "Heart", label: "Care", Comp: Heart },
  { name: "Palette", label: "Color", Comp: Palette },
  { name: "Star", label: "Premium", Comp: Star },
  { name: "Flame", label: "Trend", Comp: Flame },
  { name: "Sun", label: "Radiance", Comp: Sun },
  { name: "Flower2", label: "Spa", Comp: Flower2 },
  { name: "Smile", label: "Beauty", Comp: Smile },
  { name: "Award", label: "Studio", Comp: Award }
];

export default function DemoRequestPage() {
  const [form, setForm] = useState({
    name: "",
    salonName: "",
    salonIcon: "Scissors",
    phone: "",
    email: "",
    branchCount: 1,
    notes: ""
  });
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState("");

  const SelectedIconObj = SALON_ICONS.find((i) => i.name === form.salonIcon) || SALON_ICONS[0];
  const SelectedIconComp = SelectedIconObj.Comp;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await submitDemoRequest(form);
      setDone(res);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="public-shell">
      <header className="public-red-header">
        <div className="public-container">
          <div className="public-header-row">
            <div className="public-brand">
              <Scissors size={22} />
              <strong>TECH-TEX Unisex Salon OS</strong>
            </div>
            <Link to="/login" className="login-pill-link">Sign In / Login</Link>
          </div>
          <h1>Get Started — Request Plans &amp; Demo</h1>
          <p>Har salon ke size aur branches ke hisaab se custom setup aur pricing plan payein.</p>
        </div>
      </header>

      <main className="public-container" style={{ marginTop: -36 }}>
        <div className="two-col-grid">
          <div className="panel-card">
            {done ? (
              <div style={{ textAlign: "center", padding: 20 }}>
                <CheckCircle2 size={48} color="#dc2626" />
                <h2 style={{ marginTop: 10 }}>Request Received!</h2>
                <p className="muted-sm" style={{ margin: "8px 0 16px" }}>
                  Reference ID: <strong>{done.id}</strong>. Hamari team jald hi <strong>{done.salonName}</strong> ke liye contact karegi.
                </p>
                <Link to="/login" className="btn-primary">Go to Sign In / Dashboard</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <h3>Request Custom Plan &amp; Demo</h3>

                <div className="form-group" style={{ marginTop: 14 }}>
                  <label>Your Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Full name"
                  />
                </div>

                {/* Salon Name with Tap-to-Expand Related Icons Picker */}
                <div className="form-group">
                  <label>Salon Name (Tap icon to choose salon icon)</label>
                  <div className="salon-icon-input-row">
                    <button
                      type="button"
                      className="salon-icon-trigger"
                      onClick={() => setIconPickerOpen(!iconPickerOpen)}
                      title="Tap to choose salon icon"
                    >
                      <SelectedIconComp size={20} color="#dc2626" />
                    </button>
                    <input
                      required
                      value={form.salonName}
                      onChange={(e) => setForm({ ...form, salonName: e.target.value })}
                      placeholder="e.g. TECH-TEX Unisex Salon"
                    />
                  </div>

                  {iconPickerOpen && (
                    <div className="icon-picker-drawer">
                      <p className="muted-sm" style={{ marginBottom: 8 }}>Select Salon Icon:</p>
                      <div className="icon-picker-grid">
                        {SALON_ICONS.map((ic) => {
                          const IconComp = ic.Comp;
                          return (
                            <button
                              key={ic.name}
                              type="button"
                              className={`icon-choice-btn ${form.salonIcon === ic.name ? "active" : ""}`}
                              onClick={() => {
                                setForm({ ...form, salonIcon: ic.name });
                                setIconPickerOpen(false);
                              }}
                            >
                              <IconComp size={18} />
                              <span>{ic.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="7237042741"
                    />
                  </div>
                  <div className="form-group">
                    <label>Gmail Address</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="ritikshahi199@gmail.com"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Number of Branches</label>
                  <input
                    type="number"
                    min="1"
                    value={form.branchCount}
                    onChange={(e) => setForm({ ...form, branchCount: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Requirements / Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="POS billing, inventory, staff portal, multi-branch reports..."
                  />
                </div>

                {error && <div className="alert-error">{error}</div>}
                <button type="submit" className="btn-primary full-width">Request Demo &amp; Pricing</button>
              </form>
            )}
          </div>

          <div className="panel-card">
            <h3>Direct Admin Contact</h3>
            <p className="muted-sm" style={{ margin: "8px 0 16px" }}>
              Seedhe admin se baat karke apne salon ke liye demo aur custom pricing lein.
            </p>
            <div className="bill-summary-box">
              <div>
                <span><Phone size={14} /> Call / WhatsApp</span>
                <strong>+91 7237042741</strong>
              </div>
              <div>
                <span><Mail size={14} /> Gmail</span>
                <strong>ritikshahi199@gmail.com</strong>
              </div>
            </div>
            <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              <Link to="/book" className="btn-outline full-width">Preview Website Booking</Link>
              <Link to="/login" className="btn-primary full-width">Customer Sign In / Sign Up</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
