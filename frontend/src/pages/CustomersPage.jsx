import React, { useEffect, useState } from "react";
import { Plus, Search, Award, Package as PkgIcon, Trash2, MessageSquare } from "lucide-react";
import SendMessageModal from "../components/SendMessageModal";
import AppLayout from "../components/AppLayout";
import {
  createCustomer,
  createMembershipPlan,
  createServicePackage,
  deleteCustomer,
  getAuth,
  getCustomers,
  getMeta,
  updateCustomer
} from "../api";

export default function CustomersPage() {
  const user = getAuth()?.user;
  const canDelete = user?.role === "owner" || user?.role === "manager";
  const [tab, setTab] = useState("profiles");
  const [meta, setMeta] = useState({ branches: [], membershipPlans: [], servicePackages: [] });
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCust, setSelectedCust] = useState(null);
  const [msg, setMsg] = useState("");
  const [msgTarget, setMsgTarget] = useState(null);

  const [newCust, setNewCust] = useState({ name: "", mobile: "", email: "", password: "", preferences: "", formulaNotes: "" });
  const [newPlan, setNewPlan] = useState({ name: "", price: "", validityDays: 180, discountPercent: 15, benefits: "" });
  const [newPkg, setNewPkg] = useState({ name: "", price: "", totalCredits: 5, includedServices: "", validityDays: 180 });

  async function load() {
    const [m, c] = await Promise.all([getMeta(), getCustomers(selectedBranch, search)]);
    setMeta(m);
    setCustomers(c);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [selectedBranch, search]);

  async function handleAddCustomer(e) {
    e.preventDefault();
    await createCustomer({ ...newCust, branchId: selectedBranch === "all" ? "br-1" : selectedBranch });
    setNewCust({ name: "", mobile: "", email: "", password: "", preferences: "", formulaNotes: "" });
    setMsg("Customer profile added!");
    load();
  }

  async function handleDeleteCustomer(id, name, e) {
    e.stopPropagation();
    if (!window.confirm(`Delete customer "${name}" permanently?`)) return;
    await deleteCustomer(id);
    if (selectedCust?.id === id) setSelectedCust(null);
    setMsg(`Customer "${name}" deleted.`);
    load();
  }

  async function handleUpdateCust(e) {
    e.preventDefault();
    if (!selectedCust) return;
    const updated = await updateCustomer(selectedCust.id, {
      preferences: selectedCust.preferences,
      formulaNotes: selectedCust.formulaNotes,
      email: selectedCust.email
    });
    setSelectedCust(updated);
    setMsg("Customer profile & formula updated!");
    load();
  }

  async function handleAssignMembership(custId, planId) {
    if (!planId) return;
    const updated = await updateCustomer(custId, { assignMembershipId: planId });
    setSelectedCust(updated);
    setMsg("Membership assigned!");
    load();
  }

  async function handleAssignPackage(custId, pkgId) {
    if (!pkgId) return;
    const updated = await updateCustomer(custId, { assignPackageId: pkgId });
    setSelectedCust(updated);
    setMsg("Service package assigned!");
    load();
  }

  async function handleAddPlan(e) {
    e.preventDefault();
    await createMembershipPlan(newPlan);
    setNewPlan({ name: "", price: "", validityDays: 180, discountPercent: 15, benefits: "" });
    setMsg("Membership plan created!");
    load();
  }

  async function handleAddPkg(e) {
    e.preventDefault();
    await createServicePackage(newPkg);
    setNewPkg({ name: "", price: "", totalCredits: 5, includedServices: "", validityDays: 180 });
    setMsg("Service package created!");
    load();
  }

  return (
    <AppLayout
      title="Customers, Memberships & Packages"
      subtitle="Add/delete clients, save hair colour formulas, memberships & package credits"
      branches={meta.branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      <div className="pill-tabs" style={{ marginBottom: 16 }}>
        <button className={`pill-tab ${tab === "profiles" ? "active" : ""}`} onClick={() => setTab("profiles")}>
          Customer Profiles ({customers.length})
        </button>
        <button className={`pill-tab ${tab === "memberships" ? "active" : ""}`} onClick={() => setTab("memberships")}>
          <Award size={14} /> Membership Plans ({meta.membershipPlans.length})
        </button>
        <button className={`pill-tab ${tab === "packages" ? "active" : ""}`} onClick={() => setTab("packages")}>
          <PkgIcon size={14} /> Service Packages ({meta.servicePackages.length})
        </button>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      {tab === "profiles" && (
        <div className="two-col-grid">
          <div className="panel-card">
            <div className="toolbar-row" style={{ marginBottom: 10 }}>
              <div className="search-input-bar" style={{ flex: 1, marginBottom: 0 }}>
                <Search size={16} />
                <input placeholder="Search customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {selectedCust && (
                <button className="btn-sm-primary" onClick={() => setSelectedCust(null)}>+ New</button>
              )}
            </div>

            {customers.length === 0 ? (
              <p className="muted-sm">No customers yet. Add your first real customer on the right!</p>
            ) : (
              <div className="cust-list">
                {customers.map((c) => (
                  <div
                    key={c.id}
                    className={`cust-row-card ${selectedCust?.id === c.id ? "selected" : ""}`}
                    onClick={() => setSelectedCust(c)}
                  >
                    <div>
                      <strong>{c.name}</strong>
                      <div className="muted-sm">+91 {c.mobile} · Visits: {c.totalVisits}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {c.membership && <span className="badge-green">{c.membership.discountPercent}% VIP</span>}
                      <button type="button" className="btn-sm-outline" onClick={(e) => { e.stopPropagation(); setMsgTarget({ id: c.id, name: c.name, mobile: c.mobile, serviceId: c.lastServiceId }); }} title="Send Message"><MessageSquare size={13} /> Msg</button>
                      {canDelete && (
                        <button
                          type="button"
                          className="icon-danger"
                          title="Delete Customer"
                          onClick={(e) => handleDeleteCustomer(c.id, c.name, e)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel-card">
            {selectedCust ? (
              <form onSubmit={handleUpdateCust}>
                <h3>{selectedCust.name} — Profile &amp; Formula</h3>
                <p className="muted-sm" style={{ marginBottom: 14 }}>
                  +91 {selectedCust.mobile} · Last Visit: {selectedCust.lastVisitDate}
                </p>

                <div className="form-group">
                  <label>Gmail</label>
                  <input value={selectedCust.email || ""} onChange={(e) => setSelectedCust({ ...selectedCust, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Client Preferences &amp; Notes</label>
                  <textarea rows={2} value={selectedCust.preferences || ""} onChange={(e) => setSelectedCust({ ...selectedCust, preferences: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Hair Colour / Chemical Formula</label>
                  <textarea rows={2} value={selectedCust.formulaNotes || ""} onChange={(e) => setSelectedCust({ ...selectedCust, formulaNotes: e.target.value })} />
                </div>
                <button type="submit" className="btn-primary">Save Profile</button>

                <hr className="divider-line" />
                <div className="form-grid-2">
                  <div className="form-group">
                    <label>Assign Membership</label>
                    <select value={selectedCust.membership?.planId || ""} onChange={(e) => handleAssignMembership(selectedCust.id, e.target.value)}>
                      <option value="">-- Select Plan --</option>
                      {meta.membershipPlans.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.discountPercent}%)</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Assign Service Package</label>
                    <select value={selectedCust.package?.pkgId || ""} onChange={(e) => handleAssignPackage(selectedCust.id, e.target.value)}>
                      <option value="">-- Select Package --</option>
                      {meta.servicePackages.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.totalCredits} credits)</option>)}
                    </select>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAddCustomer}>
                <h3>Add New Customer Profile</h3>
                <div className="form-group" style={{ marginTop: 12 }}>
                  <label>Full Name</label>
                  <input required value={newCust.name} onChange={(e) => setNewCust({ ...newCust, name: e.target.value })} />
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label>Mobile Number</label>
                    <input required maxLength={10} value={newCust.mobile} onChange={(e) => setNewCust({ ...newCust, mobile: e.target.value.replace(/\D/g, "") })} />
                  </div>
                  <div className="form-group">
                    <label>Gmail (Optional)</label>
                    <input type="email" value={newCust.email} onChange={(e) => setNewCust({ ...newCust, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Login Password (Optional — so user can sign in)</label>
                  <input value={newCust.password} onChange={(e) => setNewCust({ ...newCust, password: e.target.value })} placeholder="Set password for customer dashboard" />
                </div>
                <div className="form-group">
                  <label>Preferences</label>
                  <input value={newCust.preferences} onChange={(e) => setNewCust({ ...newCust, preferences: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Hair Colour Formula</label>
                  <input value={newCust.formulaNotes} onChange={(e) => setNewCust({ ...newCust, formulaNotes: e.target.value })} />
                </div>
                <button type="submit" className="btn-primary full-width"><Plus size={16} /> Create Customer</button>
              </form>
            )}
          </div>
        </div>
      )}

      {tab === "memberships" && (
        <div className="two-col-grid">
          <div className="panel-card">
            <h3>Active Membership Plans</h3>
            <div className="bills-list" style={{ marginTop: 12 }}>
              {meta.membershipPlans.map((p) => (
                <div key={p.id} className="bill-list-card">
                  <div className="bill-list-top"><strong>{p.name}</strong><strong className="text-red">₹{p.price}</strong></div>
                  <div className="muted-sm">{p.discountPercent}% Discount · Valid {p.validityDays} days</div>
                  <p style={{ fontSize: 13, marginTop: 6 }}>{p.benefits}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="panel-card">
            <h3>Create Membership Plan</h3>
            <form onSubmit={handleAddPlan} style={{ marginTop: 12 }}>
              <div className="form-group"><label>Plan Name</label><input required value={newPlan.name} onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })} /></div>
              <div className="form-grid-3">
                <div className="form-group"><label>Price (₹)</label><input required type="number" value={newPlan.price} onChange={(e) => setNewPlan({ ...newPlan, price: e.target.value })} /></div>
                <div className="form-group"><label>Discount (%)</label><input required type="number" value={newPlan.discountPercent} onChange={(e) => setNewPlan({ ...newPlan, discountPercent: e.target.value })} /></div>
                <div className="form-group"><label>Validity (Days)</label><input required type="number" value={newPlan.validityDays} onChange={(e) => setNewPlan({ ...newPlan, validityDays: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Benefits</label><input value={newPlan.benefits} onChange={(e) => setNewPlan({ ...newPlan, benefits: e.target.value })} /></div>
              <button type="submit" className="btn-primary full-width">Save Plan</button>
            </form>
          </div>
        </div>
      )}

      {tab === "packages" && (
        <div className="two-col-grid">
          <div className="panel-card">
            <h3>Service Packages</h3>
            <div className="bills-list" style={{ marginTop: 12 }}>
              {meta.servicePackages.map((p) => (
                <div key={p.id} className="bill-list-card">
                  <div className="bill-list-top"><strong>{p.name}</strong><strong className="text-red">₹{p.price}</strong></div>
                  <div className="muted-sm">{p.totalCredits} Credits · Valid {p.validityDays} days</div>
                  <p style={{ fontSize: 13, marginTop: 6 }}>Includes: {p.includedServices}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="panel-card">
            <h3>Create Service Package</h3>
            <form onSubmit={handleAddPkg} style={{ marginTop: 12 }}>
              <div className="form-group"><label>Package Name</label><input required value={newPkg.name} onChange={(e) => setNewPkg({ ...newPkg, name: e.target.value })} /></div>
              <div className="form-grid-3">
                <div className="form-group"><label>Price (₹)</label><input required type="number" value={newPkg.price} onChange={(e) => setNewPkg({ ...newPkg, price: e.target.value })} /></div>
                <div className="form-group"><label>Total Credits</label><input required type="number" value={newPkg.totalCredits} onChange={(e) => setNewPkg({ ...newPkg, totalCredits: e.target.value })} /></div>
                <div className="form-group"><label>Validity (Days)</label><input required type="number" value={newPkg.validityDays} onChange={(e) => setNewPkg({ ...newPkg, validityDays: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Included Services</label><input value={newPkg.includedServices} onChange={(e) => setNewPkg({ ...newPkg, includedServices: e.target.value })} /></div>
              <button type="submit" className="btn-primary full-width">Create Package</button>
            </form>
          </div>
        </div>
      )}
      <SendMessageModal customer={msgTarget} onClose={() => setMsgTarget(null)} onSent={(m) => setMsg(m)} />
    </AppLayout>
  );
}
