import React, { useEffect, useState } from "react";
import { Plus, MinusCircle, Trash2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import {
  createExpense,
  deleteExpenseApi,
  deleteInventoryApi,
  getAuth,
  getInventoryData,
  getMeta,
  recordPurchase,
  recordUsage
} from "../api";

export default function InventoryPage() {
  const user = getAuth()?.user;
  const canDelete = user?.role === "owner" || user?.role === "manager";
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(user?.role === "owner" ? "all" : user?.branchId || "br-1");
  const [data, setData] = useState({ inventory: [], purchases: [], expenses: [] });
  const [msg, setMsg] = useState("");

  const [purchaseForm, setPurchaseForm] = useState({ itemId: "", supplier: "", qty: 5, totalCost: "" });
  const [expForm, setExpForm] = useState({ branchId: "br-1", category: "Electricity & AC", description: "", amount: "" });

  async function load() {
    const [m, inv] = await Promise.all([getMeta(), getInventoryData(selectedBranch)]);
    setBranches(m.branches || []);
    setData(inv);
    if (!purchaseForm.itemId && inv.inventory.length) {
      setPurchaseForm((prev) => ({ ...prev, itemId: inv.inventory[0].id }));
    }
  }

  useEffect(() => {
    load().catch(() => {});
  }, [selectedBranch]);

  async function handlePurchase(e) {
    e.preventDefault();
    await recordPurchase(purchaseForm);
    setMsg("Purchase added to stock!");
    setPurchaseForm({ ...purchaseForm, supplier: "", totalCost: "" });
    load();
  }

  async function handleExpense(e) {
    e.preventDefault();
    await createExpense({ ...expForm, branchId: selectedBranch === "all" ? expForm.branchId : selectedBranch });
    setMsg("Expense recorded!");
    setExpForm({ ...expForm, description: "", amount: "" });
    load();
  }

  return (
    <AppLayout
      title="Inventory, Purchases & Branch Expenses"
      subtitle="Track salon usage products, retail stock, supplier purchases & daily expenses"
      branches={branches}
      selectedBranch={selectedBranch}
      onBranchChange={setSelectedBranch}
    >
      {msg && <div className="alert-success">{msg}</div>}

      <div className="panel-card">
        <h3>Branch Product Stock</h3>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr><th>Product</th><th>Type</th><th>Stock</th><th>Cost / Retail</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {data.inventory.map((i) => (
                <tr key={i.id}>
                  <td><strong>{i.name}</strong></td>
                  <td>{i.type}</td>
                  <td><strong>{i.stock}</strong> {i.unit}</td>
                  <td>₹{i.costPrice} {i.retailPrice ? `/ ₹${i.retailPrice}` : ""}</td>
                  <td>
                    <span className={`status-badge ${i.stock <= i.minStock ? "st-overdue" : "st-completed"}`}>
                      {i.stock <= i.minStock ? "Low Stock" : "Healthy"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button className="btn-sm-outline" onClick={() => recordUsage({ itemId: i.id, qty: 1 }).then(load)}>
                        <MinusCircle size={13} /> Use 1
                      </button>
                      {canDelete && (
                        <button className="icon-danger" onClick={() => deleteInventoryApi(i.id).then(load)} title="Delete Product">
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
      </div>

      <div className="two-col-grid">
        <div className="panel-card">
          <h3>Add Supplier Purchase</h3>
          <form onSubmit={handlePurchase} style={{ marginTop: 12 }}>
            <div className="form-group">
              <label>Product</label>
              <select value={purchaseForm.itemId} onChange={(e) => setPurchaseForm({ ...purchaseForm, itemId: e.target.value })}>
                {data.inventory.map((i) => <option key={i.id} value={i.id}>{i.name} (Stock: {i.stock})</option>)}
              </select>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label>Supplier</label><input required value={purchaseForm.supplier} onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier: e.target.value })} /></div>
              <div className="form-group"><label>Qty</label><input required type="number" min="1" value={purchaseForm.qty} onChange={(e) => setPurchaseForm({ ...purchaseForm, qty: e.target.value })} /></div>
            </div>
            <div className="form-group"><label>Total Cost (₹)</label><input type="number" value={purchaseForm.totalCost} onChange={(e) => setPurchaseForm({ ...purchaseForm, totalCost: e.target.value })} /></div>
            <button type="submit" className="btn-primary full-width"><Plus size={15} /> Record Purchase</button>
          </form>
        </div>

        <div className="panel-card">
          <h3>Record Branch Expense</h3>
          <form onSubmit={handleExpense} style={{ marginTop: 12 }}>
            <div className="form-grid-2">
              <div className="form-group">
                <label>Category</label>
                <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                  <option>Electricity &amp; AC</option>
                  <option>Rent</option>
                  <option>Hospitality</option>
                  <option>Supplies</option>
                  <option>Maintenance</option>
                </select>
              </div>
              <div className="form-group"><label>Amount (₹)</label><input required type="number" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} /></div>
            </div>
            <div className="form-group"><label>Description</label><input required value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></div>
            <button type="submit" className="btn-primary full-width"><Plus size={15} /> Save Expense</button>
          </form>

          <div className="bills-list" style={{ marginTop: 14 }}>
            {data.expenses.map((e) => (
              <div key={e.id} className="draft-line">
                <div><strong>{e.category}</strong><div className="muted-sm">{e.description} · {e.date}</div></div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <strong className="text-red">- ₹{e.amount}</strong>
                  {canDelete && (
                    <button className="icon-danger" onClick={() => deleteExpenseApi(e.id).then(load)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
