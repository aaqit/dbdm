# Donation Box Demand Manager — Firebase Multi-User Web App

Poora app **static HTML / CSS / JS** hai. Login aur data **Firebase** (Authentication + Realtime Database) par live save hote hain. Koi Node server, npm, database file ya Docker nahi chahiye.

## Project Files

```
index.html
css/styles.css
js/firebase-config.js     (aapka Firebase config)
js/firebase-auth.js       (login/logout + profile check)
js/storage.js             (Firebase Database + saare features ka engine)
js/master-data.js         (default masters + 4 sample demands)
js/analytics.js           (KPIs & reports)
js/charts.js              (charts)
js/excel.js               (Excel/CSV export & import)
js/views.js               (saari screens)
js/app.js                 (UI controller / modals)
README.md
```

## Features

- **Multi-user live login** (Email + Password — Firebase Auth). **Koi public signup nahi.**
- **Users & Roles (Admin only):** naya user banane par Firebase Auth me account banta hai (email + password + role/region). User active/disable bhi kiya ja sakta hai.
- **Roles:** Admin (full), Accountant (deliveries/billing/export), Region User (sirf apna region).
- **Live realtime sync:** ek user data badle to doosre ke browser me turant update ho jata hai.
- **Demand Register, Split Deliveries, Billing, Dispatch View, Monthly Report, Boxes, Items, Vendors, Master Data, Users, Backup & Logs.**
- **Dispatch Bill Attachment:** har delivery row me bill ki photo/PDF attach karein (max 2 MB). Bill Firebase Storage par save hota hai; URL/path Realtime Database me store hota hai.
- **Approval Workflow:** Region demand create karta hai; Accountant verify karta hai; Admin final approve/reject karta hai.
- **In-App Notifications:** Pending approvals, approval/rejection updates aur overdue reminders dashboard par dikhte hain.
- **Firebase Storage Bills:** Bill image/PDF 2 MB tak Firebase Storage par save hoti hai; Realtime Database me URL/path save hota hai.
- **Lock after Dispatch:**
  - Poori quantity deliver hone par demand **auto-lock** ho jati hai.
  - Partial dispatch ke baad **🔒 Lock** button se manually lock kar sakte hain (Admin/Accountant).
  - Locked demand **edit / delete / dispatch nahi** ho sakti — row par **🔒 LOCKED** badge dikhta hai.
  - Sirf **Admin 🔓 Unlock** kar sakta hai.
- **Badges:** bill attached hone par 📎 *Bill attached* badge register me dikhta hai.
- **Export/Import:** Excel/CSV/JSON export, CSV import, "Reset to 4 sample records" aur "Clear all demands" (sab Admin only).

## Firebase Setup (One Time)

Project: `donation-box-de85a`

### 1. Email/Password Login Enable Karein
Firebase Console → **Authentication** → Get started → **Sign-in method** → **Email/Password** → Enable → Save.

### 2. Pehla Admin Account Banayein
**Authentication → Users → Add user** → admin ka email + password daalein → banane ke baad us user ka **UID** copy karein.

### 3. Realtime Database + Rules
**Realtime Database** → Create Database (agar pehle se nahi hai; koi bhi nearby region) → **Rules** tab → project ki `firebase-rules.json` file ke rules paste karke **Publish** karein.

Updated rules Admin, Accountant aur Region access ko separate karte hain. Region sirf apne assigned region ki pending demand create/edit kar sakta hai.

### 3A. Firebase Storage Rules
Firebase Console → **Storage** → **Rules** tab → `firebase-storage.rules` ka content publish karein. Ye bill upload ko image/PDF aur maximum 2 MB tak limit karta hai.

### 4. Admin ki Profile Entry Banayein
**Realtime Database → Data** tab → `users/{UID}` node banayein. Aasan tareeqa: Data tab ke **⋮ (3-dot) menu → Import JSON** se ye file import karein (pehle `PASTE_ADMIN_UID_HERE` ki jagah apna UID aur email daalein):

```json
{
  "users": {
    "PASTE_ADMIN_UID_HERE": {
      "id": "PASTE_ADMIN_UID_HERE",
      "uid": "PASTE_ADMIN_UID_HERE",
      "email": "admin@example.com",
      "username": "admin",
      "fullName": "Dept Admin",
      "role": "admin",
      "active": true
    }
  }
}
```

> `role` sirf `admin`, `accountant` ya `region` ho sakta hai. `region` role ke liye `region` field zaroori hai (e.g. `"Delhi Region"` — jo master data me maujood ho).

### 5. App Chalayein
- **Recommended:** Firebase Hosting par upload karein (free). Firebase CLI se: `firebase init hosting` (public folder = is project ka folder) → `firebase deploy`. Ya Console → Hosting → **Upload** se drag & drop.
- Ya seedha **`index.html` double-click** karke bhi khol sakte hain (internet zaroori hai; hosting zyada reliable hai).
- Admin email/password se login karein. Ab left menu me **Users & Roles** khulega — wahin se naye users banayein (email + password min 6 chars + role/region). Har user usi email/password se login karega.

> Agar Firebase Hosting use karein to **Authentication → Settings → Authorized domains** me hosting wala domain add karein.

## Kaam Kaise Karta Hai (Data Structure)

- `users/{uid}` → `{ id, uid, email, username, fullName, role, region, active, createdAt, lastLoginAt }`
- `demands/{id}` → poora demand record (id `DB-YYYY-0001`), `deliveries: [{ id, deliveryDate, billDate, qty, billNo, transportLr, remarks, billUrl, attachName, billStoragePath }]`, `approvalStatus`, `approvalHistory`, `locked: true/false`, `lockedAt`, `lockedBy`
- `masters` → `{ vendors, itemTypes, regions, addressBook }`
- `settings` → `{ orgName, fyLabel, overdueDaysThreshold, monthlyMode }`
- `logs` → audit trail (latest 200 shown on Backup screen)
- `notifications` → approval, rejection aur status notifications (`targetRole`, `targetRegion`, `readBy`)

## Zaroori Notes

- Login ID sirf Admin deta hai; login screen par koi signup nahi hai.
- Existing user ka password bhool jaye to Admin us user ko edit karke **Send Password Reset Email** bhej sakta hai; user khud **Change Password** se password badal sakta hai.
- User ko **Disable** (trash icon) karne par uska login block ho jata hai. Firebase Auth account console se hi delete hota hai (client app se delete possible nahi).
- Region user sirf apne region ki demands dekhta/banata/edita hai.
- Bill attachment max 2 MB (image ya PDF) aur Firebase Storage par save hoti hai.
- Realtime Database rules role-based access enforce karte hain; `firebase-rules.json` publish karna zaroori hai.
- Agar login par "Firebase Console me Email/Password sign-in enable karein" jaisa error aaye to Step 1 dobara check karein.
