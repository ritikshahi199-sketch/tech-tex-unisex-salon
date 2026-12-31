import React, { useEffect, useState } from "react";
import { Plus, Trash2, Printer, RotateCcw, CheckCircle2, CreditCard, MessageSquare } from "lucide-react";
import SendMessageModal from "../components/SendMessageModal";
import AppLayout from "../components/AppLayout";
import {
  checkoutBill,
  createDraftBill,
  deleteBill,
  getAuth,
  getBills,
  getCustomers,
  getInventoryData,
  getMeta,
  refundBill,
  updateBill,
  verifyBillPayment
} from "../api";

export default function PosBillingPage() {
  const user = getAuth()?.user;
  const canDelete = user?.role === "owner" || user?.role === "manager";
  const [meta, setMeta] = useState({ branches: [], services: [], staff: [], salonInfo: {} });
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [customers, setCustomers] = useState([]);
  const [retailProducts, setRetailProducts] = useState([]);
  const [bills, setBills] = useState([]);

  const [activeBill, setActiveBill] = useState(null);
  const [newCustomerId, setNewCustomerId] = useState("");
  const [addType, setAddType] = useState("service");
  const [addItemId, setAddItemId] = useState("");
  const [addStaffId, setAddStaffId] = useState("st-1");
  const [usePkgCredit, setUsePkgCredit] = useState(false);

  const [upiAmt, setUpiAmt] = useState("");
  const [cardAmt, setCardAmt] = useState("");
  const [cashAmt, setCashAmt] = useState("");
  const [confirmPayTick, setConfirmPayTick] = useState(false);

  const [printBill, setPrintBill] = useState(null);
  const [msg, setMsg] = useState("");
  const [msgTarget, setMsgTarget] = useState(null);
  const [error, setError] = useState("");

  async function loadAll() {
    const [m, custs, inv, bList] = await Promise.all([
      getMeta(),
      getCustomers(selectedBranch),
      getInventoryData(selectedBranch),
      getBills(selectedBranch)
    ]);
    setMeta(m);
    setCustomers(custs);
    const retail = (inv.inventory || []).filter((i) => i.type === "Retail Product");
    setRetailProducts(retail);
    setBills(bList);
    if (!newCustomerId && custs.length) setNewCustomerId(custs[0].id);
    if (!addItemId && m.services.length) setAddItemId(m.services[0].id);
  }

  useEffect(() => {
    loadAll().catch(() => {});
  }, [selectedBranch]);

  async function handleStartDraft() {
    setError("");
    setMsg("");
    if (!newCustomerId) return setError("Please add & select a customer first (from Customers page).");
    try {
      const draft = await createDraftBill({
        branchId: selectedBranch === "all" ? "br-1" : selectedBranch,
        customerId: newCustomerId,
        items: []
      });
      setActiveBill(draft);
      setMsg(`Draft Bill ${draft.id} created.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddItemToDraft() {
    if (!activeBill || !addItemId) return;
    const staffObj = meta.staff.find((s) => s.id === addStaffId) || meta.staff[0];
    let newItem = null;

    if (addType === "service") {
      const svc = meta.services.find((s) => s.id === addItemId);
      if (!svc) return;
      newItem = {
        kind: "service",
        refId: svc.id,
        name: svc.name,
        price: svc.price,
        qty: 1,
        staffId: staffObj?.id || "st-1",
        staffName: staffObj?.name || "Staff",
        usePackageCredit: usePkgCredit
      };
    } else {
      const prod = retailProducts.find((p) => p.id === addItemId);
      if (!prod) return;
      newItem = {
        kind: "product",
        refId: prod.id,
        name: prod.name,
        price: prod.retailPrice,
        qty: 1,
        staffId: staffObj?.id || "st-1",
        staffName: staffObj?.name || "Staff",
        usePackageCredit: false
      };
    }

    const updated = await updateBill(activeBill.id, { items: [...activeBill.items, newItem] });
    setActiveBill(updated);
    setUsePkgCredit(false);
    setUpiAmt(String(updated.total));
    setCardAmt("");
    setCashAmt("");
    loadAll();
  }

  async function handleRemoveItem(index) {
    if (!activeBill) return;
    const nextItems = activeBill.items.filter((_, i) => i !== index);
    const updated = await updateBill(activeBill.id, { items: nextItems });
    setActiveBill(updated);
    setUpiAmt(String(updated.total));
    setCardAmt("");
    setCashAmt("");
    loadAll();
  }

  async function handleCheckout(e) {
    e.preventDefault();
    if (!activeBill) return;
    setError("");
    setMsg("");
    const payments = [
      { mode: "UPI", amount: Number(upiAmt || 0) },
      { mode: "Card", amount: Number(cardAmt || 0) },
      { mode: "Cash", amount: Number(cashAmt || 0) }
    ].filter((p) => p.amount > 0);

    try {
      const paid = await checkoutBill(activeBill.id, payments, confirmPayTick, `${user?.name || "Staff"} (${user?.role?.toUpperCase()})`);
      setActiveBill(null);
      if (paid.status === "paid") {
        setPrintBill(paid);
        setMsg(`Invoice ${paid.id} verified PAID & generated!`);
      } else {
        setMsg(`Bill ${paid.id} saved as Payment Pending Verification. Tick "Verify Payment" to mark it PAID.`);
      }
      setConfirmPayTick(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRefund(billId) {
    const reason = window.prompt("Enter refund reason:", "Service adjustment");
    if (!reason) return;
    await refundBill(billId, reason);
    setMsg(`Bill ${billId} refunded.`);
    loadAll();
  }

  async function handleDeleteBill(billId) {
    if (!window.confirm(`Delete bill ${billId}?`)) return;
    await deleteBill(billId);
    if (activeBill?.id === billId) setActiveBill(null);
    setMsg(`Bill ${billId} deleted.`);
    loadAll();
  }

  const activeCustomer = activeBill ? customers.find((c) => c.id === activeBill.customerId) : null;
  const remainingCredits = activeCustomer?.package
    ? activeCustomer.package.totalCredits - activeCustomer.package.usedCredits
    : 0;

  return (
    <AppLayout
      title="Walk-in & POS Billing"
      subtitle="Draft-based checkout, membership/package redemption, split payments & branded PDF invoices"
      branches={meta.branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      {msg && <div className="alert-success">{msg}</div>}
      {error && <div className="alert-error">{error}</div>}

      <div className="two-col-grid">
        <div className="panel-card">
          <h3>1. Create New Draft Bill</h3>
          <div className="inline-form-row" style={{ marginTop: 10 }}>
            <select value={newCustomerId} onChange={(e) => setNewCustomerId(e.target.value)}>
              {customers.length === 0 ? (
                <option value="">No customers yet — add in Customers page</option>
              ) : (
                customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.mobile}) {c.membership ? `★ ${c.membership.discountPercent}% OFF` : ""}
                  </option>
                ))
              )}
            </select>
            <button type="button" className="btn-primary" onClick={handleStartDraft}>
              <Plus size={16} /> New Draft
            </button>
          </div>

          {activeBill && (
            <div className="draft-workspace">
              <div className="draft-head">
                <div>
                  <span className="token-pill">{activeBill.id}</span>
                  <strong>{activeBill.customerName}</strong>
                </div>
                {activeCustomer?.membership && (
                  <span className="badge-green">
                    {activeCustomer.membership.planName} ({activeCustomer.membership.discountPercent}% OFF)
                  </span>
                )}
              </div>

              {remainingCredits > 0 && (
                <div className="alert-info">
                  Active Package: <strong>{activeCustomer.package.pkgName}</strong> — {remainingCredits} credits left!
                </div>
              )}

              <div className="add-item-box">
                <div className="pill-tabs">
                  <button
                    type="button"
                    className={`pill-tab ${addType === "service" ? "active" : ""}`}
                    onClick={() => {
                      setAddType("service");
                      setAddItemId(meta.services[0]?.id || "");
                    }}
                  >
                    + Service
                  </button>
                  <button
                    type="button"
                    className={`pill-tab ${addType === "product" ? "active" : ""}`}
                    onClick={() => {
                      setAddType("product");
                      setAddItemId(retailProducts[0]?.id || "");
                    }}
                  >
                    + Retail Product
                  </button>
                </div>

                <div className="form-grid-2" style={{ marginTop: 10 }}>
                  <select value={addItemId} onChange={(e) => setAddItemId(e.target.value)}>
                    {addType === "service"
                      ? meta.services.map((s) => (
                          <option key={s.id} value={s.id}>{s.name} — ₹{s.price}</option>
                        ))
                      : retailProducts.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} — ₹{p.retailPrice} (Stock: {p.stock})</option>
                        ))}
                  </select>

                  <select value={addStaffId} onChange={(e) => setAddStaffId(e.target.value)}>
                    {meta.staff.map((st) => (
                      <option key={st.id} value={st.id}>Staff: {st.name}</option>
                    ))}
                  </select>
                </div>

                {addType === "service" && remainingCredits > 0 && (
                  <label className="checkbox-inline" style={{ marginTop: 8 }}>
                    <input type="checkbox" checked={usePkgCredit} onChange={(e) => setUsePkgCredit(e.target.checked)} />
                    <span>Redeem 1 Package Credit (₹0 charge)</span>
                  </label>
                )}

                <button type="button" className="btn-outline full-width" style={{ marginTop: 10 }} onClick={handleAddItemToDraft}>
                  <Plus size={15} /> Add to Draft Bill
                </button>
              </div>

              <div className="draft-items-list">
                {activeBill.items.length === 0 ? (
                  <p className="muted-sm">No items added yet.</p>
                ) : (
                  activeBill.items.map((it, idx) => (
                    <div key={idx} className="draft-line">
                      <div>
                        <strong>{it.name}</strong>
                        <div className="muted-sm">{it.kind.toUpperCase()} · Staff: {it.staffName}</div>
                      </div>
                      <div className="draft-line-right">
                        <strong>{it.usePackageCredit ? "₹0" : `₹${it.price}`}</strong>
                        <button type="button" className="icon-danger" onClick={() => handleRemoveItem(idx)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="bill-summary-box">
                <div><span>Subtotal</span><strong>₹{activeBill.subtotal.toFixed(2)}</strong></div>
                <div><span>Membership Discount</span><strong className="text-green">- ₹{activeBill.discount.toFixed(2)}</strong></div>
                <div><span>GST (18%)</span><strong>₹{activeBill.gst.toFixed(2)}</strong></div>
                <div className="grand-total-row"><span>Payable Total</span><strong>₹{activeBill.total.toFixed(2)}</strong></div>
              </div>

              {activeBill.items.length > 0 && (
                <form onSubmit={handleCheckout} className="split-pay-box">
                  <h4><CreditCard size={15} /> Split Payment Checkout</h4>
                  <div className="form-grid-3" style={{ marginTop: 8 }}>
                    <div className="form-group">
                      <label>UPI (₹)</label>
                      <input type="number" step="0.01" value={upiAmt} onChange={(e) => setUpiAmt(e.target.value)} placeholder="0" />
                    </div>
                    <div className="form-group">
                      <label>Card (₹)</label>
                      <input type="number" step="0.01" value={cardAmt} onChange={(e) => setCardAmt(e.target.value)} placeholder="0" />
                    </div>
                    <div className="form-group">
                      <label>Cash (₹)</label>
                      <input type="number" step="0.01" value={cashAmt} onChange={(e) => setCashAmt(e.target.value)} placeholder="0" />
                    </div>
                  </div>
                  <label className="checkbox-inline" style={{ marginBottom: 12 }}>
                    <input
                      type="checkbox"
                      checked={confirmPayTick}
                      onChange={(e) => setConfirmPayTick(e.target.checked)}
                    />
                    <span>Tick to confirm payment received (Unticked = Pending Verification)</span>
                  </label>
                  <button type="submit" className="btn-primary full-width">
                    <CheckCircle2 size={16} /> {confirmPayTick ? "Verify Paid & Generate PDF Invoice" : "Save as Payment Pending"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="panel-card">
          <h3>2. Draft Bills &amp; Invoices</h3>
          {bills.length === 0 ? (
            <p className="muted-sm" style={{ marginTop: 10 }}>No bills created yet.</p>
          ) : (
            <div className="bills-list" style={{ marginTop: 12 }}>
              {bills.map((b) => (
                <div key={b.id} className="bill-list-card">
                  <div className="bill-list-top">
                    <div>
                      <span className="token-pill">{b.id}</span>
                      <strong>{b.customerName}</strong>
                      <div className="muted-sm">{b.date} · {b.items.length} items</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <strong className="text-red">₹{b.total.toFixed(2)}</strong>
                      <div><span className={`status-badge st-${b.status}`}>{b.status}</span></div>
                    </div>
                  </div>

                  {b.payments?.length > 0 && (
                    <div className="muted-sm" style={{ marginTop: 6 }}>
                      Split: {b.payments.map((p) => `${p.mode} ₹${p.amount}`).join(" + ")}
                    </div>
                  )}

                  <div className="bill-card-actions">
                    {b.status === "pending_verification" && (
                      <button
                        type="button"
                        className="btn-sm-primary"
                        onClick={() =>
                          verifyBillPayment(b.id, `${user?.name || "Admin"} (${user?.role?.toUpperCase()})`).then((paid) => {
                            setPrintBill(paid);
                            setMsg(`Bill ${b.id} ticked & verified PAID!`);
                            loadAll();
                          })
                        }
                      >
                        <CheckCircle2 size={14} /> Tick Verify Payment Paid
                      </button>
                    )}
                    {b.status === "draft" && (
                      <button
                        type="button"
                        className="btn-sm-primary"
                        onClick={() => {
                          setActiveBill(b);
                          setUpiAmt(String(b.total));
                          setCardAmt("");
                          setCashAmt("");
                        }}
                      >
                        Resume Draft
                      </button>
                    )}
                    {b.status === "paid" && (
                      <>
                        <button type="button" className="btn-sm-outline" onClick={() => setPrintBill(b)}>
                          <Printer size={14} /> PDF Invoice
                        </button>
                        <button type="button" className="btn-sm-danger" onClick={() => handleRefund(b.id)}>
                          <RotateCcw size={14} /> Refund
                        </button>
                      </>
                    )}
                    <button type="button" className="btn-sm-outline" onClick={() => setMsgTarget({ id: b.customerId, name: b.customerName, mobile: b.mobile })}><MessageSquare size={13} /> Message</button>
                    {canDelete && (
                      <button type="button" className="btn-sm-danger" onClick={() => handleDeleteBill(b.id)}>
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {printBill && (
        <div className="modal-overlay" onClick={() => setPrintBill(null)}>
          <div className="invoice-modal" onClick={(e) => e.stopPropagation()}>
            <div className="invoice-paper" id="printable-invoice">
              <div className="inv-brand-bar">
                <div>
                  <h2>TECH-TEX Unisex Salon</h2>
                  <p>Phone: +91 7237042741 | ritikshahi199@gmail.com</p>
                  <p>GSTIN: {meta.salonInfo?.gstNumber || "09AABCT1234F1Z5"}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong>TAX INVOICE</strong>
                  <p>{printBill.id}</p>
                  <p>{printBill.date}</p>
                </div>
              </div>

              <div className="inv-client-row">
                <div><strong>Billed To:</strong> {printBill.customerName} (+91 {printBill.mobile})</div>
                <div><strong>Status:</strong> {printBill.status.toUpperCase()}</div>
              </div>

              <table className="data-table">
                <thead>
                  <tr><th>Item</th><th>Stylist</th><th>Amount</th></tr>
                </thead>
                <tbody>
                  {printBill.items.map((it, i) => (
                    <tr key={i}>
                      <td>{it.name} {it.usePackageCredit ? "(Package Credit)" : ""}</td>
                      <td>{it.staffName}</td>
                      <td>₹{it.usePackageCredit ? "0.00" : Number(it.price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="bill-summary-box" style={{ marginTop: 14 }}>
                <div><span>Subtotal</span><strong>₹{printBill.subtotal.toFixed(2)}</strong></div>
                <div><span>Discount</span><strong>- ₹{printBill.discount.toFixed(2)}</strong></div>
                <div><span>GST (18%)</span><strong>₹{printBill.gst.toFixed(2)}</strong></div>
                <div className="grand-total-row"><span>Grand Total</span><strong>₹{printBill.total.toFixed(2)}</strong></div>
              </div>

              <div className="muted-sm" style={{ marginTop: 10 }}>
                Payment Mode: {printBill.payments?.map((p) => `${p.mode}: ₹${p.amount}`).join(" | ")}
              </div>
              <p className="inv-thanks">Thank you for visiting TECH-TEX Unisex Salon!</p>
            </div>

            <div className="invoice-modal-actions">
              <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> Download / Print PDF</button>
              <button className="btn-outline" onClick={() => setPrintBill(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      <SendMessageModal customer={msgTarget} onClose={() => setMsgTarget(null)} onSent={(m) => setMsg(m)} />
    </AppLayout>
  );
}
