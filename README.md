# TECH-TEX Unisex Salon OS v6 (React JS + Node JS + Firebase)

## What's New in v6
1. **100% Connected Payment Sync Across the Entire OS**:
   - The moment Owner, Manager, Reception, or Staff ticks **Payment Paid ✓** on any Appointment (or verifies a POS bill):
     - Auto-creates/verifies a **Paid GST Invoice** in POS Billing (`/pos`).
     - Immediately updates **Net Revenue**, **Net Profit**, **Avg Bill**, and **UPI/Card/Cash Payment Split** on the Live Dashboard (`/dashboard`).
     - Immediately updates **Branch P&L** and **Staff Leaderboard** on Owner Business Reports (`/reports`).
     - Immediately updates **Staff Revenue, Target %, and Commission Earned** on `/staff` & `/staff-portal`.
     - Immediately updates **Customer Total Visits, Services Done, and Total Spent** on `/customer-dashboard`.
   - Unticking payment rolls back the bill to `pending_verification` so numbers always stay 100% accurate.
2. **Custom Message / Notification Modal for ALL 4 Roles (Admin/Owner, Manager, Reception & Staff)**:
   - Every role can click **Msg / Message Client** on Appointments, Customers, POS Bills, Dashboard, or Staff Portal to type **any custom message**, attach an optional next-visit date + **Book Your Appointment Now** link, and send it straight to the customer's live dashboard!

## How to Run (VS Code / PowerShell)
1. Extract `tech-tex-salon-os-v6.zip`.
2. **Terminal 1 (Backend):**
   ```powershell
   taskkill /F /IM node.exe
   cd backend
   npm install
   npm start
   ```
3. **Terminal 2 (Frontend):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173/login`.
   - **Owner:** `ritikshahi199@gmail.com` | Password: `123`
   - **Manager:** `manager@techtex.in` | Password: `123`
   - **Reception:** `reception@techtex.in` | Password: `123`
   - **Staff:** `staff1`, `staff2`, `staff3` | Password: `123`
