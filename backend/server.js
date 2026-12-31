const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { INITIAL_DB } = require("./data/seed");

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, "data", "db.json");

app.use(cors());
app.use(express.json());

const sessions = new Map();

function initDB() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DB, null, 2), "utf-8");
  }
}

function readDB() {
  initDB();
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  if (!db.staffNotifications) db.staffNotifications = [];
  if (!db.messages) db.messages = [];
  return db;
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function shortId(prefix = "ID") {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function normalizeMobile(raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
}

function generateTimeSlots() {
  const slots = [];
  for (let h = 8; h <= 22; h++) {
    for (let m = 0; m < 60; m += 15) {
      if (h === 22 && m > 0) break;
      const period = h >= 12 ? "PM" : "AM";
      const dh = h % 12 === 0 ? 12 : h % 12;
      slots.push(`${dh}:${String(m).padStart(2, "0")} ${period}`);
    }
  }
  return slots;
}

function pushStaffNotification(db, { staffId, title, text, type = "info", meta = {} }) {
  const notif = {
    id: shortId("NTF"),
    staffId,
    title,
    text,
    type,
    meta,
    read: false,
    createdAt: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
  };
  db.staffNotifications.unshift(notif);
  return notif;
}

// ==================== AUTH ROUTES (ADMIN/STAFF + CUSTOMER) ====================

// 1. Admin / Manager / Reception / Staff Login (supports Login ID like staff1, Email, or Mobile)
app.post("/api/auth/login", (req, res) => {
  const rawId = String(req.body.loginId || req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const cleanMob = normalizeMobile(rawId);
  const db = readDB();

  const user = db.users.find((u) => {
    const idMatch =
      (u.loginId && u.loginId.toLowerCase() === rawId) ||
      (u.email && u.email.toLowerCase() === rawId) ||
      (cleanMob.length === 10 && u.mobile === cleanMob);
    return idMatch && u.password === password;
  });

  if (!user) {
    return res.status(401).json({ error: "Invalid Login ID / Email or password." });
  }
  const token = crypto.randomBytes(20).toString("hex");
  const safeUser = {
    id: user.id,
    name: user.name,
    loginId: user.loginId || user.email,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    branchId: user.branchId,
    staffId: user.staffId
  };
  sessions.set(token, safeUser);
  res.json({ token, user: safeUser });
});

// 2. Customer Sign Up (User creates own password + Gmail for recovery)
app.post("/api/auth/customer/signup", (req, res) => {
  const { name, mobile, email, password, branchId = "br-1" } = req.body;
  const cleanMobile = normalizeMobile(mobile);
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (!name || !name.trim()) return res.status(400).json({ error: "Full name is required." });
  if (cleanMobile.length !== 10) return res.status(400).json({ error: "Valid 10-digit mobile number is required." });
  if (!cleanEmail || !cleanEmail.includes("@")) return res.status(400).json({ error: "Valid Gmail address is required for password recovery." });
  if (!password || String(password).length < 4) return res.status(400).json({ error: "Password must be at least 4 characters." });

  const db = readDB();
  let cust = db.customers.find((c) => c.mobile === cleanMobile);
  if (cust && cust.password) {
    return res.status(400).json({ error: "Account already exists for this mobile number. Please Sign In." });
  }

  if (cust) {
    cust.name = name.trim();
    cust.email = cleanEmail;
    cust.password = String(password);
  } else {
    cust = {
      id: shortId("CUST"),
      name: name.trim(),
      mobile: cleanMobile,
      email: cleanEmail,
      password: String(password),
      branchId,
      preferences: "",
      formulaNotes: "",
      membership: null,
      package: null,
      lastVisitDate: todayISO(),
      lastServiceId: "srv-1",
      lastServiceName: "Hair Cut",
      totalVisits: 0,
      createdAt: new Date().toISOString()
    };
    db.customers.unshift(cust);
  }
  writeDB(db);

  const token = crypto.randomBytes(20).toString("hex");
  const safeUser = {
    id: cust.id,
    customerId: cust.id,
    name: cust.name,
    mobile: cust.mobile,
    email: cust.email,
    role: "customer",
    branchId: cust.branchId
  };
  sessions.set(token, safeUser);
  res.status(201).json({ token, user: safeUser });
});

// 3. Customer Sign In (Mobile Number + Password)
app.post("/api/auth/customer/signin", (req, res) => {
  const { mobile, password } = req.body;
  const cleanMobile = normalizeMobile(mobile);
  if (cleanMobile.length !== 10 || !password) {
    return res.status(400).json({ error: "10-digit mobile number and password are required." });
  }
  const db = readDB();
  const cust = db.customers.find((c) => c.mobile === cleanMobile);
  if (!cust || !cust.password) {
    return res.status(401).json({ error: "Account not found. Please Sign Up first." });
  }
  if (cust.password !== String(password)) {
    return res.status(401).json({ error: "Incorrect password. You can reset it using your Gmail." });
  }

  const token = crypto.randomBytes(20).toString("hex");
  const safeUser = {
    id: cust.id,
    customerId: cust.id,
    name: cust.name,
    mobile: cust.mobile,
    email: cust.email,
    role: "customer",
    branchId: cust.branchId
  };
  sessions.set(token, safeUser);
  res.json({ token, user: safeUser });
});

// 4. Customer Forgot Password (Verify Mobile + Registered Gmail -> Reset Password)
app.post("/api/auth/customer/reset-password", (req, res) => {
  const { mobile, email, newPassword } = req.body;
  const cleanMobile = normalizeMobile(mobile);
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (cleanMobile.length !== 10 || !cleanEmail || !newPassword || String(newPassword).length < 4) {
    return res.status(400).json({ error: "Valid mobile number, registered Gmail, and new password (min 4 chars) are required." });
  }

  const db = readDB();
  const cust = db.customers.find((c) => c.mobile === cleanMobile);
  if (!cust) {
    return res.status(404).json({ error: "No customer account found with this mobile number." });
  }
  if ((cust.email || "").toLowerCase() !== cleanEmail) {
    return res.status(400).json({ error: "Gmail address does not match our records for this mobile number." });
  }

  cust.password = String(newPassword);
  writeDB(db);
  res.json({ success: true, message: "Password reset successful! You can now Sign In with your new password." });
});

// 5. Customer Dashboard Data (Visit count, services done by salon, bills, appointments, notifications)
app.get("/api/customer/dashboard/:customerId", (req, res) => {
  const db = readDB();
  const cust = db.customers.find((c) => c.id === req.params.customerId);
  if (!cust) return res.status(404).json({ error: "Customer not found" });

  const myAppointments = db.appointments.filter((a) => a.customerId === cust.id || a.mobile === cust.mobile);
  const myBills = db.bills.filter((b) => b.customerId === cust.id || b.mobile === cust.mobile);
  const paidBills = myBills.filter((b) => b.status === "paid");
  const completedAppointments = myAppointments.filter((a) => a.status === "completed");
  const myMessages = db.messages.filter((m) => m.customerId === cust.id || m.mobile === cust.mobile);

  // Build Hair & Care Growth Timeline
  const lastSvc = db.services.find((s) => s.id === cust.lastServiceId) || db.services[0];
  const revisitDays = lastSvc ? lastSvc.revisitDays : 30;
  const lastDateObj = new Date(cust.lastVisitDate || todayISO());
  const dueDateObj = new Date(lastDateObj);
  dueDateObj.setDate(lastDateObj.getDate() + revisitDays);
  const daysSince = Math.max(0, Math.floor((new Date() - lastDateObj) / (1000 * 60 * 60 * 24)));
  const daysLeft = Math.ceil((dueDateObj - new Date()) / (1000 * 60 * 60 * 24));
  const careTimeline = {
    lastServiceId: lastSvc?.id || "srv-1",
    lastServiceName: cust.lastServiceName || lastSvc?.name || "Hair Cut",
    lastVisitDate: cust.lastVisitDate || todayISO(),
    daysSinceLastVisit: daysSince,
    revisitDays,
    nextDueDate: dueDateObj.toISOString().slice(0, 10),
    daysRemaining: daysLeft,
    isDue: daysLeft <= 0,
    careTip: lastSvc?.careTip || "Regular care rakhein aur samay par next appointment book karein."
  };

  // Build detailed history of every service performed by the salon
  const servicesDone = [];
  for (const b of paidBills) {
    for (const item of b.items || []) {
      servicesDone.push({
        billId: b.id,
        date: b.date,
        name: item.name,
        kind: item.kind,
        staffName: item.staffName,
        price: item.usePackageCredit ? 0 : item.price,
        usedPackage: Boolean(item.usePackageCredit)
      });
    }
  }

  const totalSpent = paidBills.reduce((sum, b) => sum + Number(b.total || 0), 0);
  const totalSalonVisits = Math.max(cust.totalVisits || 0, completedAppointments.length, paidBills.length);

  res.json({
    customer: {
      id: cust.id,
      name: cust.name,
      mobile: cust.mobile,
      email: cust.email,
      preferences: cust.preferences,
      formulaNotes: cust.formulaNotes,
      membership: cust.membership,
      package: cust.package,
      lastVisitDate: cust.lastVisitDate
    },
    stats: {
      totalSalonVisits,
      completedServicesCount: servicesDone.length || completedAppointments.length,
      upcomingAppointments: myAppointments.filter((a) => a.status !== "completed" && a.status !== "cancelled").length,
      totalSpent: Number(totalSpent.toFixed(2))
    },
    careTimeline,
    appointments: myAppointments,
    bills: myBills,
    servicesDone,
    messages: myMessages
  });
});

app.post("/api/auth/logout", (req, res) => {
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  sessions.delete(token);
  res.json({ success: true });
});

// ==================== BOOTSTRAP / META ====================

app.get("/api/meta", (req, res) => {
  const db = readDB();
  res.json({
    salonInfo: db.salonInfo,
    branches: db.branches,
    services: db.services,
    staff: db.staff,
    membershipPlans: db.membershipPlans,
    servicePackages: db.servicePackages
  });
});

// ==================== LIVE DASHBOARD & REPORTS ====================

app.get("/api/dashboard", (req, res) => {
  const { branchId = "all" } = req.query;
  const db = readDB();

  const matchBranch = (item) => branchId === "all" || item.branchId === branchId;
  const bills = db.bills.filter(matchBranch);
  const paidBills = bills.filter((b) => b.status === "paid");
  const refundedBills = bills.filter((b) => b.status === "refunded");
  const expenses = db.expenses.filter(matchBranch);
  const appointments = db.appointments.filter(matchBranch);
  const customers = db.customers.filter(matchBranch);
  const inventory = db.inventory.filter(matchBranch);

  const grossRevenue = paidBills.reduce((sum, b) => sum + Number(b.total || 0), 0);
  const totalRefunds = refundedBills.reduce((sum, b) => sum + Number(b.refundAmount || b.total || 0), 0);
  const netRevenue = Math.max(0, grossRevenue - totalRefunds);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const netProfit = netRevenue - totalExpenses;
  const avgBill = paidBills.length ? Number((grossRevenue / paidBills.length).toFixed(2)) : 0;
  const repeatCustomers = customers.filter((c) => (c.totalVisits || 0) > 1).length;
  const repeatRate = customers.length ? Math.round((repeatCustomers / customers.length) * 100) : 0;
  const lowStockCount = inventory.filter((i) => i.stock <= i.minStock).length;

  const paymentSplit = { UPI: 0, Card: 0, Cash: 0 };
  for (const b of paidBills) {
    for (const p of b.payments || []) {
      paymentSplit[p.mode] = (paymentSplit[p.mode] || 0) + Number(p.amount || 0);
    }
  }

  const branchSummary = db.branches.map((br) => {
    const bPaid = db.bills.filter((b) => b.branchId === br.id && b.status === "paid");
    const bExp = db.expenses.filter((e) => e.branchId === br.id);
    const rev = bPaid.reduce((s, b) => s + Number(b.total || 0), 0);
    const exp = bExp.reduce((s, e) => s + Number(e.amount || 0), 0);
    const appts = db.appointments.filter((a) => a.branchId === br.id).length;
    return {
      branchId: br.id,
      branchName: br.name,
      city: br.city,
      revenue: Number(rev.toFixed(2)),
      expenses: Number(exp.toFixed(2)),
      profit: Number((rev - exp).toFixed(2)),
      billsCount: bPaid.length,
      appointmentsCount: appts
    };
  });

  res.json({
    kpis: {
      netRevenue: Number(netRevenue.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
      totalRefunds: Number(totalRefunds.toFixed(2)),
      avgBill,
      repeatRate,
      todayAppointments: appointments.length,
      activeQueue: appointments.filter((a) => a.status !== "completed" && a.status !== "cancelled").length,
      draftBills: bills.filter((b) => b.status === "draft").length,
      lowStockCount
    },
    paymentSplit,
    branchSummary,
    recentBills: bills.slice(0, 6),
    recentAppointments: appointments.slice(0, 6)
  });
});

// ==================== APPOINTMENTS & PUBLIC BOOKING ====================

app.get("/api/appointments/slots", (req, res) => {
  const { date, branchId, staffId } = req.query;
  const db = readDB();
  const booked = db.appointments
    .filter(
      (a) =>
        a.date === date &&
        a.status !== "cancelled" &&
        (!branchId || a.branchId === branchId) &&
        (!staffId || staffId === "any" || a.staffId === staffId)
    )
    .map((a) => a.time);

  res.json({
    slots: generateTimeSlots().map((time) => ({
      time,
      available: !booked.includes(time)
    }))
  });
});

app.get("/api/appointments", (req, res) => {
  const { branchId = "all", staffId } = req.query;
  const db = readDB();
  let list = db.appointments;
  if (branchId !== "all") list = list.filter((a) => a.branchId === branchId);
  if (staffId) list = list.filter((a) => a.staffId === staffId);
  res.json(list);
});

app.get("/api/queue/:code", (req, res) => {
  const db = readDB();
  const appt = db.appointments.find(
    (a) => a.queueCode === req.params.code || a.token.toLowerCase() === req.params.code.toLowerCase()
  );
  if (!appt) return res.status(404).json({ error: "Queue token not found" });
  const branch = db.branches.find((b) => b.id === appt.branchId);
  const bill = db.bills.find((b) => b.customerId === appt.customerId && b.date === appt.date && b.status === "paid") || null;
  const svc = db.services.find((s) => s.id === appt.serviceId);
  const revisitDays = svc ? svc.revisitDays : 28;
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + revisitDays);
  res.json({
    ...appt,
    branchName: branch ? branch.name : "TECH-TEX Unisex Salon",
    invoice: bill,
    nextDueDate: nextDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  });
});

app.post("/api/appointments", (req, res) => {
  const { branchId, customerName, mobile, serviceId, staffId, date, time, type = "Website Booking", paymentMode = "Pay at Salon" } = req.body;
  if (!customerName || !mobile || !serviceId) {
    return res.status(400).json({ error: "Customer name, mobile, and service are required." });
  }
  const db = readDB();
  const cleanMobile = normalizeMobile(mobile);
  const service = db.services.find((s) => s.id === serviceId) || db.services[0];
  const targetBranch = branchId || "br-1";
  const staffMember =
    (staffId && staffId !== "any" ? db.staff.find((s) => s.id === staffId) : null) ||
    db.staff.find((s) => s.branchId === targetBranch && s.available) ||
    db.staff.find((s) => s.branchId === targetBranch) ||
    db.staff[0];

  let customer = db.customers.find((c) => c.mobile === cleanMobile);
  if (!customer) {
    customer = {
      id: shortId("CUST"),
      name: customerName.trim(),
      mobile: cleanMobile,
      email: "",
      password: "",
      branchId: branchId || "br-1",
      preferences: "",
      formulaNotes: "",
      membership: null,
      package: null,
      lastVisitDate: date || todayISO(),
      lastServiceId: service.id,
      lastServiceName: service.name,
      totalVisits: 0
    };
    db.customers.unshift(customer);
  }

  const tokenNum = `Q-${String(db.nextQueueCounter).padStart(3, "0")}`;
  db.nextQueueCounter += 1;

  const appt = {
    id: shortId("APT"),
    token: tokenNum,
    queueCode: `TTX${Math.random().toString(36).slice(2, 9).toUpperCase()}`,
    type,
    branchId: branchId || "br-1",
    customerId: customer.id,
    customerName: customer.name,
    mobile: customer.mobile,
    serviceId: service.id,
    serviceName: service.name,
    servicePrice: service.price,
    duration: service.duration,
    staffId: staffMember ? staffMember.id : "",
    staffName: staffMember ? staffMember.name : "Unassigned",
    date: date || todayISO(),
    time: time || new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    status: type === "Walk-in" ? "checked_in" : "booked",
    paymentMode,
    paymentStatus: "pending", // Never shows Paid until Staff/Manager/Reception/Admin ticks it
    paymentVerified: false,
    paymentVerifiedBy: ""
  };

  db.appointments.unshift(appt);

  // Notify the exact booked/assigned staff member!
  if (staffMember) {
    pushStaffNotification(db, {
      staffId: staffMember.id,
      title: `New Booking (${appt.token}) — ${appt.serviceName}`,
      text: `${appt.customerName} (+91 ${appt.mobile}) booked you for ${appt.serviceName} on ${appt.date} at ${appt.time}.`,
      type: "booking",
      meta: { token: appt.token, customerName: appt.customerName, serviceName: appt.serviceName, date: appt.date, time: appt.time }
    });
  }

  writeDB(db);
  res.status(201).json({
    ...appt,
    notifiedStaffLoginId: staffMember ? staffMember.loginId : null
  });
});

app.patch("/api/appointments/:id", (req, res) => {
  const db = readDB();
  const idx = db.appointments.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Appointment not found" });
  const { status, staffId, paymentVerified, verifiedBy } = req.body;
  const appt = db.appointments[idx];
  const cust = db.customers.find((c) => c.id === appt.customerId);

  if (typeof paymentVerified === "boolean") {
    appt.paymentVerified = paymentVerified;
    appt.paymentStatus = paymentVerified ? "paid" : "pending";
    appt.paymentVerifiedBy = paymentVerified ? (verifiedBy || "Salon Staff") : "";

    const rawMode = String(appt.paymentMode || "Cash");
    const payMode = rawMode.includes("UPI") ? "UPI" : rawMode.includes("Card") ? "Card" : "Cash";

    if (paymentVerified) {
      appt.paymentVerifiedAt = new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });

      // Sync with POS Bills so Dashboard (Net Revenue, Net Profit), Staff Commission, Customer History & Business Reports update automatically!
      let linkedBill = appt.linkedBillId ? db.bills.find((b) => b.id === appt.linkedBillId) : null;
      if (!linkedBill) {
        linkedBill = {
          id: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          linkedAppointmentId: appt.id,
          branchId: appt.branchId || "br-1",
          customerId: appt.customerId,
          customerName: appt.customerName,
          mobile: appt.mobile,
          status: "paid",
          paymentVerified: true,
          paymentVerifiedBy: appt.paymentVerifiedBy,
          items: [
            {
              kind: "service",
              refId: appt.serviceId,
              name: appt.serviceName,
              price: Number(appt.servicePrice || 0),
              qty: 1,
              staffId: appt.staffId,
              staffName: appt.staffName,
              usePackageCredit: false
            }
          ],
          subtotal: 0,
          discount: 0,
          gst: 0,
          total: 0,
          payments: [],
          refundAmount: 0,
          refundReason: "",
          date: appt.date || todayISO(),
          createdAt: new Date().toISOString(),
          paidAt: new Date().toISOString()
        };
        recalculateBill(linkedBill, cust, db.salonInfo.gstRate);
        linkedBill.payments = [{ mode: payMode, amount: linkedBill.total }];
        db.bills.unshift(linkedBill);
        appt.linkedBillId = linkedBill.id;
      } else {
        linkedBill.status = "paid";
        linkedBill.paymentVerified = true;
        linkedBill.paymentVerifiedBy = appt.paymentVerifiedBy;
        linkedBill.paidAt = new Date().toISOString();
        recalculateBill(linkedBill, cust, db.salonInfo.gstRate);
        if (!linkedBill.payments || linkedBill.payments.length === 0) {
          linkedBill.payments = [{ mode: payMode, amount: linkedBill.total }];
        }
      }

      // Update customer visit record once per appointment
      if (cust && !appt.visitCounted) {
        cust.totalVisits = (cust.totalVisits || 0) + 1;
        cust.lastVisitDate = appt.date || todayISO();
        cust.lastServiceId = appt.serviceId;
        cust.lastServiceName = appt.serviceName;
        appt.visitCounted = true;
      }

      // Notify assigned staff of revenue/commission credit
      if (appt.staffId) {
        pushStaffNotification(db, {
          staffId: appt.staffId,
          title: `Payment Verified (${appt.token})`,
          text: `${appt.customerName}'s payment of ₹${linkedBill.total.toFixed(2)} (${linkedBill.id}) verified by ${appt.paymentVerifiedBy}. Added to your revenue & commission.`,
          type: "commission"
        });
      }

      // Notify customer
      db.messages.unshift({
        id: shortId("MSG"),
        customerId: appt.customerId,
        customerName: appt.customerName,
        mobile: appt.mobile,
        sentBy: appt.paymentVerifiedBy,
        channel: "Firebase + App",
        type: "Payment Confirmed",
        text: `Your payment of ₹${linkedBill.total.toFixed(2)} (Invoice ${linkedBill.id}) for ${appt.serviceName} (${appt.token}) has been verified and marked PAID by ${appt.paymentVerifiedBy}.`,
        bookingLink: `/book?service=${appt.serviceId}&name=${encodeURIComponent(appt.customerName)}&mobile=${appt.mobile}`,
        read: false,
        status: "Delivered",
        sentAt: appt.paymentVerifiedAt
      });
    } else {
      // Unticked: revert linked bill to pending_verification so Revenue/Profit/Reports roll back accurately
      if (appt.linkedBillId) {
        const linkedBill = db.bills.find((b) => b.id === appt.linkedBillId);
        if (linkedBill) {
          linkedBill.status = "pending_verification";
          linkedBill.paymentVerified = false;
          linkedBill.paymentVerifiedBy = "";
          linkedBill.paidAt = null;
        }
      }
    }
  }

  if (status) {
    appt.status = status;
    if (status === "completed") {
      if (cust && !appt.visitCounted) {
        cust.totalVisits = (cust.totalVisits || 0) + 1;
        cust.lastVisitDate = appt.date || todayISO();
        cust.lastServiceId = appt.serviceId;
        cust.lastServiceName = appt.serviceName;
        appt.visitCounted = true;
      }
      db.messages.unshift({
        id: shortId("MSG"),
        customerId: appt.customerId,
        customerName: appt.customerName,
        mobile: appt.mobile,
        sentBy: appt.staffName || "TECH-TEX Unisex Salon",
        channel: "Firebase + App",
        type: "Service Completed",
        text: `Your ${appt.serviceName} by ${appt.staffName} at TECH-TEX Unisex Salon is completed!`,
        bookingLink: `/book?service=${appt.serviceId}&name=${encodeURIComponent(appt.customerName)}&mobile=${appt.mobile}`,
        read: false,
        status: "Delivered",
        sentAt: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
      });
    }
  }
  if (staffId) {
    const st = db.staff.find((s) => s.id === staffId);
    if (st) {
      appt.staffId = st.id;
      appt.staffName = st.name;
      pushStaffNotification(db, {
        staffId: st.id,
        title: `Visit Assigned (${appt.token})`,
        text: `You have been assigned to ${appt.customerName} for ${appt.serviceName}.`,
        type: "assigned"
      });
    }
  }
  writeDB(db);
  res.json(appt);
});

app.delete("/api/appointments/:id", (req, res) => {
  const db = readDB();
  db.appointments = db.appointments.filter((a) => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// ==================== POS BILLING ====================

function recalculateBill(bill, customer, gstRate = 0.18) {
  let subtotal = 0;
  let serviceSubtotal = 0;
  for (const item of bill.items) {
    if (item.usePackageCredit) continue;
    const lineTotal = Number(item.price) * Number(item.qty || 1);
    subtotal += lineTotal;
    if (item.kind === "service") serviceSubtotal += lineTotal;
  }
  const discountPct = customer?.membership?.discountPercent || 0;
  const discount = Number(((serviceSubtotal * discountPct) / 100).toFixed(2));
  const taxable = Math.max(0, subtotal - discount);
  const gst = Number((taxable * gstRate).toFixed(2));
  const total = Number((taxable + gst).toFixed(2));
  bill.subtotal = Number(subtotal.toFixed(2));
  bill.discount = discount;
  bill.gst = gst;
  bill.total = total;
  return bill;
}

app.get("/api/bills", (req, res) => {
  const { branchId = "all" } = req.query;
  const db = readDB();
  let list = db.bills;
  if (branchId !== "all") list = list.filter((b) => b.branchId === branchId);
  res.json(list);
});

app.post("/api/bills/draft", (req, res) => {
  const { branchId, customerId, items = [] } = req.body;
  const db = readDB();
  const customer = db.customers.find((c) => c.id === customerId);
  if (!customer) return res.status(400).json({ error: "Please select a customer." });

  const bill = {
    id: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: branchId || customer.branchId || "br-1",
    customerId: customer.id,
    customerName: customer.name,
    mobile: customer.mobile,
    status: "draft",
    items,
    subtotal: 0,
    discount: 0,
    gst: 0,
    total: 0,
    payments: [],
    refundAmount: 0,
    refundReason: "",
    date: todayISO(),
    createdAt: new Date().toISOString()
  };

  recalculateBill(bill, customer, db.salonInfo.gstRate);
  db.bills.unshift(bill);
  writeDB(db);
  res.status(201).json(bill);
});

app.patch("/api/bills/:id", (req, res) => {
  const db = readDB();
  const idx = db.bills.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Bill not found" });
  const bill = db.bills[idx];
  const customer = db.customers.find((c) => c.id === bill.customerId);
  if (Array.isArray(req.body.items)) bill.items = req.body.items;
  recalculateBill(bill, customer, db.salonInfo.gstRate);
  db.bills[idx] = bill;
  writeDB(db);
  res.json(bill);
});

app.post("/api/bills/:id/checkout", (req, res) => {
  const { payments = [], paymentVerified = false, verifiedBy = "" } = req.body;
  const db = readDB();
  const idx = db.bills.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Bill not found" });

  const bill = db.bills[idx];
  const customer = db.customers.find((c) => c.id === bill.customerId);
  recalculateBill(bill, customer, db.salonInfo.gstRate);

  const paidSum = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  if (Math.abs(paidSum - bill.total) > 1) {
    return res.status(400).json({ error: `Split payments total (₹${paidSum.toFixed(2)}) must match bill total (₹${bill.total.toFixed(2)}).` });
  }

  // Payment stays "pending_verification" unless Staff/Manager/Reception/Admin explicitly ticks paymentVerified
  bill.payments = payments.filter((p) => Number(p.amount) > 0);
  bill.paymentVerified = Boolean(paymentVerified);
  bill.paymentVerifiedBy = paymentVerified ? (verifiedBy || "Admin/Staff") : "";
  bill.status = paymentVerified ? "paid" : "pending_verification";
  bill.paidAt = paymentVerified ? new Date().toISOString() : null;

  if (!paymentVerified) {
    db.bills[idx] = bill;
    writeDB(db);
    return res.json(bill);
  }

  for (const item of bill.items) {
    if (item.kind === "product") {
      const inv = db.inventory.find((i) => i.id === item.refId);
      if (inv) inv.stock = Math.max(0, inv.stock - Number(item.qty || 1));
    }
    if (item.kind === "service" && item.usePackageCredit && customer?.package) {
      if (customer.package.usedCredits < customer.package.totalCredits) {
        customer.package.usedCredits += 1;
      }
    }
    if (item.staffId) {
      pushStaffNotification(db, {
        staffId: item.staffId,
        title: `Bill Completed (${bill.id})`,
        text: `${item.name} for ${bill.customerName} (₹${item.price}) credited to your performance.`,
        type: "commission"
      });
    }
  }

  if (customer) {
    customer.totalVisits = (customer.totalVisits || 0) + 1;
    customer.lastVisitDate = todayISO();
    const firstSvc = bill.items.find((i) => i.kind === "service");
    if (firstSvc) {
      customer.lastServiceId = firstSvc.refId;
      customer.lastServiceName = firstSvc.name;
    }
  }

  db.messages.unshift({
    id: shortId("MSG"),
    customerId: bill.customerId,
    customerName: bill.customerName,
    mobile: bill.mobile,
    channel: "Firebase + WhatsApp",
    type: "Digital Invoice",
    text: `Thank you for visiting TECH-TEX Unisex Salon! Invoice ${bill.id} for ₹${bill.total.toFixed(2)} has been generated.`,
    status: "Delivered",
    sentAt: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
  });

  db.bills[idx] = bill;
  writeDB(db);
  res.json(bill);
});


app.patch("/api/bills/:id/verify-payment", (req, res) => {
  const { verifiedBy = "Admin/Staff" } = req.body;
  const db = readDB();
  const idx = db.bills.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Bill not found" });

  const bill = db.bills[idx];
  const customer = db.customers.find((c) => c.id === bill.customerId);
  bill.status = "paid";
  bill.paymentVerified = true;
  bill.paymentVerifiedBy = verifiedBy;
  bill.paidAt = new Date().toISOString();

  for (const item of bill.items) {
    if (item.kind === "product") {
      const inv = db.inventory.find((i) => i.id === item.refId);
      if (inv) inv.stock = Math.max(0, inv.stock - Number(item.qty || 1));
    }
    if (item.kind === "service" && item.usePackageCredit && customer?.package) {
      if (customer.package.usedCredits < customer.package.totalCredits) {
        customer.package.usedCredits += 1;
      }
    }
    if (item.staffId) {
      pushStaffNotification(db, {
        staffId: item.staffId,
        title: `Payment Verified (${bill.id})`,
        text: `${item.name} for ${bill.customerName} (₹${item.price}) verified paid by ${verifiedBy}.`,
        type: "commission"
      });
    }
  }

  if (customer) {
    customer.totalVisits = (customer.totalVisits || 0) + 1;
    customer.lastVisitDate = todayISO();
    const firstSvc = bill.items.find((i) => i.kind === "service");
    if (firstSvc) {
      customer.lastServiceId = firstSvc.refId;
      customer.lastServiceName = firstSvc.name;
    }
  }

  db.messages.unshift({
    id: shortId("MSG"),
    customerId: bill.customerId,
    customerName: bill.customerName,
    mobile: bill.mobile,
    sentBy: verifiedBy,
    channel: "Firebase + App",
    type: "Payment Verified & Invoice Ready",
    text: `Your payment of ₹${bill.total.toFixed(2)} for Invoice ${bill.id} has been confirmed by ${verifiedBy}. Thank you for visiting TECH-TEX Unisex Salon!`,
    bookingLink: `/book?name=${encodeURIComponent(bill.customerName)}&mobile=${bill.mobile}`,
    read: false,
    status: "Delivered",
    sentAt: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
  });

  if (bill.linkedAppointmentId) {
    const linkedAppt = db.appointments.find((a) => a.id === bill.linkedAppointmentId);
    if (linkedAppt) {
      linkedAppt.paymentVerified = true;
      linkedAppt.paymentStatus = "paid";
      linkedAppt.paymentVerifiedBy = verifiedBy;
      linkedAppt.visitCounted = true;
    }
  }

  db.bills[idx] = bill;
  writeDB(db);
  res.json(bill);
});

app.post("/api/bills/:id/refund", (req, res) => {
  const { reason = "Customer requested refund" } = req.body;
  const db = readDB();
  const idx = db.bills.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Bill not found" });
  db.bills[idx].status = "refunded";
  db.bills[idx].refundAmount = db.bills[idx].total;
  db.bills[idx].refundReason = reason;
  writeDB(db);
  res.json(db.bills[idx]);
});

app.delete("/api/bills/:id", (req, res) => {
  const db = readDB();
  db.bills = db.bills.filter((b) => b.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// ==================== CUSTOMERS, MEMBERSHIPS & PACKAGES ====================

app.get("/api/customers", (req, res) => {
  const { branchId = "all", q = "" } = req.query;
  const db = readDB();
  let list = db.customers;
  if (branchId !== "all") list = list.filter((c) => c.branchId === branchId);
  if (q.trim()) {
    const term = q.trim().toLowerCase();
    list = list.filter((c) => c.name.toLowerCase().includes(term) || c.mobile.includes(term));
  }
  res.json(list.map(({ password, ...rest }) => rest));
});

app.post("/api/customers", (req, res) => {
  const { name, mobile, email = "", password = "", branchId = "br-1", preferences = "", formulaNotes = "" } = req.body;
  const cleanMobile = normalizeMobile(mobile);
  if (!name || cleanMobile.length !== 10) {
    return res.status(400).json({ error: "Name and 10-digit mobile number are required." });
  }
  const db = readDB();
  const cust = {
    id: shortId("CUST"),
    name: name.trim(),
    mobile: cleanMobile,
    email: email.trim().toLowerCase(),
    password: String(password || ""),
    branchId,
    preferences,
    formulaNotes,
    membership: null,
    package: null,
    lastVisitDate: todayISO(),
    lastServiceId: "srv-1",
    lastServiceName: "Hair Cut",
    totalVisits: 0
  };
  db.customers.unshift(cust);
  writeDB(db);
  const { password: _, ...safe } = cust;
  res.status(201).json(safe);
});

app.patch("/api/customers/:id", (req, res) => {
  const db = readDB();
  const idx = db.customers.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Customer not found" });

  const { preferences, formulaNotes, email, assignMembershipId, assignPackageId } = req.body;
  if (typeof preferences === "string") db.customers[idx].preferences = preferences;
  if (typeof formulaNotes === "string") db.customers[idx].formulaNotes = formulaNotes;
  if (typeof email === "string") db.customers[idx].email = email.trim().toLowerCase();

  if (assignMembershipId) {
    const plan = db.membershipPlans.find((p) => p.id === assignMembershipId);
    if (plan) {
      const valid = new Date();
      valid.setDate(valid.getDate() + plan.validityDays);
      db.customers[idx].membership = {
        planId: plan.id,
        planName: plan.name,
        discountPercent: plan.discountPercent,
        validTill: valid.toISOString().slice(0, 10)
      };
    }
  }

  if (assignPackageId) {
    const pkg = db.servicePackages.find((p) => p.id === assignPackageId);
    if (pkg) {
      db.customers[idx].package = {
        pkgId: pkg.id,
        pkgName: pkg.name,
        totalCredits: pkg.totalCredits,
        usedCredits: 0
      };
    }
  }

  writeDB(db);
  const { password: _, ...safe } = db.customers[idx];
  res.json(safe);
});

// Admin Delete Customer
app.delete("/api/customers/:id", (req, res) => {
  const db = readDB();
  db.customers = db.customers.filter((c) => c.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

app.post("/api/memberships", (req, res) => {
  const { name, price, validityDays, discountPercent, benefits } = req.body;
  if (!name || !price) return res.status(400).json({ error: "Plan name and price required." });
  const db = readDB();
  const plan = {
    id: shortId("MEM"),
    name,
    price: Number(price),
    validityDays: Number(validityDays || 180),
    discountPercent: Number(discountPercent || 10),
    benefits: benefits || ""
  };
  db.membershipPlans.push(plan);
  writeDB(db);
  res.status(201).json(plan);
});

app.post("/api/packages", (req, res) => {
  const { name, price, totalCredits, includedServices, validityDays } = req.body;
  if (!name || !price || !totalCredits) return res.status(400).json({ error: "Package name, price, and credits required." });
  const db = readDB();
  const pkg = {
    id: shortId("PKG"),
    name,
    price: Number(price),
    totalCredits: Number(totalCredits),
    includedServices: includedServices || "Any Salon Service",
    validityDays: Number(validityDays || 180)
  };
  db.servicePackages.push(pkg);
  writeDB(db);
  res.status(201).json(pkg);
});

// ==================== FOLLOW-UPS & FIREBASE-SYNCED MESSAGES / NOTIFICATIONS ====================

app.get("/api/followups", (req, res) => {
  const { branchId = "all" } = req.query;
  const db = readDB();
  const now = new Date();
  const customers = db.customers.filter((c) => branchId === "all" || c.branchId === branchId);

  const followups = customers.map((c) => {
    const svc = db.services.find((s) => s.id === c.lastServiceId) || db.services[0];
    const windowDays = svc ? svc.revisitDays : 30;
    const last = new Date(c.lastVisitDate || todayISO());
    const dueDate = new Date(last);
    dueDate.setDate(last.getDate() + windowDays);

    const diffDays = Math.floor((now - dueDate) / (1000 * 60 * 60 * 24));
    let bucket = "upcoming";
    if (diffDays > 0) bucket = "overdue";
    else if (diffDays === 0 || diffDays >= -3) bucket = "due_today";

    const daysSinceLastVisit = Math.max(0, Math.floor((now - last) / (1000 * 60 * 60 * 24)));
    return {
      customerId: c.id,
      customerName: c.name,
      mobile: c.mobile,
      branchId: c.branchId,
      lastVisitDate: c.lastVisitDate,
      daysSinceLastVisit,
      lastServiceId: c.lastServiceId || svc.id,
      lastServiceName: c.lastServiceName || svc.name,
      careTip: svc?.careTip || "Regular hair care rakhein aur due date par cut book karein.",
      revisitWindowDays: windowDays,
      dueDate: dueDate.toISOString().slice(0, 10),
      daysOverdue: diffDays > 0 ? diffDays : 0,
      bucket
    };
  });

  res.json({
    services: db.services,
    followups,
    messages: db.messages
  });
});

app.patch("/api/services/:id/revisit", (req, res) => {
  const db = readDB();
  const idx = db.services.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Service not found" });
  db.services[idx].revisitDays = Number(req.body.revisitDays || 30);
  writeDB(db);
  res.json(db.services[idx]);
});

app.post("/api/messages/send", (req, res) => {
  const {
    customerId,
    customerName,
    mobile,
    staffId = "",
    sentBy = "Salon Team",
    nextSuggestedDate = "",
    bookingLink = "/book",
    channel = "Firebase + App Notification",
    type = "Salon Message",
    text
  } = req.body;

  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: "Message text is required." });
  }

  const db = readDB();
  const msg = {
    id: shortId("MSG"),
    customerId,
    customerName,
    mobile: normalizeMobile(mobile),
    staffId,
    sentBy,
    nextSuggestedDate,
    bookingLink,
    channel,
    type,
    text: String(text).trim(),
    read: false,
    status: "Delivered",
    sentAt: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
  };
  db.messages.unshift(msg);

  if (staffId) {
    pushStaffNotification(db, {
      staffId,
      title: `Message Sent to ${customerName}`,
      text: msg.text,
      type: "message"
    });
  }

  writeDB(db);
  res.status(201).json(msg);
});

app.patch("/api/messages/read-all/:customerId", (req, res) => {
  const db = readDB();
  const cust = db.customers.find((c) => c.id === req.params.customerId);
  for (const m of db.messages) {
    if (m.customerId === req.params.customerId || (cust && m.mobile === cust.mobile)) {
      m.read = true;
    }
  }
  writeDB(db);
  res.json({ success: true });
});

app.get("/api/notifications/:staffId", (req, res) => {
  const db = readDB();
  const list = db.staffNotifications.filter((n) => n.staffId === req.params.staffId || n.staffId === "all");
  res.json(list);
});

app.post("/api/notifications/send", (req, res) => {
  const { staffId = "st-1", title = "Staff Notice", text } = req.body;
  if (!text) return res.status(400).json({ error: "Notification text is required." });
  const db = readDB();
  const notif = pushStaffNotification(db, { staffId, title, text, type: "alert" });
  writeDB(db);
  res.status(201).json(notif);
});

app.patch("/api/notifications/read-all/:staffId", (req, res) => {
  const db = readDB();
  for (const n of db.staffNotifications) {
    if (n.staffId === req.params.staffId || n.staffId === "all") {
      n.read = true;
    }
  }
  writeDB(db);
  res.json({ success: true });
});

// ==================== STAFF PERFORMANCE, TARGETS & COMMISSIONS ====================

app.get("/api/staff/performance", (req, res) => {
  const { branchId = "all", staffId } = req.query;
  const db = readDB();

  let staffList = db.staff;
  if (branchId !== "all") staffList = staffList.filter((s) => s.branchId === branchId);
  if (staffId) staffList = staffList.filter((s) => s.id === staffId);

  const paidBills = db.bills.filter((b) => b.status === "paid");

  const result = staffList.map((st) => {
    let revenue = 0;
    let servicesCount = 0;
    const clientSet = new Set();

    for (const bill of paidBills) {
      for (const item of bill.items) {
        if (item.staffId === st.id) {
          revenue += Number(item.price) * Number(item.qty || 1);
          servicesCount += Number(item.qty || 1);
          clientSet.add(bill.customerId);
        }
      }
    }

    const earnedCommission = Number(((revenue * st.commissionRate) / 100).toFixed(2));
    const pendingSettlement = Math.max(0, Number((earnedCommission - (st.settledAmount || 0)).toFixed(2)));
    const targetProgress = st.monthlyTarget ? Math.min(100, Math.round((revenue / st.monthlyTarget) * 100)) : 0;

    return {
      ...st,
      clientsServed: clientSet.size,
      servicesCount,
      revenueGenerated: Number(revenue.toFixed(2)),
      earnedCommission,
      pendingSettlement,
      targetProgress
    };
  });

  res.json(result);
});

// Admin creates a new staff member with custom Login ID & Password
app.post("/api/staff", (req, res) => {
  const {
    name,
    branchId = "br-1",
    roleTitle = "Stylist",
    loginId,
    password,
    commissionRate = 15,
    monthlyTarget = 40000
  } = req.body;

  const cleanLoginId = String(loginId || "").trim().toLowerCase().replace(/\s+/g, "");
  if (!name || !name.trim()) return res.status(400).json({ error: "Staff name is required." });
  if (!cleanLoginId || cleanLoginId.length < 3) return res.status(400).json({ error: "Login ID (min 3 chars, e.g. staff4) is required." });
  if (!password || String(password).length < 3) return res.status(400).json({ error: "Password (min 3 chars) is required." });

  const db = readDB();
  const exists = db.users.some(
    (u) => (u.loginId && u.loginId.toLowerCase() === cleanLoginId) || (u.email && u.email.toLowerCase() === `${cleanLoginId}@techtex.in`)
  );
  if (exists) {
    return res.status(400).json({ error: `Login ID "${cleanLoginId}" already exists. Please choose another ID.` });
  }

  const newStaffId = `st-${db.staff.length + 1}-${Math.random().toString(36).slice(2, 5)}`;
  const newStaff = {
    id: newStaffId,
    loginId: cleanLoginId,
    name: name.trim(),
    branchId,
    roleTitle: roleTitle.trim() || "Stylist",
    commissionRate: Number(commissionRate || 15),
    monthlyTarget: Number(monthlyTarget || 40000),
    settledAmount: 0,
    available: true
  };

  const newUser = {
    id: shortId("USR"),
    name: name.trim(),
    loginId: cleanLoginId,
    email: `${cleanLoginId}@techtex.in`,
    mobile: normalizeMobile(db.salonInfo.supportPhone),
    password: String(password),
    role: "staff",
    branchId,
    staffId: newStaffId
  };

  db.staff.push(newStaff);
  db.users.push(newUser);
  writeDB(db);

  res.status(201).json({
    staff: newStaff,
    credentials: { loginId: cleanLoginId, email: newUser.email }
  });
});

app.patch("/api/staff/:id", (req, res) => {
  const db = readDB();
  const idx = db.staff.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Staff not found" });

  const { commissionRate, monthlyTarget, settleAmount, available, password } = req.body;
  if (commissionRate !== undefined) db.staff[idx].commissionRate = Number(commissionRate);
  if (monthlyTarget !== undefined) db.staff[idx].monthlyTarget = Number(monthlyTarget);
  if (typeof available === "boolean") db.staff[idx].available = available;

  if (password && String(password).length >= 3) {
    const userIdx = db.users.findIndex((u) => u.staffId === db.staff[idx].id);
    if (userIdx !== -1) {
      db.users[userIdx].password = String(password);
    }
  }

  if (settleAmount !== undefined) {
    db.staff[idx].settledAmount = Number(((db.staff[idx].settledAmount || 0) + Number(settleAmount)).toFixed(2));
    pushStaffNotification(db, {
      staffId: db.staff[idx].id,
      title: "Commission Settled",
      text: `₹${settleAmount} has been settled to your account.`,
      type: "commission"
    });
  }
  writeDB(db);
  res.json(db.staff[idx]);
});

app.delete("/api/staff/:id", (req, res) => {
  const db = readDB();
  db.staff = db.staff.filter((s) => s.id !== req.params.id);
  db.users = db.users.filter((u) => u.staffId !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// ==================== INVENTORY, PURCHASES & EXPENSES ====================

app.get("/api/inventory", (req, res) => {
  const { branchId = "all" } = req.query;
  const db = readDB();
  const filterBr = (arr) => (branchId === "all" ? arr : arr.filter((x) => x.branchId === branchId));
  res.json({
    inventory: filterBr(db.inventory),
    purchases: filterBr(db.purchases),
    expenses: filterBr(db.expenses)
  });
});

app.post("/api/inventory/purchase", (req, res) => {
  const { itemId, supplier, qty, totalCost } = req.body;
  const db = readDB();
  const item = db.inventory.find((i) => i.id === itemId);
  if (!item) return res.status(404).json({ error: "Inventory item not found" });

  const addQty = Number(qty || 1);
  item.stock += addQty;

  const purchase = {
    id: shortId("PUR"),
    branchId: item.branchId,
    itemId: item.id,
    itemName: item.name,
    supplier: supplier || "Direct Supplier",
    qty: addQty,
    totalCost: Number(totalCost || addQty * item.costPrice),
    date: todayISO()
  };

  db.purchases.unshift(purchase);
  writeDB(db);
  res.status(201).json({ item, purchase });
});

app.post("/api/inventory/usage", (req, res) => {
  const { itemId, qty = 1 } = req.body;
  const db = readDB();
  const item = db.inventory.find((i) => i.id === itemId);
  if (!item) return res.status(404).json({ error: "Item not found" });
  item.stock = Math.max(0, item.stock - Number(qty));
  writeDB(db);
  res.json(item);
});

app.delete("/api/inventory/:id", (req, res) => {
  const db = readDB();
  db.inventory = db.inventory.filter((i) => i.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

app.post("/api/expenses", (req, res) => {
  const { branchId = "br-1", category, description, amount } = req.body;
  if (!category || !amount) return res.status(400).json({ error: "Category and amount required" });
  const db = readDB();
  const exp = {
    id: shortId("EXP"),
    branchId,
    category,
    description: description || "",
    amount: Number(amount),
    date: todayISO()
  };
  db.expenses.unshift(exp);
  writeDB(db);
  res.status(201).json(exp);
});

app.delete("/api/expenses/:id", (req, res) => {
  const db = readDB();
  db.expenses = db.expenses.filter((e) => e.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// ==================== PUBLIC DEMO / PLAN INQUIRY ====================

app.get("/api/demo-requests", (req, res) => {
  const db = readDB();
  res.json(db.demoRequests || []);
});

app.post("/api/demo-requests", (req, res) => {
  const { name, salonName, salonIcon = "Scissors", phone, email, branchCount, notes = "" } = req.body;
  if (!name || !salonName || !phone) {
    return res.status(400).json({ error: "Name, salon name, and phone number are required." });
  }
  const db = readDB();
  const reqObj = {
    id: shortId("DEMO"),
    name: name.trim(),
    salonName: salonName.trim(),
    salonIcon,
    phone: phone.trim(),
    email: (email || "").trim(),
    branchCount: Number(branchCount || 1),
    notes,
    createdAt: new Date().toISOString()
  };
  db.demoRequests.unshift(reqObj);
  writeDB(db);
  res.status(201).json(reqObj);
});

app.delete("/api/demo-requests/:id", (req, res) => {
  const db = readDB();
  db.demoRequests = (db.demoRequests || []).filter((d) => d.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

initDB();
app.listen(PORT, () => {
  console.log(`TECH-TEX Unisex Salon OS Backend running on http://localhost:${PORT}`);
});
