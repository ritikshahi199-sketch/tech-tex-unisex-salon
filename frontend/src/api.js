import { saveMessageToFirebase, saveStaffNotificationToFirebase } from "./firebase";

const API = "https://tech-tex-unisex-salon-backend.onrender.com/api";

export function getAuth() {
  try {
    return JSON.parse(localStorage.getItem("techtex_auth") || "null");
  } catch {
    return null;
  }
}

export function setAuth(data) {
  localStorage.setItem("techtex_auth", JSON.stringify(data));
}

export function clearAuth() {
  localStorage.removeItem("techtex_auth");
}

async function req(url, options = {}) {
  const auth = getAuth();
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  const res = await fetch(`${API}${url}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// Auth
export const loginApi = (email, password) =>
  req("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
export const customerSignupApi = (payload) =>
  req("/auth/customer/signup", { method: "POST", body: JSON.stringify(payload) });
export const customerSigninApi = (mobile, password) =>
  req("/auth/customer/signin", { method: "POST", body: JSON.stringify({ mobile, password }) });
export const customerResetPasswordApi = (mobile, email, newPassword) =>
  req("/auth/customer/reset-password", { method: "POST", body: JSON.stringify({ mobile, email, newPassword }) });
export const getCustomerDashboard = (customerId) => req(`/customer/dashboard/${customerId}`);
export const logoutApi = () => req("/auth/logout", { method: "POST" }).finally(clearAuth);

// Core
export const getMeta = () => req("/meta");
export const getDashboard = (branchId = "all") => req(`/dashboard?branchId=${branchId}`);

// Appointments
export const getSlots = (date, branchId, staffId = "any") =>
  req(`/appointments/slots?date=${date}&branchId=${branchId}&staffId=${staffId}`);
export const getAppointments = (branchId = "all", staffId = "") =>
  req(`/appointments?branchId=${branchId}${staffId ? `&staffId=${staffId}` : ""}`);
export async function createAppointment(payload) {
  const appt = await req("/appointments", { method: "POST", body: JSON.stringify(payload) });
  if (appt?.staffId) {
    saveStaffNotificationToFirebase({
      staffId: appt.staffId,
      title: `New Booking (${appt.token}) — ${appt.serviceName}`,
      text: `${appt.customerName} (+91 ${appt.mobile}) booked you for ${appt.serviceName} on ${appt.date} at ${appt.time}.`,
      type: "booking"
    }).catch(() => {});
  }
  return appt;
}

export async function updateAppointment(id, payload) {
  const appt = await req(`/appointments/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
  if (payload.staffId && appt?.staffId) {
    saveStaffNotificationToFirebase({
      staffId: appt.staffId,
      title: `Visit Assigned (${appt.token})`,
      text: `You have been assigned to ${appt.customerName} for ${appt.serviceName}.`,
      type: "assigned"
    }).catch(() => {});
  }
  return appt;
}
export const deleteAppointment = (id) =>
  req(`/appointments/${id}`, { method: "DELETE" });
export const getLiveQueue = (code) => req(`/queue/${code}`);

// POS Bills
export const getBills = (branchId = "all") => req(`/bills?branchId=${branchId}`);
export const createDraftBill = (payload) =>
  req("/bills/draft", { method: "POST", body: JSON.stringify(payload) });
export const updateBill = (id, payload) =>
  req(`/bills/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const checkoutBill = (id, payments, paymentVerified = false, verifiedBy = "") =>
  req(`/bills/${id}/checkout`, { method: "POST", body: JSON.stringify({ payments, paymentVerified, verifiedBy }) });
export const verifyBillPayment = (id, verifiedBy = "") =>
  req(`/bills/${id}/verify-payment`, { method: "PATCH", body: JSON.stringify({ verifiedBy }) });
export const refundBill = (id, reason) =>
  req(`/bills/${id}/refund`, { method: "POST", body: JSON.stringify({ reason }) });
export const deleteBill = (id) =>
  req(`/bills/${id}`, { method: "DELETE" });

// Customers
export const getCustomers = (branchId = "all", q = "") =>
  req(`/customers?branchId=${branchId}&q=${encodeURIComponent(q)}`);
export const createCustomer = (payload) =>
  req("/customers", { method: "POST", body: JSON.stringify(payload) });
export const updateCustomer = (id, payload) =>
  req(`/customers/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteCustomer = (id) =>
  req(`/customers/${id}`, { method: "DELETE" });
export const createMembershipPlan = (payload) =>
  req("/memberships", { method: "POST", body: JSON.stringify(payload) });
export const createServicePackage = (payload) =>
  req("/packages", { method: "POST", body: JSON.stringify(payload) });

// Follow-ups, Messages & Firebase Notifications
export const getFollowups = (branchId = "all") => req(`/followups?branchId=${branchId}`);
export const updateServiceRevisit = (id, revisitDays) =>
  req(`/services/${id}/revisit`, { method: "PATCH", body: JSON.stringify({ revisitDays }) });

export async function sendMessageApi(payload) {
  saveMessageToFirebase(payload).catch(() => {});
  if (payload.staffId) {
    saveStaffNotificationToFirebase({
      staffId: payload.staffId,
      title: `Message Sent to ${payload.customerName}`,
      text: payload.text,
      type: "message"
    }).catch(() => {});
  }
  return req("/messages/send", { method: "POST", body: JSON.stringify(payload) });
}

export const markCustomerMessagesRead = (customerId) =>
  req(`/messages/read-all/${customerId}`, { method: "PATCH" });
export const getStaffNotifications = (staffId) => req(`/notifications/${staffId}`);
export async function sendStaffNotificationApi(payload) {
  saveStaffNotificationToFirebase(payload).catch(() => {});
  return req("/notifications/send", { method: "POST", body: JSON.stringify(payload) });
}

// Staff
export const getStaffPerformance = (branchId = "all", staffId = "") =>
  req(`/staff/performance?branchId=${branchId}${staffId ? `&staffId=${staffId}` : ""}`);
export const createStaffApi = (payload) =>
  req("/staff", { method: "POST", body: JSON.stringify(payload) });
export const updateStaffApi = (id, payload) =>
  req(`/staff/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const markStaffNotificationsRead = (staffId) =>
  req(`/notifications/read-all/${staffId}`, { method: "PATCH" });
export const deleteStaffApi = (id) =>
  req(`/staff/${id}`, { method: "DELETE" });

// Inventory & Expenses
export const getInventoryData = (branchId = "all") => req(`/inventory?branchId=${branchId}`);
export const recordPurchase = (payload) =>
  req("/inventory/purchase", { method: "POST", body: JSON.stringify(payload) });
export const recordUsage = (payload) =>
  req("/inventory/usage", { method: "POST", body: JSON.stringify(payload) });
export const deleteInventoryApi = (id) =>
  req(`/inventory/${id}`, { method: "DELETE" });
export const createExpense = (payload) =>
  req("/expenses", { method: "POST", body: JSON.stringify(payload) });
export const deleteExpenseApi = (id) =>
  req(`/expenses/${id}`, { method: "DELETE" });

// Demo Requests
export const getDemoRequests = () => req("/demo-requests");
export const submitDemoRequest = (payload) =>
  req("/demo-requests", { method: "POST", body: JSON.stringify(payload) });
export const deleteDemoRequest = (id) =>
  req(`/demo-requests/${id}`, { method: "DELETE" });
