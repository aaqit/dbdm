/* =========================================================================
   Storage Engine — Firebase Realtime Database + Firebase Auth
   Poora app static HTML/CSS/JS hai. Data live Firebase par save hota hai.
   localStorage sirf theme ke liye use hota hai.
   ========================================================================= */

window.DBM = window.DBM || {};

(function (DBM) {
  const db = firebase.database();
  const auth = firebase.auth();

  const DEFAULT_SETTINGS = {
    orgName: "Donation Box Dept. (Dawateislami India)",
    fyLabel: "2026-2027",
    overdueDaysThreshold: 15,
    monthlyMode: "smart"
  };

  /* ---------------- Basic Helpers ---------------- */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function toArray(val) {
    if (!val) return [];
    return Array.isArray(val) ? val.slice() : Object.values(val);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    const val = Number(n) || 0;
    return val.toLocaleString("en-IN");
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    const p = String(iso).slice(0, 10).split("-");
    if (p.length !== 3) return iso;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${p[2]} ${months[Number(p[1]) - 1] || p[1]} ${p[0]}`;
  }

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function daysBetween(dateA, dateB) {
    if (!dateA || !dateB) return null;
    const a = new Date(dateA + "T00:00:00");
    const b = new Date(dateB + "T00:00:00");
    if (isNaN(a) || isNaN(b)) return null;
    return Math.max(0, Math.round((b - a) / 86400000));
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a);
    a.click(); setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 150);
  }

  /* ---------------- Normalization Helpers (CSV import cleanup) ---------------- */
  function normKey(s) {
    return String(s || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function matchVendor(raw) {
    const v = String(raw || "").trim();
    if (!v) return "";
    const k = normKey(v);
    const vendors = Store.state.masters.vendors || [];
    let found = vendors.find((x) => normKey(x.name) === k);
    if (found) return found.name;
    found = vendors.find((x) => {
      const xk = normKey(x.name);
      return xk.startsWith(k) || k.startsWith(xk) || (k.length >= 6 && xk.includes(k));
    });
    return found ? found.name : v;
  }

  function matchRegion(raw) {
    const r = String(raw || "").trim();
    if (!r) return "";
    const k = normKey(r);
    const regions = Object.keys(Store.state.masters.regions || {});
    let found = regions.find((x) => normKey(x) === k);
    if (found) return found;
    found = regions.find((x) => normKey(x).replace(" region", "") === k.replace(" region", ""));
    return found || r;
  }

  function matchState(raw, regionHint) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const k = normKey(s);
    const regions = Store.state.masters.regions || {};
    const pool = regionHint && regions[regionHint]
      ? Object.keys(regions[regionHint])
      : Object.values(regions).flatMap((stObj) => Object.keys(stObj));
    let found = pool.find((x) => normKey(x) === k);
    if (found) return found;
    found = pool.find((x) => normKey(x).includes(k) || k.includes(normKey(x)));
    return found || s;
  }

  function matchDivision(raw, regionHint, stateHint) {
    const d = String(raw || "").trim();
    if (!d) return "";
    const k = normKey(d);
    const regions = Store.state.masters.regions || {};
    let pool = [];
    if (regionHint && regions[regionHint] && stateHint && regions[regionHint][stateHint]) {
      pool = regions[regionHint][stateHint];
    } else if (regionHint && regions[regionHint]) {
      pool = Object.values(regions[regionHint]).flat();
    } else {
      pool = Object.values(regions).flatMap((stObj) => Object.values(stObj).flat());
    }
    let found = pool.find((x) => normKey(x) === k);
    if (found) return found;
    found = pool.find((x) => normKey(x).replace(" division", "") === k.replace(" division", ""));
    if (found) return found;
    found = pool.find((x) => normKey(x).startsWith(k) || (k.length >= 4 && normKey(x).includes(k)));
    return found || d;
  }

  function matchItemType(raw) {
    const t = String(raw || "").trim();
    if (!t) return "";
    const k = normKey(t);
    const types = Object.keys(Store.state.masters.itemTypes || {});
    return types.find((x) => normKey(x) === k) || t;
  }

  function matchItemName(raw, typeHint) {
    const n = String(raw || "").trim();
    if (!n) return "";
    const k = normKey(n).replace("bule", "blue");
    const itemTypes = Store.state.masters.itemTypes || {};
    const pool = typeHint && itemTypes[typeHint]
      ? itemTypes[typeHint]
      : Object.values(itemTypes).flat();
    let found = pool.find((x) => normKey(x) === k);
    if (found) return found;
    found = pool.find((x) => normKey(x).includes(k) || k.includes(normKey(x)));
    return found || n;
  }

  function findRegionStateForDivision(divName) {
    const regions = Store.state.masters.regions || {};
    for (const [reg, stMap] of Object.entries(regions)) {
      for (const [st, divs] of Object.entries(stMap)) {
        if (divs.includes(divName)) return { region: reg, state: st };
      }
    }
    return { region: "", state: "" };
  }

  function extractPhone(text) {
    const m = String(text || "").match(/(\+?\d[\d\s-]{8,13}\d)/);
    return m ? m[1].replace(/[^\d+]/g, "") : "";
  }

  function extractPAN(text) {
    const m = String(text || "").toUpperCase().match(/\b[A-Z]{5}\d{4}[A-Z]\b/);
    return m ? m[0] : "";
  }

  function deliveredQtyOf(d) {
    return (Array.isArray(d.deliveries) ? d.deliveries : [])
      .reduce((a, x) => a + Math.max(0, Number(x.qty) || 0), 0);
  }

  /* ---------------- Secondary Firebase App (Admin user creation) ----------------
     Admin jab naya user banata hai to primary login logout na ho, isliye
     secondary app use hota hai. */
  function getSecondaryAuth() {
    let app;
    try {
      app = firebase.app("dbm-admin-secondary");
    } catch (e) {
      app = firebase.initializeApp(window.firebaseConfig, "dbm-admin-secondary");
    }
    return app.auth();
  }

  /* ---------------- API (same interface that app.js expects) ---------------- */
  const API = {
    isServerMode: true,
    token: null,
    user: null,

    async login(email, password, remember) {
      const mail = String(email || "").trim();
      if (!mail || !password) throw new Error("Email aur password dono daalein.");
      try {
        const persistence = remember
          ? firebase.auth.Auth.Persistence.LOCAL
          : firebase.auth.Auth.Persistence.SESSION;
        await auth.setPersistence(persistence);
      } catch (e) { /* ignore persistence issues */ }
      const cred = await auth.signInWithEmailAndPassword(mail, password);
      return cred.user;
    },

    async logout() {
      await auth.signOut();
      this.user = null;
      this.token = null;
    },

    getToken() { return this.token || ""; },
    setToken(tok) { this.token = tok || ""; },

    async refreshState() {
      await Store.load();
      return { user: this.user, state: Store.state };
    },

    role() {
      return this.user ? this.user.role : "";
    },

    can(perm, demand) {
      const r = this.role();
      if (r === "admin") return true;
      if (r === "accountant") {
        if (["delivery", "editBilling", "addressBook", "export", "logs", "print", "whatsapp", "viewMasters", "approval"].includes(perm)) return true;
        return false;
      }
      if (r === "region") {
        if (["createDemand", "print", "whatsapp", "export"].includes(perm)) return true;
        if (perm === "editDemand" && demand && demand.region === this.user.region && demand.status !== "COMPLETED") return true;
        return false;
      }
      return false;
    },

    async request(method, path, body) {
      body = body || {};

      /* ---------- State ---------- */
      if (path === "/api/state" && method === "GET") {
        await Store.load();
        return { user: this.user, state: Store.state };
      }

      /* ---------- Auth: change own password ---------- */
      if (path === "/api/auth/change-password" && method === "POST") {
        const user = auth.currentUser;
        if (!user) throw new Error("Aap logged in nahi hain.");
        const newPw = String(body.newPassword || "");
        if (newPw.length < 6) throw new Error("Naya password kam se kam 6 characters ka ho.");
        const cred = firebase.auth.EmailAuthProvider.credential(user.email, String(body.currentPassword || ""));
        try {
          await user.reauthenticateWithCredential(cred);
        } catch (e) {
          throw new Error("Purana password galat hai.");
        }
        await user.updatePassword(newPw);
        await Store.log("PASSWORD", "Changed own password");
        return { ok: true };
      }

      /* ---------- Demands ---------- */
      if (path === "/api/demands" && method === "GET") {
        return { demands: Store.state.demands || [] };
      }

      if (path === "/api/demands" && method === "POST") {
        if (!this.can("createDemand")) throw new Error("Aapko nayi demand create karne ki permission nahi hai.");
        const demandDate = String(body.demandDate || "").trim();
        const region = String(body.region || "").trim();
        // Multi-item support (backward compat with single item fields)
        const rawItems = Array.isArray(body.items) ? body.items : [];
        const items = rawItems.map((it) => ({
          itemType: String(it.itemType || "").trim(),
          itemName: String(it.itemName || "").trim(),
          demandQty: Math.max(0, Number(it.demandQty) || 0)
        })).filter((it) => it.itemType && it.itemName && it.demandQty > 0);
        if (!items.length && body.itemType && body.itemName && Number(body.demandQty) > 0) {
          items.push({ itemType: String(body.itemType).trim(), itemName: String(body.itemName).trim(), demandQty: Math.max(0, Number(body.demandQty) || 0) });
        }
        const qty = items.reduce((a, it) => a + it.demandQty, 0);
        const primary = items[0] || { itemType: String(body.itemType || "").trim(), itemName: String(body.itemName || "").trim() };
        if (!demandDate || !body.vendor || !items.length || !region || !body.state || !body.division || qty <= 0) {
          throw new Error("Please fill all required demand fields (including at least 1 item).");
        }
        if (this.role() === "region" && region !== this.user.region) {
          throw new Error("Region users can only create demands inside their assigned region.");
        }
        const id = Store.nextDemandId(demandDate);
        const now = new Date().toISOString();
        const record = {
          id,
          demandDate,
          vendor: String(body.vendor).trim(),
          region,
          state: String(body.state).trim(),
          division: String(body.division).trim(),
          billingAddress: String(body.billingAddress || "").trim(),
          shippingAddress: String(body.shippingAddress || "").trim(),
          itemType: primary.itemType,
          itemName: items.length > 1 ? (primary.itemName + " +" + (items.length - 1) + " more") : primary.itemName,
          demandQty: qty,
          items,
          priority: String(body.priority || "Normal"),
          remarks: String(body.remarks || "").trim(),
          deliveries: [],
          locked: false,
          approvalStatus: this.role() === "region" ? "PENDING" : "APPROVED",
          approvalHistory: [],
          createdBy: this.user ? (this.user.username || this.user.email) : "",
          createdAt: now,
          updatedAt: now
        };
        await db.ref("demands/" + id).set(record);
        Store.state.demands.push(record);
        let notificationWarning = "";
        const notificationId = "NOT-" + Date.now();
        const notification = {
          id: notificationId,
          type: "approval_pending",
          demandId: id,
          targetRole: "accountant",
          targetRegion: region,
          message: `New demand ${id} needs verification (${region}).`,
          createdAt: now,
          readBy: {}
        };
        try {
          await db.ref("notifications/" + notificationId).set(notification);
          Store.state.notifications = [notification].concat(Store.state.notifications || []);
        } catch (e) {
          notificationWarning = "Demand created successfully. Approval notification could not be saved; publish latest Firebase rules.";
        }

        if (body.saveToAddressBook && (record.billingAddress || record.shippingAddress)) {
          const m = Store.state.masters;
          m.addressBook = m.addressBook || [];
          const dup = m.addressBook.some((a) => a.billingAddress === record.billingAddress && a.division === record.division);
          if (!dup) {
            m.addressBook.push({
              id: "ADDR-" + Date.now(),
              label: record.state + " - " + record.division,
              region: record.region,
              state: record.state,
              division: record.division,
              pan: extractPAN(record.billingAddress + " " + record.shippingAddress),
              contactName: "",
              contactPhone: extractPhone(record.shippingAddress + " " + record.billingAddress),
              billingAddress: record.billingAddress,
              shippingAddress: record.shippingAddress
            });
            await db.ref("masters/addressBook").set(m.addressBook);
          }
        }
        await Store.log("NEW_DEMAND", "Created " + id + " (" + record.division + " - " + items.map((i)=>i.itemName+" x "+i.demandQty).join(", ") + ")");
        return { demand: record, warning: notificationWarning };
      }

      const demMatch = path.match(/^\/api\/demands\/([^/]+)$/);
      if (demMatch && method === "PUT") {
        const id = decodeURIComponent(demMatch[1]);
        const existing = Store.findDemand(id);
        if (!existing) throw new Error("Demand not found.");
        if (existing.locked) throw new Error("Yeh demand LOCKED hai — ab edit nahi ho sakti.");
        const role = this.role();

        if (role === "admin") {
          let items = Array.isArray(existing.items) ? existing.items : [];
          if (Array.isArray(body.items)) {
            items = body.items.map((it)=>({ itemType:String(it.itemType||"").trim(), itemName:String(it.itemName||"").trim(), demandQty:Math.max(0,Number(it.demandQty)||0) })).filter((it)=>it.itemType&&it.itemName&&it.demandQty>0);
          } else if (body.itemType != null || body.itemName != null || body.demandQty != null) {
            items = [{ itemType:String(body.itemType ?? existing.itemType ?? "").trim(), itemName:String(body.itemName ?? existing.itemName ?? "").trim(), demandQty:Math.max(0,Number(body.demandQty ?? existing.demandQty)||0) }];
          }
          const totalQty = items.length ? items.reduce((a,it)=>a+it.demandQty,0) : (body.demandQty != null ? Number(body.demandQty) : existing.demandQty);
          const primary = items[0] || { itemType: body.itemType != null ? String(body.itemType).trim() : existing.itemType, itemName: body.itemName != null ? String(body.itemName).trim() : existing.itemName };
          const updated = Object.assign({}, existing, {
            demandDate: body.demandDate || existing.demandDate,
            vendor: body.vendor != null ? String(body.vendor).trim() : existing.vendor,
            region: body.region != null ? String(body.region).trim() : existing.region,
            state: body.state != null ? String(body.state).trim() : existing.state,
            division: body.division != null ? String(body.division).trim() : existing.division,
            itemType: primary.itemType,
            itemName: items.length > 1 ? (primary.itemName + " +" + (items.length-1) + " more") : primary.itemName,
            demandQty: totalQty,
            items: items.length ? items : (existing.items || []),
            priority: body.priority || existing.priority,
            billingAddress: body.billingAddress != null ? String(body.billingAddress).trim() : existing.billingAddress,
            shippingAddress: body.shippingAddress != null ? String(body.shippingAddress).trim() : existing.shippingAddress,
            remarks: body.remarks != null ? String(body.remarks).trim() : existing.remarks,
            updatedAt: new Date().toISOString()
          });
          await db.ref("demands/" + id).set(updated);
          Store.replaceDemand(updated);
          await Store.log("EDIT_DEMAND", `Updated ${id} (${updated.division} — ${updated.itemName} × ${updated.demandQty})`);
          return { demand: updated };
        }

        if (role === "accountant") {
          const updated = Object.assign({}, existing, {
            billingAddress: body.billingAddress != null ? String(body.billingAddress).trim() : existing.billingAddress,
            shippingAddress: body.shippingAddress != null ? String(body.shippingAddress).trim() : existing.shippingAddress,
            remarks: body.remarks != null ? String(body.remarks).trim() : existing.remarks,
            updatedAt: new Date().toISOString()
          });
          await db.ref("demands/" + id).set(updated);
          Store.replaceDemand(updated);
          await Store.log("EDIT_BILLING", `Updated billing/remarks on ${id}`);
          return { demand: updated };
        }

        if (role === "region") {
          if (existing.region !== this.user.region) throw new Error("You can only edit demands from your assigned region.");
          if (existing.approvalStatus && existing.approvalStatus !== "PENDING") {
            throw new Error("Approved/verified demands cannot be edited by Region users.");
          }
          if (deliveredQtyOf(existing) >= existing.demandQty && existing.demandQty > 0) {
            throw new Error("Completed demands cannot be edited by Region users.");
          }
          let items = Array.isArray(existing.items) ? existing.items : [];
          if (Array.isArray(body.items)) {
            items = body.items.map((it)=>({ itemType:String(it.itemType||"").trim(), itemName:String(it.itemName||"").trim(), demandQty:Math.max(0,Number(it.demandQty)||0) })).filter((it)=>it.itemType&&it.itemName&&it.demandQty>0);
          } else if (body.itemType != null || body.itemName != null || body.demandQty != null) {
            items = [{ itemType:String(body.itemType ?? existing.itemType ?? "").trim(), itemName:String(body.itemName ?? existing.itemName ?? "").trim(), demandQty:Math.max(0,Number(body.demandQty ?? existing.demandQty)||0) }];
          }
          const totalQty = items.length ? Math.max(deliveredQtyOf(existing), items.reduce((a,it)=>a+it.demandQty,0)) : (body.demandQty != null ? Math.max(deliveredQtyOf(existing), Number(body.demandQty)) : existing.demandQty);
          const primary = items[0] || { itemType: body.itemType != null ? String(body.itemType).trim() : existing.itemType, itemName: body.itemName != null ? String(body.itemName).trim() : existing.itemName };
          const updated = Object.assign({}, existing, {
            demandDate: body.demandDate || existing.demandDate,
            vendor: body.vendor != null ? String(body.vendor).trim() : existing.vendor,
            state: body.state != null ? String(body.state).trim() : existing.state,
            division: body.division != null ? String(body.division).trim() : existing.division,
            itemType: primary.itemType,
            itemName: items.length > 1 ? (primary.itemName + " +" + (items.length-1) + " more") : primary.itemName,
            demandQty: totalQty,
            items: items.length ? items : (existing.items || []),
            priority: body.priority || existing.priority,
            billingAddress: body.billingAddress != null ? String(body.billingAddress).trim() : existing.billingAddress,
            shippingAddress: body.shippingAddress != null ? String(body.shippingAddress).trim() : existing.shippingAddress,
            remarks: body.remarks != null ? String(body.remarks).trim() : existing.remarks,
            updatedAt: new Date().toISOString()
          });
          await db.ref("demands/" + id).set(updated);
          Store.replaceDemand(updated);
          await Store.log("EDIT_DEMAND", `Region updated ${id}`);
          return { demand: updated };
        }

        throw new Error("Aapko edit karne ki permission nahi hai.");
      }

      const approvalMatch = path.match(/^\/api\/demands\/([^/]+)\/approval$/);
      if (approvalMatch && method === "PUT") {
        const id = decodeURIComponent(approvalMatch[1]);
        const existing = Store.findDemand(id);
        if (!existing) throw new Error("Demand not found.");
        if (!(this.role() === "admin" || this.role() === "accountant")) {
          throw new Error("Sirf Admin/Accountant approval action kar sakte hain.");
        }
        const requested = String(body.status || "").toUpperCase();
        let nextStatus = "";
        if (this.role() === "accountant") {
          if (!["VERIFIED", "REJECTED"].includes(requested)) {
            throw new Error("Accountant sirf Verify ya Reject kar sakta hai.");
          }
          nextStatus = requested;
        } else {
          if (!["APPROVED", "REJECTED"].includes(requested)) {
            throw new Error("Admin sirf Approve ya Reject kar sakta hai.");
          }
          nextStatus = requested;
        }
        const reason = String(body.reason || "").trim();
        if (nextStatus === "REJECTED" && !reason) {
          throw new Error("Rejection reason zaroori hai.");
        }
        const now = new Date().toISOString();
        const history = Array.isArray(existing.approvalHistory) ? existing.approvalHistory.slice() : [];
        history.push({
          status: nextStatus,
          reason,
          by: this.user ? (this.user.fullName || this.user.email || this.user.username) : "",
          role: this.role(),
          at: now
        });
        const updated = Object.assign({}, existing, {
          approvalStatus: nextStatus,
          approvalHistory: history,
          updatedAt: now
        });
        await db.ref("demands/" + id).set(updated);
        Store.replaceDemand(updated);
        const notificationId = "NOT-" + Date.now();
        const notification = {
          id: notificationId,
          type: nextStatus === "REJECTED" ? "demand_rejected" : "demand_status",
          demandId: id,
          targetRole: "region",
          targetRegion: existing.region,
          message: `${id} ${nextStatus.toLowerCase()}${reason ? ": " + reason : ""}`,
          createdAt: now,
          readBy: {}
        };
        await db.ref("notifications/" + notificationId).set(notification);
        Store.state.notifications = [notification].concat(Store.state.notifications || []);
        await Store.log("DEMAND_APPROVAL", `${nextStatus} ${id} by ${this.role()}`);
        return { demand: updated };
      }

      const notificationReadMatch = path.match(/^\/api\/notifications\/([^/]+)\/read$/);
      if (notificationReadMatch && method === "PUT") {
        const id = decodeURIComponent(notificationReadMatch[1]);
        if (!this.user || !this.user.uid) throw new Error("User session not found.");
        await db.ref("notifications/" + id + "/readBy/" + this.user.uid).set(true);
        const notification = (Store.state.notifications || []).find((n) => n.id === id);
        if (notification) {
          notification.readBy = Object.assign({}, notification.readBy || {}, { [this.user.uid]: true });
        }
        return { ok: true };
      }

      if (demMatch && method === "DELETE") {
        const id = decodeURIComponent(demMatch[1]);
        if (!this.can("deleteDemand")) throw new Error("Sirf Admin demand delete kar sakta hai.");
        const existing = Store.findDemand(id);
        if (!existing) throw new Error("Demand not found.");
        if (existing.locked) throw new Error("Yeh demand LOCKED hai — pehle Admin unlock kare.");
        await db.ref("demands/" + id).remove();
        Store.state.demands = Store.state.demands.filter((d) => d.id !== id);
        await Store.log("DELETE_DEMAND", `Deleted ${id} (${existing.division})`);
        return { ok: true };
      }

      const vrMatch = path.match(/^\/api\/viewer-remarks\/([^/]+)$/);
      if (vrMatch && method === "PUT") {
        const id = decodeURIComponent(vrMatch[1]);
        if (!(this.role() === "admin" || this.role() === "accountant")) throw new Error("Sirf Admin/Accountant reply kar sakte hain.");
        const now = new Date().toISOString();
        const payload = Object.assign({}, body, { demandId: id });
        if (!payload.text && !payload.adminReply) throw new Error("Remark ya reply likhein.");
        payload.at = payload.at || now;
        payload.by = payload.by || "Viewer";
        await db.ref("demandViewerRemarks/" + id).set(payload);
        if (Store.state) Store.state.viewerRemarks = Object.assign({}, Store.state.viewerRemarks, { [id]: payload });
        await Store.log("VIEWER_REPLY", "Admin reply on " + id);
        return { remark: payload };
      }

      const closeMatch = path.match(/^\/api\/demands\/([^/]+)\/close$/);
      if (closeMatch && method === "PUT") {
        const id = decodeURIComponent(closeMatch[1]);
        if (!(this.role() === "admin" || this.role() === "accountant")) throw new Error("Sirf Admin/Accountant demand close kar sakte hain.");
        const existing = Store.findDemand(id);
        if (!existing) throw new Error("Demand not found.");
        const closing = body.closed !== false;
        const remark = String(body.remark ?? body.closeRemark ?? existing.closeRemark ?? "").trim();
        const closeItems = Array.isArray(body.closeItems)
          ? body.closeItems.map((x) => ({
              itemType: String(x.itemType || "").trim(),
              itemName: String(x.itemName || "").trim(),
              closeQty: Math.max(0, Number(x.closeQty || 0))
            })).filter((x) => x.itemType && x.itemName && x.closeQty > 0)
          : (existing.closeItems || []);
        if (closing && !remark) throw new Error("Close karne ke liye remark zaroori hai.");
        if (closing && !closeItems.length) throw new Error("Close karne ke liye kam se kam 1 item aur qty zaroori hai.");
        if (closing) {
          const demandItems = Array.isArray(existing.items) && existing.items.length
            ? existing.items
            : [{ itemType: existing.itemType, itemName: existing.itemName, demandQty: existing.demandQty }];
          const deliveredByItem = {};
          (Array.isArray(existing.deliveries) ? existing.deliveries : []).forEach((del) => {
            const name = String(del.itemName || "").trim();
            if (name) deliveredByItem[name] = (deliveredByItem[name] || 0) + (Number(del.qty) || 0);
          });
          if (demandItems.length === 1) {
            deliveredByItem[demandItems[0].itemName] = (deliveredByItem[demandItems[0].itemName] || 0)
              + (Array.isArray(existing.deliveries) ? existing.deliveries : [])
                .filter((x) => !String(x.itemName || "").trim())
                .reduce((a, x) => a + (Number(x.qty) || 0), 0);
          }
          const closeByItem = {};
          closeItems.forEach((x) => {
            closeByItem[x.itemName] = (closeByItem[x.itemName] || 0) + x.closeQty;
          });
          const demandItemNames = demandItems.map((x) => x.itemName);
          const extraItem = closeItems.find((x) => !demandItemNames.includes(x.itemName));
          if (extraItem) throw new Error(`${extraItem.itemName} demand item nahi hai.`);
          const missingItem = demandItems.find((item) => {
            const remaining = Math.max(0, (Number(item.demandQty) || 0) - (deliveredByItem[item.itemName] || 0));
            return remaining > 0 && !closeByItem[item.itemName];
          });
          if (missingItem) throw new Error(`${missingItem.itemName} ki close qty zaroori hai.`);
          const invalid = demandItems.find((item) => {
            const remaining = Math.max(0, (Number(item.demandQty) || 0) - (deliveredByItem[item.itemName] || 0));
            return (closeByItem[item.itemName] || 0) > remaining;
          });
          if (invalid) throw new Error(`${invalid.itemName} close qty remaining qty se zyada hai.`);
          const closeTotal = closeItems.reduce((a, x) => a + x.closeQty, 0);
          const deliveredTotal = (Array.isArray(existing.deliveries) ? existing.deliveries : [])
            .reduce((a, x) => a + (Number(x.qty) || 0), 0);
          const remainingTotal = Math.max(0, (Number(existing.demandQty) || 0) - deliveredTotal);
          if (closeTotal !== remainingTotal) {
            throw new Error(`Close qty total (${closeTotal}) remaining qty (${remainingTotal}) ke barabar hona chahiye.`);
          }
        }
        const now = new Date().toISOString();
        const updated = Object.assign({}, existing, {
          closedManually: closing,
          closeRemark: remark,
          closeItems: closing ? closeItems : (existing.closeItems || []),
          closeQtyTotal: closing ? closeItems.reduce((a,x)=>a+x.closeQty,0) : 0,
          closedAt: closing ? now : "",
          closedBy: closing ? (this.user ? (this.user.username || this.user.email) : "") : "",
          updatedAt: now
        });
        await db.ref("demands/" + id).set(updated);
        Store.replaceDemand(updated);
        await Store.log(closing ? "CLOSE_DEMAND" : "REOPEN_DEMAND", (closing ? "Closed " : "Reopened ") + id + (remark ? " - " + remark : ""));
        return { demand: updated };
      }

      const delMatch = path.match(/^\/api\/demands\/([^/]+)\/deliveries$/);
      if (delMatch && method === "PUT") {
        const id = decodeURIComponent(delMatch[1]);
        if (!this.can("delivery")) throw new Error("Only Admin & Accountant can record deliveries/billing.");
        const existing = Store.findDemand(id);
        if (!existing) throw new Error("Demand not found.");
        if (existing.locked) throw new Error("Yeh demand LOCKED hai — dispatch/edit band hai.");

        const deliveries = Array.isArray(body.deliveries)
          ? body.deliveries.filter((x) => (Number(x.qty) || 0) > 0).map((x) => ({
              id: x.id || "DEL-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
              deliveryDate: String(x.deliveryDate || "").trim(),
              billDate: String(x.billDate || "").trim(),
              qty: Number(x.qty) || 0,
              itemName: String(x.itemName || "").trim(),
              billNo: String(x.billNo || "").trim(),
              transportLr: String(x.transportLr || "").trim(),
              remarks: String(x.remarks || "").trim(),
              billUrl: String(x.billUrl || ""),
              attachName: String(x.attachName || ""),
              billStoragePath: String(x.billStoragePath || "")
            }))
          : [];

        const totalDel = deliveries.reduce((a, x) => a + x.qty, 0);
        const autoLock = existing.demandQty > 0 && totalDel >= existing.demandQty;

        const updated = Object.assign({}, existing, {
          deliveries,
          updatedAt: new Date().toISOString()
        });
        if (autoLock) {
          updated.locked = true;
          updated.lockedAt = new Date().toISOString();
          updated.lockedBy = this.user ? (this.user.username || this.user.email) : "";
        }
        await db.ref("demands/" + id).set(updated);
        Store.replaceDemand(updated);
        await Store.log("UPDATE_DELIVERY", `Updated deliveries for ${id}: ${totalDel}/${existing.demandQty} (${deliveries.length} split(s))${autoLock ? " — LOCKED" : ""}`);
        return { demand: updated, locked: !!updated.locked };
      }

      const lockMatch = path.match(/^\/api\/demands\/([^/]+)\/lock$/);
      if (lockMatch && method === "PUT") {
        const id = decodeURIComponent(lockMatch[1]);
        const existing = Store.findDemand(id);
        if (!existing) throw new Error("Demand not found.");
        const wantLock = body.locked !== false;
        if (wantLock) {
          if (!this.can("delivery")) throw new Error("Only Admin & Accountant can lock a demand.");
          if (deliveredQtyOf(existing) <= 0) throw new Error("Pehle dispatch/delivery record karein, phir lock karein.");
        } else {
          if (this.role() !== "admin") throw new Error("Sirf Admin locked demand unlock kar sakta hai.");
        }
        const updated = Object.assign({}, existing, {
          locked: wantLock,
          lockedAt: wantLock ? new Date().toISOString() : null,
          lockedBy: wantLock ? (this.user ? (this.user.username || this.user.email) : "") : null,
          updatedAt: new Date().toISOString()
        });
        await db.ref("demands/" + id).set(updated);
        Store.replaceDemand(updated);
        await Store.log(wantLock ? "LOCK_DEMAND" : "UNLOCK_DEMAND", `${wantLock ? "Locked" : "Unlocked"} ${id}`);
        return { demand: updated, locked: wantLock };
      }

      /* ---------- Masters ---------- */
      if (path === "/api/masters" && method === "PUT") {
        const role = this.role();
        if (role !== "admin" && role !== "accountant") throw new Error("Aapko master data edit karne ki permission nahi hai.");
        const m = Store.state.masters;
        if (role === "admin") {
          if (body.vendors) m.vendors = body.vendors;
          if (body.itemTypes) m.itemTypes = body.itemTypes;
          if (body.regions) m.regions = body.regions;
          if (body.addressBook) m.addressBook = body.addressBook;
        } else if (body.addressBook) {
          m.addressBook = body.addressBook;
        }
        await db.ref("masters").set(m);
        await Store.log("MASTER", String(body.logMessage || (role === "admin" ? "Updated master data" : "Updated address book")));
        return { masters: m };
      }

      /* ---------- Settings ---------- */
      if (path === "/api/settings" && method === "PUT") {
        if (this.role() !== "admin") throw new Error("Sirf Admin settings change kar sakta hai.");
        const s = Object.assign({}, Store.state.settings);
        if (body.orgName != null) s.orgName = String(body.orgName).trim();
        if (body.fyLabel != null) s.fyLabel = String(body.fyLabel).trim();
        if (body.overdueDaysThreshold != null) s.overdueDaysThreshold = Math.max(1, Number(body.overdueDaysThreshold) || 15);
        if (body.monthlyMode != null) s.monthlyMode = body.monthlyMode === "strict" ? "strict" : "smart";
        Store.state.settings = s;
        await db.ref("settings").set(s);
        await Store.log("SETTINGS", "Updated department settings");
        return { settings: s };
      }

      /* ---------- Users (Admin only) ---------- */
      if (path === "/api/users" && method === "GET") {
        if (this.role() !== "admin") throw new Error("Sirf Admin users dekh sakta hai.");
        const snap = await db.ref("users").once("value");
        const val = snap.val() || {};
        const users = Object.entries(val).map(([key, u]) => Object.assign({ id: u.id || key, uid: key }, u));
        Store.state.users = users;
        return { users };
      }

      if (path === "/api/users" && method === "POST") {
        if (this.role() !== "admin") throw new Error("Sirf Admin naye user bana sakta hai.");
        const email = String(body.email || body.username || "").trim().toLowerCase();
        const fullName = String(body.fullName || "").trim();
        const role = ["admin", "accountant", "region"].includes(body.role) ? body.role : "";
        const region = role === "region" ? String(body.region || "").trim() : null;
        const password = String(body.password || "");
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Sahi email address daalein.");
        if (!fullName || !role || password.length < 6) {
          throw new Error("Full name, valid role, aur password (min 6 chars) zaroori hain.");
        }
        if (role === "region" && !(Store.state.masters.regions || {})[region]) {
          throw new Error("Please assign a valid Region.");
        }

        const secAuth = getSecondaryAuth();
        let uid;
        try {
          const cred = await secAuth.createUserWithEmailAndPassword(email, password);
          uid = cred.user.uid;
          await secAuth.signOut();
        } catch (e) {
          try { await secAuth.signOut(); } catch (_) {}
          const messages = {
            "auth/email-already-in-use": "Yeh email pehle se registered hai. Sahi email daalein ya password reset bhejein.",
            "auth/weak-password": "Password kamzor hai (kam se kam 6 characters).",
            "auth/invalid-email": "Email address sahi nahi hai.",
            "auth/operation-not-allowed": "Firebase Console me Email/Password sign-in enable karein."
          };
          const message = messages[e && e.code];
          if (message) {
            const err = new Error(message);
            err.code = e.code;
            throw err;
          }
          throw e;
        }

        const profile = {
          id: uid,
          uid: uid,
          email: email,
          username: email.split("@")[0],
          fullName: fullName,
          role: role,
          region: region,
          active: true,
          createdAt: new Date().toISOString(),
          lastLoginAt: null
        };
        await db.ref("users/" + uid).set(profile);
        Store.state.users = Store.state.users || [];
        Store.state.users.push(profile);
        await Store.log("USER_ADD", `Created user ${email} (${role}${region ? " - " + region : ""})`);
        return { user: profile };
      }

      const resetMatch = path.match(/^\/api\/users\/([^/]+)\/send-reset$/);
      if (resetMatch && method === "POST") {
        if (this.role() !== "admin") throw new Error("Sirf Admin password reset bhej sakta hai.");
        const uid = decodeURIComponent(resetMatch[1]);
        const snap = await db.ref("users/" + uid).once("value");
        const profile = snap.val();
        if (!profile || !profile.email) throw new Error("User ka email nahi mila.");
        await auth.sendPasswordResetEmail(profile.email);
        await Store.log("USER_RESET", `Password reset email sent to ${profile.email}`);
        return { ok: true };
      }

      const usrMatch = path.match(/^\/api\/users\/([^/]+)$/);
      if (usrMatch && method === "PUT") {
        if (this.role() !== "admin") throw new Error("Sirf Admin user edit kar sakta hai.");
        const uid = decodeURIComponent(usrMatch[1]);
        if (this.user && uid === this.user.uid) {
          if (body.active === false) throw new Error("Aap apna khud ka account disable nahi kar sakte.");
          if (body.role && body.role !== "admin") throw new Error("Aap apna khud ka admin role nahi badal sakte.");
        }
        const snap = await db.ref("users/" + uid).once("value");
        const existing = snap.val();
        if (!existing) throw new Error("User not found.");
        const updated = Object.assign({}, existing, {
          fullName: body.fullName != null ? String(body.fullName).trim() : existing.fullName,
          role: ["admin", "accountant", "region"].includes(body.role) ? body.role : existing.role,
          region: null,
          active: body.active !== false
        });
        updated.region = updated.role === "region"
          ? (body.region != null ? String(body.region).trim() : existing.region)
          : null;
        if (updated.role === "region" && !(Store.state.masters.regions || {})[updated.region]) {
          throw new Error("Please assign a valid Region.");
        }
        await db.ref("users/" + uid).set(updated);
        await Store.log("USER_EDIT", `Updated user ${existing.email || existing.username}`);
        return { user: updated };
      }

      if (usrMatch && method === "DELETE") {
        if (this.role() !== "admin") throw new Error("Sirf Admin user disable kar sakta hai.");
        const uid = decodeURIComponent(usrMatch[1]);
        if (this.user && uid === this.user.uid) throw new Error("Aap apna khud ka account disable nahi kar sakte.");
        const snap = await db.ref("users/" + uid).once("value");
        const existing = snap.val();
        if (!existing) throw new Error("User not found.");
        await db.ref("users/" + uid + "/active").set(false);
        await Store.log("USER_DISABLE", `Disabled login access for ${existing.email || existing.username}`);
        return { ok: true };
      }

      /* ---------- Import ---------- */
      if (path === "/api/import" && method === "POST") {
        if (this.role() !== "admin") throw new Error("Sirf Admin import kar sakta hai.");

        if (body.mode === "csv" && Array.isArray(body.records)) {
          const updates = {};
          const added = [];
          for (const p of body.records) {
            const id = Store.nextDemandId(p.demandDate);
            const now = new Date().toISOString();
            const record = {
              id,
              demandDate: p.demandDate,
              vendor: p.vendor,
              region: p.region,
              state: p.state,
              division: p.division,
              billingAddress: p.billingAddress || "",
              shippingAddress: p.shippingAddress || "",
              itemType: p.itemType,
              itemName: p.itemName,
              demandQty: Number(p.demandQty) || 0,
              priority: p.priority || "Normal",
              remarks: p.remarks || "Imported from CSV",
              deliveries: Array.isArray(p.deliveries) ? p.deliveries : [],
              locked: false,
              createdBy: this.user ? (this.user.username || this.user.email) : "",
              createdAt: now,
              updatedAt: now
            };
            updates[id] = record;
            added.push(record);
          }
          if (Object.keys(updates).length) await db.ref("demands").update(updates);
          Store.state.demands = (Store.state.demands || []).concat(added);
          await Store.log("CSV_IMPORT", `Imported ${added.length} demand record(s) from CSV`);
          return { ok: true, count: added.length };
        }

        if (body.mode === "json" && body.state && Array.isArray(body.state.demands) && body.state.masters) {
          const demandsByKey = {};
          for (const d of body.state.demands) {
            const rec = Object.assign({}, d);
            if (!rec.id) rec.id = Store.nextDemandId(rec.demandDate);
            demandsByKey[rec.id] = rec;
          }
          await db.ref("demands").set(demandsByKey);
          await db.ref("masters").set(body.state.masters);
          if (body.state.settings) {
            const s = Object.assign({}, DEFAULT_SETTINGS, Store.state.settings || {}, body.state.settings);
            await db.ref("settings").set(s);
          }
          await Store.log("RESTORE", `Restored backup with ${body.state.demands.length} demands (users preserved)`);
          await Store.load();
          return { ok: true };
        }
        throw new Error("Invalid import payload.");
      }

      /* ---------- Reset / Clear ---------- */
      if (path === "/api/reset" && method === "POST") {
        if (this.role() !== "admin") throw new Error("Sirf Admin reset/clear kar sakta hai.");
        if (body.mode === "sample") {
          const demands = deepClone(DBM.DEFAULT_DEMANDS || []);
          const byKey = {};
          demands.forEach((d) => { byKey[d.id] = d; });
          const masters = deepClone(DBM.DEFAULT_MASTERS);
          await db.ref("demands").set(byKey);
          await db.ref("masters").set(masters);
          await Store.log("RESET", "Reset demands & masters to original 4 sample records");
          await Store.load();
          return { ok: true };
        }
        if (body.mode === "clear") {
          await db.ref("demands").remove();
          await Store.log("CLEAR", "Cleared all demand register records");
          await Store.load();
          return { ok: true };
        }
        return { ok: true };
      }

      throw new Error("API route not found: " + path);
    }
  };

  /* ---------------- Store ---------------- */
  let demandsQuery = null;
  let demandsListener = null;

  const Store = {
    state: null,

    /* Region user sirf apne region ki demands dekhe */
    filterDemands(list) {
      if (API.role() === "region" && API.user && API.user.region) {
        return list.filter((d) => d.region === API.user.region);
      }
      return list;
    },

    findDemand(id) {
      return (this.state && this.state.demands || []).find((d) => d.id === id);
    },

    replaceDemand(record) {
      if (!this.state) return;
      const idx = this.state.demands.findIndex((d) => d.id === record.id);
      if (idx >= 0) this.state.demands[idx] = record;
      else this.state.demands.push(record);
    },

    async load() {
      const isAdmin = API.role() === "admin";
      let dSnap, mSnap, sSnap;
      try {
        [dSnap, mSnap, sSnap] = await Promise.all([
          db.ref("demands").once("value"),
          db.ref("masters").once("value"),
          db.ref("settings").once("value")
        ]);
      } catch (e) {
        throw new Error("Firebase Realtime Database read nahi ho paya. Rules / internet check karein. (" + (e.message || e) + ")");
      }
      let lSnap = null;
      let uSnap = null;
      let vrSnap = null;
      let nSnap = null;
      try {
        lSnap = await db.ref("logs").orderByKey().limitToLast(200).once("value");
      } catch (e) { console.warn("Logs read skipped:", e.message || e); }
      try {
        vrSnap = await db.ref("demandViewerRemarks").once("value");
      } catch (e) { /* optional */ }
      try {
        nSnap = await db.ref("notifications").once("value");
      } catch (e) { /* optional */ }
      if (isAdmin) {
        try {
          uSnap = await db.ref("users").once("value");
        } catch (e) { console.warn("Users read skipped:", e.message || e); }
      }

      const rawDemands = dSnap.val() || {};
      let allDemands = Object.entries(rawDemands).map(([key, d]) => Object.assign({}, d, { id: d.id || key }));

      /* Purane (array-style) save ko keyed form me migrate kar dein */
      const needsMigrate = Object.keys(rawDemands).some((key) => rawDemands[key] && rawDemands[key].id && rawDemands[key].id !== key);
      if (needsMigrate && API.role() === "admin") {
        const byKey = {};
        allDemands.forEach((d) => { byKey[d.id] = d; });
        try {
          await db.ref("demands").set(byKey);
        } catch (e) { console.warn("Demand migration skipped:", e); }
      }

      const logsVal = (lSnap && lSnap.val()) || {};
      const logs = Object.entries(logsVal)
        .map(([key, l]) => Object.assign({ id: key }, l))
        .sort((a, b) => String(b.ts || "").localeCompare(String(a.ts || "")));
      const notificationsVal = (nSnap && nSnap.val()) || {};
      const notifications = Object.entries(notificationsVal)
        .map(([key, n]) => Object.assign({ id: key }, n))
        .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

      const mastersVal = Object.assign({}, deepClone(DBM.DEFAULT_MASTERS), mSnap.val() || {});
      if (!mastersVal.addressBook) mastersVal.addressBook = deepClone(DBM.DEFAULT_MASTERS.addressBook);
      if (mSnap.val() === null || sSnap.val() === null) {
        try {
          if (mSnap.val() === null) await db.ref("masters").set(mastersVal);
          if (sSnap.val() === null) await db.ref("settings").set(DEFAULT_SETTINGS);
        } catch (e) { console.warn("Default masters/settings save skipped:", e); }
      }

      let users = [];
      if (isAdmin && uSnap) {
        const uVal = uSnap.val() || {};
        users = Object.entries(uVal).map(([key, u]) => Object.assign({ id: u.id || key, uid: key }, u));
      }

      this.state = {
        demands: this.filterDemands(allDemands),
        masters: mastersVal,
        users,
        settings: Object.assign({}, DEFAULT_SETTINGS, sSnap.val() || {}),
        logs: API.role() === "region" ? [] : logs,
        notifications,
        viewerRemarks: (vrSnap && vrSnap.val()) || {}
      };
      return this.state;
    },

    /* Live updates: koi bhi user data badle to sab ko turant dikhe */
    watchDemands(onChange) {
      this.unwatchDemands();
      demandsQuery = db.ref("demands");
      demandsListener = demandsQuery.on("value", (snap) => {
        if (!Store.state) return;
        const val = snap.val() || {};
        const all = Object.entries(val).map(([key, d]) => Object.assign({}, d, { id: d.id || key }));
        Store.state.demands = Store.filterDemands(all);
        if (typeof onChange === "function") onChange();
      }, (err) => console.warn("Realtime listener error:", err));
    },

    watchViewerRemarks(onChange) {
      try {
        db.ref("demandViewerRemarks").on("value", (snap) => {
          if (!Store.state) return;
          Store.state.viewerRemarks = snap.val() || {};
          if (typeof onChange === "function") onChange();
        }, (err) => console.warn("Viewer remarks listener skipped:", err && err.message));
      } catch (e) { /* optional */ }
    },

    watchNotifications(onChange) {
      db.ref("notifications").on("value", (snap) => {
        if (!Store.state) return;
        const val = snap.val() || {};
        Store.state.notifications = Object.entries(val)
          .map(([key, n]) => Object.assign({ id: key }, n))
          .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
        if (typeof onChange === "function") onChange();
      }, (err) => console.warn("Notifications listener skipped:", err && err.message));
    },

    unwatchDemands() {
      if (demandsQuery && demandsListener) {
        try { demandsQuery.off("value", demandsListener); } catch (e) { /* ignore */ }
      }
      demandsQuery = null;
      demandsListener = null;
    },

    /* Sirf tab use hota hai jab koi seedha Store.save() call kare */
    async save() {
      if (!this.state) return;
      try {
        await db.ref().update({
          masters: this.state.masters,
          settings: this.state.settings
        });
      } catch (e) {
        console.warn("Store.save skipped:", e.message || e);
      }
    },

    async log(action, message) {
      if (!this.state) return;
      const entry = {
        ts: new Date().toISOString(),
        action: action,
        message: message,
        user: API.user ? (API.user.username || API.user.email) : "system",
        role: API.role() || ""
      };
      if (!Array.isArray(this.state.logs)) this.state.logs = [];
      this.state.logs.unshift(Object.assign({ id: "LOG-" + Date.now() }, entry));
      if (this.state.logs.length > 200) this.state.logs.length = 200;
      try {
        await db.ref("logs").push(entry);
      } catch (e) { /* logging failure should not break main action */ }
    },

    nextDemandId(demandDate) {
      const year = (demandDate && String(demandDate).slice(0, 4)) || String(new Date().getFullYear());
      const prefix = "DB-" + year + "-";
      let max = 0;
      (this.state && this.state.demands || []).forEach((d) => {
        if (d.id && String(d.id).startsWith(prefix)) {
          const n = Number(String(d.id).slice(prefix.length));
          if (!isNaN(n) && n > max) max = n;
        }
      });
      return prefix + String(max + 1).padStart(4, "0");
    },

    exportJSON() {
      const s = this.state || {};
      return JSON.stringify({
        version: 2,
        settings: s.settings || {},
        masters: s.masters || {},
        demands: s.demands || [],
        logs: s.logs || []
      }, null, 2);
    },

    getTheme() { return localStorage.getItem("dbm_theme") || "light"; },
    setTheme(theme) {
      localStorage.setItem("dbm_theme", theme);
      document.documentElement.setAttribute("data-theme", theme);
    }
  };

  DBM.API = API;
  DBM.Store = Store;
  DBM.Utils = {
    deepClone,
    normKey,
    matchVendor,
    matchRegion,
    matchState,
    matchDivision,
    matchItemType,
    matchItemName,
    findRegionStateForDivision,
    extractPhone,
    extractPAN,
    escapeHtml,
    fmtNum,
    fmtDate,
    todayISO,
    daysBetween,
    downloadFile,
    monthLabel(m) { return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m] || ""; },
    monthFullLabel(m) { return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m] || ""; }
  };
})(window.DBM);
