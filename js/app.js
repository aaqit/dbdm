/* =========================================================================
   App Controller — Multi-User RBAC (Admin / Accountant / Region)
   Connects to Node.js backend API when served over HTTP, and falls back
   gracefully to offline localStorage if opened directly via file://.
   ========================================================================= */

(function () {
  const DBM = window.DBM;
  const { Store, API, Analytics, Utils, Views, Excel } = DBM;
  const esc = Utils.escapeHtml;
  const num = Utils.fmtNum;

  const VIEW_META = {
    dashboard: ["Demand Management Dashboard", "Live summary • Demand, Delivery & Rest balance across Regions, States & Divisions"],
    register: ["Demand Register", "Complete demand entries with unlimited split deliveries, aging & challans"],
    dispatch: ["Pending Dispatch Queue", "Current handover list — what is still to be sent"],
    monthly: ["Month-Wise Dashboard", "Jan–Dec demand, dispatch, month-end balance & item/region breakdown"],
    boxes: ["BOX Details (U / M / S / K)", "U = Umoomi | M = Mini | S = Small | K = Khusoosi demand & balance"],
    items: ["All Items Summary", "Category-wise & item-wise breakdown across all 7 categories"],
    vendors: ["Vendor Performance & Ledger", "Turnaround days, open balances & vendor dispatch reminders"],
    masters: ["Master Data Manager", "Manage Vendors, Saved Address Book, Items & Regions / Divisions"],
    users: ["Users & Roles Management", "Create Admin, Accountant & Region accounts with isolated access"],
    backup: ["Import / Export & Backup", "Excel workbook export, smart CSV import, JSON backup & activity log"]
  };

  const ctx = {
    view: "dashboard",
    year: "2026",
    ui: {
      dashDivStatus: "ALL",
      dashDivRegion: "ALL",
      dashDivSearch: "",
      dashStateActiveOnly: false,
      regFilters: { search: "", status: "ALL", region: "ALL", vendor: "ALL", itemType: "ALL" },
      itemsFilters: { q: "", type: "ALL", status: "ALL" },
      dispShowAll: false,
      dispGroupBy: "NONE",
      monthlyTab: "summary",
      monthlyHideZero: true,
      monthlyMonthFilter: "ALL",
      monthlyTypeFilter: "ALL",
      monthlyRegFilter: "ALL",
      masterTab: "vendors",
      usersList: []
    }
  };

  /* ---------------- Toast ---------------- */
  function toast(message, type) {
    const c = document.getElementById("toast-container");
    if (!c) return;
    const el = document.createElement("div");
    el.className = "toast " + (type || "success");
    el.textContent = message;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  /* ---------------- Modal ---------------- */
  function openModal({ title, subtitle, bodyHtml, footerHtml, size }) {
    const overlay = document.getElementById("modal-overlay");
    const dialog = document.getElementById("modal-dialog");
    dialog.className = "modal" + (size ? " modal-" + size : "");
    document.getElementById("modal-title").textContent = title || "";
    document.getElementById("modal-subtitle").textContent = subtitle || "";
    document.getElementById("modal-body").innerHTML = bodyHtml || "";
    document.getElementById("modal-footer").innerHTML = footerHtml || "";
    overlay.hidden = false;
  }

  function closeModal() {
    document.getElementById("modal-overlay").hidden = true;
    document.getElementById("modal-body").innerHTML = "";
    document.getElementById("modal-footer").innerHTML = "";
  }

  /* ---------------- Auth UI Switching ---------------- */
  function showLoginScreen(errorMsg) {
    document.getElementById("app-shell").hidden = true;
    const ls = document.getElementById("login-screen");
    ls.hidden = false;
    const errEl = document.getElementById("login-error");
    if (errorMsg) {
      errEl.textContent = errorMsg;
      errEl.hidden = false;
    } else {
      errEl.hidden = true;
    }
  }

  function applyRoleUI() {
    const role = API.role();
    const user = API.user;

    // Sidebar user card
    const uName = document.getElementById("user-name");
    const uAvatar = document.getElementById("user-avatar");
    const uPill = document.getElementById("user-role-pill");
    const uActions = document.getElementById("user-actions-row");
    const storageText = document.getElementById("storage-text");

    if (API.isServerMode && user) {
      uName.textContent = user.fullName || user.username;
      uAvatar.textContent = (user.fullName || user.username || "U").charAt(0).toUpperCase();
      uPill.className = "role-pill " + user.role;
      uPill.textContent = user.role === "region" ? (user.region || "REGION").toUpperCase() : user.role.toUpperCase();
      uActions.style.display = "grid";
      storageText.textContent = "Firebase Connected";
    } else {
      uName.textContent = "Offline Mode";
      uAvatar.textContent = "L";
      uPill.className = "role-pill admin";
      uPill.textContent = "LOCAL ADMIN";
      uActions.style.display = "none";
      storageText.textContent = "Auto-saved locally";
    }

    // Role-based nav visibility
    document.getElementById("nav-masters").style.display = (role === "admin" || role === "accountant") ? "" : "none";
    document.getElementById("nav-users").style.display = (API.isServerMode && role === "admin") ? "" : "none";
    document.getElementById("new-demand-btn").style.display = API.can("createDemand") ? "" : "none";

    // Default tab on Masters for Accountant
    if (role === "accountant" && ctx.ui.masterTab !== "address") {
      ctx.ui.masterTab = "address";
    }
  }

  async function syncAndRender() {
    if (API.isServerMode) {
      try {
        await API.refreshState();
        if (ctx.view === "users" && API.role() === "admin") {
          const uRes = await API.request("GET", "/api/users");
          ctx.ui.usersList = uRes.users || [];
        }
      } catch (err) {
        if (err.status === 401) {
          API.setToken("");
          showLoginScreen("Session expired. Please sign in again.");
          return;
        }
        toast(err.message || "Sync failed", "error");
      }
    }
    applyRoleUI();
    render();
  }

  async function enterAppAfterLogin() {
    document.getElementById("login-screen").hidden = true;
    document.getElementById("app-shell").hidden = false;
    ctx.view = "dashboard";
    ctx.ui.dashDivRegion = "ALL";
    ctx.ui.regFilters = { search: "", status: "ALL", region: "ALL", vendor: "ALL", itemType: "ALL" };
    ctx.ui.itemsFilters = { q: "", type: "ALL", status: "ALL" };
    await syncAndRender();
    navigate("dashboard");
  }

  function sanitizeFileName(name) {
    return String(name || "bill")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "bill";
  }

  async function uploadBillFile(demandId, deliveryId, file) {
    if (!file) return null;
    if (file.size > 2 * 1024 * 1024) throw new Error("Bill file 2 MB se badi nahi ho sakti.");
    if (!/^image\/|^application\/pdf$/.test(file.type)) throw new Error("Sirf image ya PDF bill allowed hai.");
    const safeName = sanitizeFileName(file.name);
    const path = `bills/${demandId}/${deliveryId}/${Date.now()}-${safeName}`;
    const ref = firebase.storage().ref(path);
    await ref.put(file);
    return { url: await ref.getDownloadURL(), path };
  }

  async function deleteBillFile(path) {
    if (!path) return;
    try {
      await firebase.storage().ref(path).delete();
    } catch (err) {
      if (err && err.code !== "storage/object-not-found") throw err;
    }
  }

  function openApprovalModal(id, status) {
    const isReject = status === "REJECTED";
    const title = isReject ? "Reject Demand" : (status === "VERIFIED" ? "Verify Demand" : "Approve Demand");
    openModal({
      title,
      subtitle: `${id} • ${isReject ? "Reason required" : "Confirm this action"}`,
      bodyHtml: `
        <div class="form-field full">
          <label>${isReject ? "Rejection Reason" : "Optional Note"}</label>
          <textarea class="form-textarea" id="approval-note" rows="4" ${isReject ? "required" : ""}></textarea>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn ${isReject ? "btn-danger" : "btn-primary"}" id="m-save">${title}</button>`
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const reason = document.getElementById("approval-note").value.trim();
      if (isReject && !reason) return toast("Rejection reason zaroori hai.", "warn");
      try {
        await API.request("PUT", "/api/demands/" + encodeURIComponent(id) + "/approval", { status, reason });
        closeModal();
        toast(`${id} ${status.toLowerCase()}`);
        await syncAndRender();
      } catch (err) {
        toast(err.message, "error");
      }
    };
  }

  /* ---------------- Badges & Navigation ---------------- */
  function updateBadges() {
    const all = Analytics.getEnrichedDemands(ctx.year);
    const pendingCount = all.filter((d) => (d.status !== "COMPLETED" && d.status !== "CLOSED")).length;
    const bReg = document.getElementById("badge-register");
    const bPen = document.getElementById("badge-pending");
    if (bReg) bReg.textContent = all.length;
    if (bPen) {
      bPen.textContent = pendingCount;
      bPen.className = "nav-badge " + (pendingCount > 0 ? "warn" : "zero");
    }
  }

  async function navigate(viewName) {
    if (!Views[viewName]) return;
    if (viewName === "users" && API.role() !== "admin") return;
    if (viewName === "masters" && API.role() === "region") return;

    ctx.view = viewName;
    document.querySelectorAll(".nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewName);
    });
    const meta = VIEW_META[viewName] || ["", ""];
    document.getElementById("page-title").textContent = meta[0];
    document.getElementById("page-subtitle").textContent = meta[1];
    closeSidebarMobile();

    if (viewName === "users" && API.isServerMode && API.role() === "admin") {
      try {
        const res = await API.request("GET", "/api/users");
        ctx.ui.usersList = res.users || [];
      } catch (e) {
        toast(e.message, "error");
      }
    }

    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function render() {
    updateBadges();
    const container = document.getElementById("view-container");
    const result = Views[ctx.view](ctx);
    container.innerHTML = result.html;
    if (typeof result.afterRender === "function") {
      result.afterRender();
    }
    bindViewEvents();
  }

  function closeSidebarMobile() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.remove("open");
  }

  /* ---------------- Admin Reply to Viewer Remark Modal ---------------- */
  function openViewerReplyModal(id) {
    const vr = (Store.state.viewerRemarks || {})[id] || {};
    const d = Store.state.demands.find((x) => x.id === id);
    const prevReply = vr.adminReply
      ? '<div class="alert-bar" style="margin-bottom:12px"><div class="alert-bar-content"><strong>Pichhla Admin Reply:</strong> ' + esc(vr.adminReply) + '</div></div>'
      : '';
    openModal({
      title: "Reply to Viewer Remark - " + id,
      subtitle: (d ? esc(d.division || "") : ""),
      bodyHtml: `
        <div class="alert-bar info" style="margin-bottom:12px">
          <div class="alert-bar-content"><strong>Viewer Remark:</strong> ${esc(vr.text || "-")}
          <div class="muted" style="font-size:12px;margin-top:4px">${esc(vr.by || "Viewer")} · ${vr.at ? new Date(vr.at).toLocaleString('en-IN') : ''}</div></div>
        </div>
        ${prevReply}
        <div class="form-field">
          <label>Admin Reply</label>
          <textarea id="vr-reply" class="form-input" rows="4" placeholder="Viewer ke remark ka jawab likhein...">${esc(vr.adminReply || "")}</textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="m-cancel">Cancel</button>
        <button class="btn" id="m-save">Save Reply</button>
      `
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const reply = document.getElementById("vr-reply").value.trim();
      try {
        const now = new Date().toISOString();
        const payload = Object.assign({}, vr, {
          text: vr.text || '',
          at: vr.at || now,
          by: vr.by || 'Viewer',
          demandId: id,
          adminReply: reply,
          adminReplyAt: reply ? now : '',
          adminReplyBy: reply ? (API.user ? (API.user.fullName || API.user.email || 'Admin') : 'Admin') : ''
        });
        await API.request("PUT", "/api/viewer-remarks/" + encodeURIComponent(id), payload);
        closeModal();
        await syncAndRender();
        toast("Admin reply save ho gaya");
      } catch (e) { toast(e.message || dbmAuthError(e), "error"); }
    };
  }

  /* ---------------- Direct Close Demand Modal (Item + Qty + Remark) ---------------- */
  function openCloseDemandModal(id) {
    const d = Analytics.getEnrichedDemands("ALL").find((x) => x.id === id);
    if (!d) return toast("Demand nahi mila.", "error");
    const m = Store.state.masters;
    const itemTypes = Object.keys(m.itemTypes || {});
    const deliveredByItem = {};
    (d.deliveries || []).forEach((del) => {
      const name = String(del.itemName || "").trim();
      if (name) deliveredByItem[name] = (deliveredByItem[name] || 0) + (Number(del.qty) || 0);
    });
    if (d.items && d.items.length === 1 && d.deliveries && d.deliveries.some((x) => !x.itemName)) {
      deliveredByItem[d.items[0].itemName] = (deliveredByItem[d.items[0].itemName] || 0)
        + d.deliveries.filter((x) => !x.itemName).reduce((a, x) => a + (Number(x.qty) || 0), 0);
    }
    const items = (Array.isArray(d.items) && d.items.length)
      ? d.items.map((it) => ({
          itemType: it.itemType || d.itemType || itemTypes[0] || "BOX",
          itemName: it.itemName || d.itemName || "",
          remainingQty: Math.max(0, Number(it.demandQty || 0) - (deliveredByItem[it.itemName] || 0)),
          closeQty: d.closedManually && Array.isArray(d.closeItems)
            ? (d.closeItems.find((x) => x.itemName === it.itemName)?.closeQty || "")
            : ""
        }))
      : [{
          itemType: d.itemType || itemTypes[0] || "BOX",
          itemName: d.itemName || "",
          remainingQty: Math.max(0, Number(d.demandQty || 0) - Number(d.deliveredQty || 0)),
          closeQty: d.closedManually && Array.isArray(d.closeItems)
            ? (d.closeItems.find((x) => x.itemName === d.itemName)?.closeQty || "")
            : ""
        }];

    openModal({
      title: "Direct Close Demand - " + d.id,
      subtitle: "Item, Close Qty aur Remark bharein. Closed demand open count se hat jayegi.",
      size: "lg",
      bodyHtml: `
        <div class="alert-bar info" style="margin-bottom:12px">
          <div class="alert-bar-content"><strong>Demand:</strong> ${esc(d.id)} ? ${esc(d.division || "-")} ? Demand Qty ${num(d.demandQty)} ? Dispatched ${num(d.deliveredQty)} ? Remaining ${num(d.restQty)}</div>
        </div>
        <div style="font-weight:700;margin-bottom:8px">Items & Close Qty</div>
        <div id="cd-items"></div>
        <div class="form-field" style="margin-top:16px">
          <label>Close Remark <span style="color:var(--danger)">*</span></label>
          <textarea id="cd-remark" class="form-input" rows="3" placeholder="Close karne ka reason / remark likhein...">${esc(d.closeRemark || "")}</textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="m-cancel">Cancel</button>
        <button class="btn btn-danger" id="m-save">Close Demand</button>
      `
    });

    const wrap = document.getElementById("cd-items");
    function addRow(it) {
      const row = document.createElement("div");
      row.className = "cd-item-row";
      row.style.cssText = "display:grid;grid-template-columns:1fr 1.2fr 0.7fr auto;gap:8px;align-items:end;padding:8px;border:1px solid #e5e7eb;border-radius:8px;background:#fafafa;margin-bottom:8px";
      const typeOpts = itemTypes.map((t) => '<option value="' + esc(t) + '"' + ((it && it.itemType) === t ? " selected" : "") + ">" + esc(t) + "</option>").join("");
      const initType = (it && it.itemType) || itemTypes[0] || "BOX";
      const names = (m.itemTypes && m.itemTypes[initType]) || [];
      const nameOpts = names.map((n) => '<option value="' + esc(n) + '"' + ((it && it.itemName) === n ? " selected" : "") + ">" + esc(n) + "</option>").join("");
      row.innerHTML =
        '<label class="field" style="margin:0"><span>Item Type</span><select class="form-select cd-type" disabled>' + typeOpts + "</select></label>" +
        '<label class="field" style="margin:0"><span>Item Name</span><select class="form-select cd-name" disabled>' + nameOpts + "</select></label>" +
        '<label class="field" style="margin:0"><span>Close Qty</span><input type="number" min="1" class="form-input cd-qty" value="' + (it && it.closeQty ? it.closeQty : "") + '" placeholder="Qty" /><span class="form-hint">Remaining: ' + num(it && it.remainingQty || 0) + '</span></label>' +
        '<button type="button" class="btn btn-ghost btn-sm cd-remove" title="Remove">?</button>';
      const typeSel = row.querySelector(".cd-type");
      const nameSel = row.querySelector(".cd-name");
      function syncNames() {
        const ns = (m.itemTypes && m.itemTypes[typeSel.value]) || [];
        const cur = nameSel.value;
        nameSel.innerHTML = ns.map((n) => '<option value="' + esc(n) + '">' + esc(n) + "</option>").join("");
        if (it && it.itemName && ns.includes(it.itemName)) nameSel.value = it.itemName;
        else if (ns.includes(cur)) nameSel.value = cur;
      }
      syncNames();
      if (it && it.itemName) nameSel.value = it.itemName;
      typeSel.addEventListener("change", syncNames);
      row.querySelector(".cd-remove").addEventListener("click", () => {
        if (wrap.querySelectorAll(".cd-item-row").length <= 1) return toast("Kam se kam 1 item zaroori hai.", "warn");
        row.remove();
      });
      wrap.appendChild(row);
    }
    items.forEach(addRow);

    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const closeItems = Array.from(wrap.querySelectorAll(".cd-item-row")).map((row) => ({
        itemType: row.querySelector(".cd-type").value,
        itemName: row.querySelector(".cd-name").value,
        closeQty: Math.max(0, Number(row.querySelector(".cd-qty").value) || 0)
      })).filter((x) => x.itemType && x.itemName && x.closeQty > 0);
      const remark = document.getElementById("cd-remark").value.trim();
      if (!closeItems.length) return toast("Kam se kam 1 item aur qty daalein.", "warn");
      if (!remark) return toast("Close Remark zaroori hai.", "warn");
      const requestedByItem = {};
      closeItems.forEach((x) => {
        requestedByItem[x.itemName] = (requestedByItem[x.itemName] || 0) + x.closeQty;
      });
      const demandItemNames = items.map((x) => x.itemName);
      const extraItem = closeItems.find((x) => !demandItemNames.includes(x.itemName));
      if (extraItem) return toast(`${extraItem.itemName} demand item nahi hai.`, "warn");
      const missingItem = items.find((x) => x.closeQty > 0 && !requestedByItem[x.itemName]);
      if (missingItem) return toast(`${missingItem.itemName} ki close qty daalein.`, "warn");
      const closeTotal = closeItems.reduce((a, x) => a + x.closeQty, 0);
      if (closeTotal + d.deliveredQty > d.demandQty) {
        return toast(`Delivered + close qty (${num(closeTotal + d.deliveredQty)}) demand qty (${num(d.demandQty)}) se zyada hai.`, "warn");
      }
      try {
        await API.request("PUT", "/api/demands/" + encodeURIComponent(id) + "/close", { closed: true, remark, closeItems });
        closeModal();
        await syncAndRender();
        toast("Demand " + id + " closed (items + qty + remark save ho gaye)");
      } catch (e) { toast(e.message || dbmAuthError(e), "error"); }
    };
  }

  /* ---------------- New / Edit Demand Modal ---------------- */
  function openDemandModal(editId) {
    const existing = editId ? Store.state.demands.find((d) => d.id === editId) : null;
    if (existing && existing.locked) {
      return toast("Yeh demand 🔒 LOCKED hai — ab edit nahi ho sakti. Admin pehle unlock kare.", "warn");
    }
    const role = API.role();
    if (existing && role === "region" && existing.approvalStatus && existing.approvalStatus !== "PENDING") {
      return toast("Approved/verified demands cannot be edited by Region users.", "warn");
    }
    const isAccEdit = existing && role === "accountant";
    const isRegionUser = role === "region";
    const lockedRegion = isRegionUser ? API.user.region : null;

    if (!existing && !API.can("createDemand")) {
      return toast("Your role cannot create new demands.", "warn");
    }

    const m = Store.state.masters;
    const regions = Object.keys(m.regions);
    const itemTypes = Object.keys(m.itemTypes);

    const initRegion = existing ? existing.region : (lockedRegion || regions[0] || "");
    const initStates = m.regions[initRegion] ? Object.keys(m.regions[initRegion]) : [];
    const initState = existing ? existing.state : initStates[0] || "";
    const initDivs = (m.regions[initRegion] && m.regions[initRegion][initState]) || [];
    const initDiv = existing ? existing.division : initDivs[0] || "";

    const initType = existing ? existing.itemType : "BOX";
    const initNames = m.itemTypes[initType] || [];
    const initName = existing ? existing.itemName : initNames[0] || "";

    const bodyHtml = `
      <form id="demand-form" class="form-grid">
        ${isAccEdit ? `<div class="alert-bar info" style="grid-column:1/-1">${Views.ICONS.info}<div class="alert-bar-content"><strong>Accountant Mode:</strong> You can update Billing Address, Shipping Address & Remarks. Use the <strong>Dispatch</strong> button to record Bill Date, Invoice No., LR & Deliveries.</div></div>` : ""}

        ${!existing && m.addressBook.length > 0 ? `
          <div class="form-field full">
            <label>Quick Auto-Fill from Saved Address Book (Optional)</label>
            <select class="form-select" id="df-addr-preset">
              <option value="">— Select a saved party/division to auto-fill addresses & region —</option>
              ${m.addressBook.map((a, i) => `<option value="${i}">${esc(a.label)} ${a.pan ? "(" + esc(a.pan) + ")" : ""}</option>`).join("")}
            </select>
          </div>
        ` : ""}

        <div class="form-section-title">Order Details</div>
        <div class="form-field">
          <label>Demand Date <span class="req">*</span></label>
          <input type="date" class="form-input" id="df-date" ${isAccEdit ? "disabled" : "required"} value="${esc(existing ? existing.demandDate : Utils.todayISO())}" />
        </div>
        <div class="form-field">
          <label>Vendor / Supplier <span class="req">*</span></label>
          <select class="form-select" id="df-vendor" ${isAccEdit ? "disabled" : "required"}>
            ${m.vendors.map((v) => `<option value="${esc(v.name)}" ${existing && existing.vendor === v.name ? "selected" : ""}>${esc(v.name)}</option>`).join("")}
            ${existing && !m.vendors.some((v) => v.name === existing.vendor) ? `<option value="${esc(existing.vendor)}" selected>${esc(existing.vendor)}</option>` : ""}
          </select>
        </div>

        <div class="form-section-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px;grid-column:1/-1">
          <span>Items (Multi Item Demand)</span>
          ${!isAccEdit ? `<button type=\"button\" class=\"btn btn-ghost btn-sm\" id=\"df-add-item\">+ Add Item</button>` : ""}
        </div>
        <div id="df-items-wrap" style="grid-column:1/-1;display:flex;flex-direction:column;gap:8px"></div>
        <div class="form-field">
          <label>Total Demand Qty</label>
          <input type="number" min="1" class="form-input" id="df-qty" readonly value="${existing ? existing.demandQty : ''}" />
        </div>
        <div class="form-field">
          <label>Priority</label>
          <select class="form-select" id="df-priority" ${isAccEdit ? "disabled" : ""}>
            <option value="Normal" ${!existing || existing.priority === "Normal" ? "selected" : ""}>Normal</option>
            <option value="High" ${existing && existing.priority === "High" ? "selected" : ""}>High</option>
            <option value="Urgent" ${existing && existing.priority === "Urgent" ? "selected" : ""}>Urgent</option>
          </select>
        </div>

        <div class="form-section-title">Location (Cascading Dropdowns)</div>
        <div class="form-field">
          <label>Region <span class="req">*</span> ${isRegionUser ? `<span class="badge badge-role-region" style="font-size:9px;padding:1px 5px">LOCKED</span>` : ""}</label>
          <select class="form-select" id="df-region" ${isAccEdit || isRegionUser ? "disabled" : "required"}>
            ${regions.map((r) => `<option value="${esc(r)}" ${initRegion === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>State <span class="req">*</span></label>
          <select class="form-select" id="df-state" ${isAccEdit ? "disabled" : "required"}>
            ${initStates.map((s) => `<option value="${esc(s)}" ${initState === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field full">
          <label>Division <span class="req">*</span></label>
          <select class="form-select" id="df-division" ${isAccEdit ? "disabled" : "required"}>
            ${initDivs.map((dv) => `<option value="${esc(dv)}" ${initDiv === dv ? "selected" : ""}>${esc(dv)}</option>`).join("")}
          </select>
        </div>

        <div class="form-section-title">
          <span>Billing & Shipping Addresses</span>
          <label class="toggle-chip" style="padding:3px 8px;font-size:11px;font-weight:500">
            <input type="checkbox" id="df-copy-addr" />
            <span>Same as Billing</span>
          </label>
        </div>
        <div class="form-field full">
          <label>Billing Address (include Trust Name / PAN)</label>
          <textarea class="form-textarea" id="df-billing" placeholder="Trust Name, PAN, Street Address, City, PIN">${esc(existing ? existing.billingAddress : "")}</textarea>
        </div>
        <div class="form-field full">
          <label>Shipping Address (include Contact Person & Phone)</label>
          <textarea class="form-textarea" id="df-shipping" placeholder="Recipient Location, Landmark, PIN, Contact Name & Mobile">${esc(existing ? existing.shippingAddress : "")}</textarea>
        </div>

        <div class="form-field full">
          <label>Remarks / Notes</label>
          <input type="text" class="form-input" id="df-remarks" placeholder="Optional order note or reference" value="${esc(existing ? existing.remarks || "" : "")}" />
        </div>

        <div class="form-section-title">Demand By & Contact Person</div>
        <div class="form-field">
          <label>Demand By</label>
          <input type="text" class="form-input" id="df-demand-by" value="${esc(existing ? existing.demandBy || "" : "")}" placeholder="Person / department who requested" />
        </div>
        <div class="form-field">
          <label>Contact Person</label>
          <input type="text" class="form-input" id="df-contact-person" value="${esc(existing ? existing.contactPerson || "" : "")}" placeholder="Contact person name" />
        </div>

        ${!existing && role === "admin" ? `
          <div class="form-field full">
            <label class="toggle-chip" style="width:fit-content">
              <input type="checkbox" id="df-save-addrbook" />
              <span>Also save this address to Address Book for quick reuse</span>
            </label>
          </div>
        ` : ""}
      </form>
    `;

    openModal({
      title: existing ? (isAccEdit ? `Update Billing — ${existing.id}` : `Edit Demand — ${existing.id}`) : "New Donation Box Demand",
      subtitle: existing ? "Update order details" : (isRegionUser ? `Creating demand for ${lockedRegion}` : "Create a new demand order with cascading dropdowns"),
      bodyHtml,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">${existing ? "Save Changes" : "Create Demand"}</button>`,
      size: "lg"
    });

    const elRegion = document.getElementById("df-region");
    const elState = document.getElementById("df-state");
    const elDiv = document.getElementById("df-division");
    const elBill = document.getElementById("df-billing");
    const elShip = document.getElementById("df-shipping");
    const elCopy = document.getElementById("df-copy-addr");
    const elPreset = document.getElementById("df-addr-preset");
    const itemsWrap = document.getElementById("df-items-wrap");
    const qtyTotalEl = document.getElementById("df-qty");

    function calcItemsTotal() {
      let sum = 0;
      itemsWrap.querySelectorAll(".df-item-row").forEach((row) => { sum += Math.max(0, Number(row.querySelector(".df-item-qty").value) || 0); });
      qtyTotalEl.value = String(sum);
      return sum;
    }
    function addItemRow(item) {
      const row = document.createElement("div");
      row.className = "df-item-row";
      row.style.cssText = "display:grid;grid-template-columns:1.1fr 1.2fr 0.7fr auto;gap:8px;align-items:end;padding:8px;border:1px solid #e5e7eb;border-radius:8px;background:#fafafa";
      const typeOpts = itemTypes.map((t) => '<option value="'+esc(t)+'"'+((item&&item.itemType)===t?' selected':'')+'>'+esc(t)+'</option>').join('');
      const initType = (item && item.itemType) || itemTypes[0] || "BOX";
      const names = (m.itemTypes && m.itemTypes[initType]) || [];
      const nameOpts = names.map((n) => '<option value="'+esc(n)+'"'+((item&&item.itemName)===n?' selected':'')+'>'+esc(n)+'</option>').join('');
      row.innerHTML = `
        <label class="field" style="margin:0"><span>Item Type</span><select class="form-select df-item-type" ${isAccEdit ? "disabled" : ""}>${typeOpts}</select></label>
        <label class="field" style="margin:0"><span>Item Name</span><select class="form-select df-item-name" ${isAccEdit ? "disabled" : ""}>${nameOpts}</select></label>
        <label class="field" style="margin:0"><span>Qty</span><input type="number" min="1" class="form-input df-item-qty" ${isAccEdit ? "disabled" : ""} value="${item && item.demandQty ? item.demandQty : ''}" placeholder="Qty" /></label>
        <div style="display:flex;align-items:end">${!isAccEdit ? '<button type="button" class="btn btn-ghost btn-sm df-item-remove" title="Remove">✕</button>' : ''}</div>`;
      const typeSel = row.querySelector(".df-item-type");
      const nameSel = row.querySelector(".df-item-name");
      if (item && item.itemType) typeSel.value = item.itemType;
      function syncNames() {
        const names = (m.itemTypes && m.itemTypes[typeSel.value]) || [];
        const cur = nameSel.value;
        nameSel.innerHTML = names.map((n) => '<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
        if (item && item.itemName && names.includes(item.itemName)) nameSel.value = item.itemName;
        else if (names.includes(cur)) nameSel.value = cur;
      }
      syncNames();
      if (item && item.itemName) nameSel.value = item.itemName;
      typeSel.addEventListener("change", () => { syncNames(); });
      row.querySelector(".df-item-qty").addEventListener("input", calcItemsTotal);
      const rm = row.querySelector(".df-item-remove");
      if (rm) rm.addEventListener("click", () => { if (itemsWrap.querySelectorAll('.df-item-row').length <= 1) { return toast('Kam se kam 1 item zaroori hai.', 'warn'); } row.remove(); calcItemsTotal(); });
      itemsWrap.appendChild(row);
      calcItemsTotal();
    }
    function collectItems() {
      return Array.from(itemsWrap.querySelectorAll('.df-item-row')).map((row) => ({
        itemType: row.querySelector('.df-item-type').value,
        itemName: row.querySelector('.df-item-name').value,
        demandQty: Math.max(0, Number(row.querySelector('.df-item-qty').value) || 0)
      })).filter((it) => it.itemType && it.itemName && it.demandQty > 0);
    }
    const initItems = (existing && Array.isArray(existing.items) && existing.items.length)
      ? existing.items
      : (existing ? [{ itemType: existing.itemType, itemName: existing.itemName, demandQty: existing.demandQty }] : [{ itemType: 'BOX', itemName: ((m.itemTypes && m.itemTypes['BOX'])||[])[0] || '', demandQty: '' }]);
    initItems.forEach(addItemRow);
    const addItemBtn = document.getElementById('df-add-item');
    if (addItemBtn) addItemBtn.addEventListener('click', () => addItemRow({ itemType: 'BOX', itemName: ((m.itemTypes && m.itemTypes['BOX'])||[])[0] || '', demandQty: '' }));

    function populateStates(region, selectedState, selectedDiv) {
      const states = m.regions[region] ? Object.keys(m.regions[region]) : [];
      elState.innerHTML = states.map((s) => `<option value="${esc(s)}" ${s === selectedState ? "selected" : ""}>${esc(s)}</option>`).join("");
      populateDivs(region, elState.value, selectedDiv);
    }

    function populateDivs(region, state, selectedDiv) {
      const divs = (m.regions[region] && m.regions[region][state]) || [];
      elDiv.innerHTML = divs.map((dv) => `<option value="${esc(dv)}" ${dv === selectedDiv ? "selected" : ""}>${esc(dv)}</option>`).join("");
    }

    elRegion.addEventListener("change", () => populateStates(elRegion.value));
    elState.addEventListener("change", () => populateDivs(elRegion.value, elState.value));
    // (item type change handled per-row)
    elCopy.addEventListener("change", () => { if (elCopy.checked) elShip.value = elBill.value; });
    elBill.addEventListener("input", () => { if (elCopy.checked) elShip.value = elBill.value; });

    if (elPreset) {
      elPreset.addEventListener("change", () => {
        if (elPreset.value === "") return;
        const entry = m.addressBook[Number(elPreset.value)];
        if (!entry) return;
        if (!isRegionUser) elRegion.value = entry.region;
        populateStates(isRegionUser ? lockedRegion : entry.region, entry.state, entry.division);
        elBill.value = entry.billingAddress || "";
        elShip.value = entry.shippingAddress || "";
        toast("Auto-filled address for " + entry.division, "info");
      });
    }

    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const items = collectItems();
      const totalQty = items.reduce((a,it)=>a+it.demandQty,0);
      const payload = {
        demandDate: document.getElementById("df-date").value,
        vendor: document.getElementById("df-vendor").value,
        items,
        itemType: items[0] ? items[0].itemType : "",
        itemName: items.length > 1 ? (items[0].itemName + " +" + (items.length-1) + " more") : (items[0] ? items[0].itemName : ""),
        demandQty: totalQty,
        priority: document.getElementById("df-priority").value,
        region: lockedRegion || elRegion.value,
        state: elState.value,
        division: elDiv.value,
        billingAddress: elBill.value.trim(),
        shippingAddress: elShip.value.trim(),
        remarks: document.getElementById("df-remarks").value.trim(),
        demandBy: document.getElementById("df-demand-by").value.trim(),
        contactPerson: document.getElementById("df-contact-person").value.trim(),
        saveToAddressBook: !!(document.getElementById("df-save-addrbook") && document.getElementById("df-save-addrbook").checked)
      };

      if (!isAccEdit && (!payload.demandDate || !payload.vendor || !items.length || !payload.region || !payload.state || !payload.division || !payload.demandQty || payload.demandQty <= 0)) {
        return toast("Please fill all required fields (including at least 1 item with qty).", "warn");
      }

      try {
        if (API.isServerMode) {
          if (existing) {
            await API.request("PUT", "/api/demands/" + encodeURIComponent(existing.id), payload);
            toast(`Updated ${existing.id}`);
          } else {
            const res = await API.request("POST", "/api/demands", payload);
            if (res.warning) toast(res.warning, "warn");
            else toast(`Created Demand ${res.demand.id}`);
          }
          closeModal();
          await syncAndRender();
        } else {
          if (existing) {
            Object.assign(existing, payload, { updatedAt: new Date().toISOString() });
            Store.log("EDIT_DEMAND", `Updated ${existing.id}`);
            toast(`Updated ${existing.id}`);
          } else {
            const id = Store.nextDemandId(payload.demandDate);
            Store.state.demands.push(Object.assign({ id, deliveries: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, payload));
            Store.log("NEW_DEMAND", `Created ${id}`);
            toast(`Created Demand ${id}`);
          }
          Store.save();
          closeModal();
          render();
        }
      } catch (err) {
        toast(err.message, "error");
      }
    };
  }

  /* ---------------- Split Delivery Manager Modal ---------------- */
  function openDeliveryModal(demandId) {
    const d = Store.state.demands.find((x) => x.id === demandId);
    if (!d) return;
    if (d.locked) {
      return toast("Yeh demand 🔒 LOCKED hai — dispatch/edit band hai.", "warn");
    }
    if (!API.can("delivery", d)) {
      return toast("Only Admin & Accountant can record deliveries/billing.", "warn");
    }

    let draft = Utils.deepClone(d.deliveries || []);
    draft.forEach((row, index) => {
      if (!row.id) row.id = "DEL-" + Date.now() + "-" + index;
    });
    const removedBillPaths = [];
    const unlockedRows = new Set();
    const demandItems = (Array.isArray(d.items) && d.items.length)
      ? d.items
      : [{ itemType: d.itemType, itemName: d.itemName, demandQty: d.demandQty }];
    const firstDelivery = draft[0] || {};
    let billMode = demandItems.length > 1 ? "shared" : "separate";
    if (draft.length > 1 && draft.every((row) => (
      row.billDate === firstDelivery.billDate
      && row.billNo === firstDelivery.billNo
      && row.transportLr === firstDelivery.transportLr
    )) && draft.every((row) => row.billUrl === firstDelivery.billUrl)) {
      billMode = "shared";
    }
    const sharedBill = {
      billDate: firstDelivery.billDate || Utils.todayISO(),
      billNo: firstDelivery.billNo || "",
      transportLr: firstDelivery.transportLr || "",
      billUrl: firstDelivery.billUrl || "",
      billStoragePath: firstDelivery.billStoragePath || "",
      attachName: firstDelivery.attachName || ""
    };

    function itemDeliveredQty(itemName) {
      return draft.reduce((sum, row) => {
        if (row.itemName === itemName || (demandItems.length === 1 && !row.itemName)) {
          return sum + Math.max(0, Number(row.qty) || 0);
        }
        return sum;
      }, 0);
    }

    function itemClosedQty(itemName) {
      return (d.closeItems || []).reduce((sum, close) => {
        if (close.itemName === itemName) return sum + (Number(close.closeQty) || 0);
        return sum;
      }, 0);
    }

    function itemRemainingQty(itemName) {
      const item = demandItems.find((x) => x.itemName === itemName);
      return Math.max(0, (Number(item && item.demandQty) || 0) - itemDeliveredQty(itemName) - itemClosedQty(itemName));
    }

    function paint() {
      if (demandItems.length === 1) {
        draft.forEach((row) => {
          if (!row.itemName) row.itemName = demandItems[0].itemName;
        });
      }
      const delivered = draft.reduce((a, x) => a + Math.max(0, Number(x.qty) || 0), 0);
      const closedQty = Math.max(0, Number(d.closeQtyTotal) || 0);
      const rest = Math.max(0, d.demandQty - delivered - closedQty);
      const over = delivered + closedQty > d.demandQty;

      const items = demandItems;
      const itemsHtml = items.map((it) => {
        const remaining = itemRemainingQty(it.itemName);
        return '<span class="badge badge-info" style="margin:2px 4px 2px 0">'+esc(it.itemName)+' ('+esc(it.itemType)+') • Remaining '+num(remaining)+'</span>';
      }).join('');
      const closeHtml = (d.closeItems || []).length
        ? `<div class="alert-bar info" style="margin-bottom:12px">
            <div class="alert-bar-content"><strong>Closed Items:</strong> ${d.closeItems.map((x) => esc(x.itemName) + " × " + num(x.closeQty)).join(", ")}</div>
          </div>`
        : "";
      const bodyHtml = `
        <div class="delivery-summary-strip">
          <div><span>Demand ID</span><strong style="font-size:15px;font-family:var(--mono)">${esc(d.id)}</strong></div>
          <div><span>Demand Qty</span><strong>${num(d.demandQty)}</strong></div>
          <div><span>Delivered</span><strong style="color:var(--success)">${num(delivered)}</strong></div>
          <div><span>Remaining</span><strong style="color:${over ? "var(--danger)" : rest > 0 ? "var(--warn)" : "var(--success)"}">${over ? "+" + num(delivered - d.demandQty) + " OVER" : num(rest)}</strong></div>
        </div>

        <div style="margin:-4px 0 10px 0;font-size:12.5px;color:var(--text-muted)">
          <div><strong>${esc(d.division)}</strong> (${esc(d.vendor)})</div>
          <div style="margin-top:6px"><span style="font-weight:600;color:var(--text)">Items:</span> ${itemsHtml}</div>
        </div>
        ${closeHtml}

        <div class="delivery-bill-strip" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:12px;padding:12px;border:1px solid var(--border);border-radius:12px;background:var(--surface-alt)">
          <div class="form-field" style="margin:0">
            <label>Bill Mode</label>
            <select class="form-select bill-mode">
              <option value="shared" ${billMode === "shared" ? "selected" : ""}>One bill for multiple items</option>
              <option value="separate" ${billMode === "separate" ? "selected" : ""}>Separate bill / LR per split</option>
            </select>
          </div>
          ${billMode === "shared" ? `
          <div class="form-field" style="margin:0">
            <label>Bill Date</label>
            <input type="date" class="form-input shared-bill" data-field="billDate" value="${esc(sharedBill.billDate)}" />
          </div>
          <div class="form-field" style="margin:0">
            <label>Bill / Invoice No.</label>
            <input type="text" class="form-input shared-bill" data-field="billNo" placeholder="One bill number for all items" value="${esc(sharedBill.billNo)}" />
          </div>
          <div class="form-field" style="margin:0">
            <label>Transport / LR No.</label>
            <input type="text" class="form-input shared-bill" data-field="transportLr" placeholder="One LR for all items" value="${esc(sharedBill.transportLr)}" />
          </div>
          <div class="form-field" style="margin:0">
            <label>Shared Bill Attachment</label>
            ${sharedBill.attachName && sharedBill.billUrl ? `<div style="margin-bottom:6px"><a href="${esc(sharedBill.billUrl)}" target="_blank" rel="noopener">📎 ${esc(sharedBill.attachName)}</a></div>` : ""}
            <input type="file" class="form-input shared-bill-file" accept="image/*,application/pdf" />
            ${sharedBill.attachName ? `<button type="button" class="btn btn-xs btn-soft shared-bill-rm">Remove</button>` : ""}
          </div>
          ` : ""}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <div style="font-size:12px;color:var(--text-muted)">Dispatch entries (multi-item demand supported)</div>
          <div style="display:flex;gap:8px">
            ${rest > 0 ? `<button type="button" class="btn btn-xs btn-success" id="del-mark-full">Quick Full Dispatch (${num(rest)})</button>` : ""}
            <button type="button" class="btn btn-xs btn-soft" id="del-add-split">+ Add Split Delivery</button>
          </div>
        </div>

        <div id="del-list">
          ${draft.length === 0 ? `<div class="empty-state" style="padding:20px"><p>No deliveries recorded yet. Click "+ Add Split Delivery" or "Quick Full Dispatch".</p></div>` :
            draft.map((row, idx) => `
              <div class="delivery-row" data-idx="${idx}">
                <div class="form-field" style="grid-column: span 2">
                  <label>Item</label>
                  <div style="display:flex;gap:6px;align-items:center">
                    <select class="form-select del-item-select" data-idx="${idx}" ${unlockedRows.has(row.id) ? "" : "disabled"}>
                      ${items
                        .filter((it) => it.itemName === row.itemName || itemRemainingQty(it.itemName) > 0)
                        .map((it) => `<option value="${esc(it.itemName)}" ${row.itemName === it.itemName ? "selected" : ""}>${esc(it.itemName)} (${esc(it.itemType)}) • Remaining ${num(itemRemainingQty(it.itemName))}</option>`)
                        .join("")}
                    </select>
                    <button type="button" class="btn btn-xs btn-secondary del-row-unlock" data-idx="${idx}">
                      ${unlockedRows.has(row.id) ? "Lock Row" : "Unlock Row"}
                    </button>
                  </div>
                </div>
                <div class="form-field">
                  <label>Delivery Date ${!row.deliveryDate ? `<span style="color:var(--warn)">(Recommended!)</span>` : ""}</label>
                  <input type="date" class="form-input del-f" data-field="deliveryDate" value="${esc(row.deliveryDate || "")}" />
                </div>
                ${billMode === "separate" ? `
                  <div class="form-field">
                    <label>Bill Date</label>
                    <input type="date" class="form-input del-f" data-field="billDate" value="${esc(row.billDate || "")}" />
                  </div>
                  <div class="form-field">
                    <label>Bill / Invoice No.</label>
                    <input type="text" class="form-input del-f" data-field="billNo" value="${esc(row.billNo || "")}" />
                  </div>
                  <div class="form-field">
                    <label>Transport / LR No.</label>
                    <input type="text" class="form-input del-f" data-field="transportLr" value="${esc(row.transportLr || "")}" />
                  </div>
                ` : ""}
                <div class="form-field">
                  <label>Qty Delivered <span class="req">*</span></label>
                  <input type="number" min="1" class="form-input del-f" data-field="qty" value="${esc(row.qty || "")}" ${unlockedRows.has(row.id) ? "" : "disabled"} />
                </div>
                <button type="button" class="action-icon danger del-rm" data-idx="${idx}" title="Remove this delivery">${Views.ICONS.trash}</button>
                <div class="form-field" style="grid-column: span 2">
                  <label>Remarks</label>
                  <input type="text" class="form-input del-f" data-field="remarks" placeholder="Receiver / notes" value="${esc(row.remarks || "")}" />
                </div>
                ${billMode === "separate" ? `<div class="form-field" style="grid-column: span 4">
                  <label>Bill Attachment ${row.attachName ? `<span class="badge badge-success" style="margin-left:4px">Attached</span>` : ""}</label>
                  ${row.attachName && row.billUrl ? `
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                      <a href="${esc(row.billUrl)}" target="_blank" rel="noopener" style="font-size:12px;font-weight:600;color:var(--primary-text);text-decoration:underline">📎 ${esc(row.attachName)}</a>
                      <button type="button" class="btn btn-xs btn-soft del-bill-rm" data-idx="${idx}">Remove</button>
                    </div>` : ""}
                  <input type="file" class="form-input del-bill" data-idx="${idx}" accept="image/*,application/pdf" />
                  <span class="form-hint">Bill ki photo ya PDF attach karein.</span>
                </div>` : ""}
              </div>
            `).join("")}
        </div>
        ${over ? `<div class="alert-bar danger" style="margin-top:8px">${Views.ICONS.alert}<div class="alert-bar-content">Total delivered qty exceeds demand qty (${num(d.demandQty)}).</div></div>` : ""}
      `;

      openModal({
        title: `Billing & Split Deliveries — ${d.id}`,
        subtitle: "Add 1st, 2nd, 3rd or unlimited partial dispatches with Bill Date, Invoice No. & LR No.",
        bodyHtml,
        footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Deliveries</button>`,
        size: "lg"
      });

      document.querySelectorAll(".bill-mode").forEach((sel) => {
        sel.addEventListener("change", () => {
          billMode = sel.value;
          if (billMode === "shared" && draft[0]) {
            sharedBill.billDate = draft[0].billDate || sharedBill.billDate;
            sharedBill.billNo = draft[0].billNo || "";
            sharedBill.transportLr = draft[0].transportLr || "";
          }
          paint();
        });

        document.querySelectorAll(".del-row-unlock").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.idx);
            const row = draft[idx];
            if (!row) return;
            if (unlockedRows.has(row.id)) unlockedRows.delete(row.id);
            else unlockedRows.add(row.id);
            paint();
          };
        });

        document.querySelectorAll(".del-item-select").forEach((sel) => {
          sel.addEventListener("change", () => {
            const idx = Number(sel.dataset.idx);
            if (!draft[idx]) return;
            draft[idx].itemName = sel.value;
            paint();
          });
        });

      });

      document.querySelectorAll(".del-f").forEach((inp) => {
        inp.addEventListener("input", () => {
          const i = Number(inp.closest(".delivery-row").dataset.idx);
          const f = inp.dataset.field;
          draft[i][f] = f === "qty" ? Number(inp.value) || 0 : inp.value;
        });

        if (inp.dataset.field === "qty" || inp.dataset.field === "deliveryDate") {
          inp.addEventListener("change", paint);
        }
      });

      document.querySelectorAll(".shared-bill").forEach((inp) => {
        inp.addEventListener("input", () => {
          sharedBill[inp.dataset.field] = inp.value;
        });
      });

      document.querySelectorAll(".shared-bill-file").forEach((inp) => {
        inp.addEventListener("change", () => {
          const file = inp.files && inp.files[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) {
            inp.value = "";
            return toast("Bill file 2 MB se badi nahi ho sakti.", "warn");
          }
          if (!/^image\/|^application\/pdf$/.test(file.type)) {
            inp.value = "";
            return toast("Sirf image ya PDF bill allowed hai.", "warn");
          }
          sharedBill._billFile = file;
          sharedBill._removeBillPath = sharedBill.billStoragePath || "";
          sharedBill.attachName = file.name;
          sharedBill.billUrl = "";
          paint();
          toast("Shared bill ready for upload: " + file.name, "info");
        });
      });

      document.querySelectorAll(".shared-bill-rm").forEach((btn) => {
        btn.onclick = () => {
          sharedBill._removeBillPath = sharedBill.billStoragePath || "";
          sharedBill.billUrl = "";
          sharedBill.billStoragePath = "";
          sharedBill.attachName = "";
          sharedBill._billFile = null;
          paint();
        };
      });

      document.querySelectorAll(".del-rm").forEach((btn) => {
        btn.onclick = () => {
          const removed = draft.splice(Number(btn.dataset.idx), 1)[0];
          if (removed && removed.billStoragePath) removedBillPaths.push(removed.billStoragePath);
          paint();
        };
      });

      // Bill attachment (upload to Firebase Storage when deliveries are saved)
      document.querySelectorAll(".del-bill").forEach((inp) => {
        inp.addEventListener("change", () => {
          const i = Number(inp.dataset.idx);
          const file = inp.files && inp.files[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) {
            inp.value = "";
            return toast("Bill file 2 MB se badi nahi ho sakti.", "warn");
          }
          if (!/^image\/|^application\/pdf$/.test(file.type)) {
            inp.value = "";
            return toast("Sirf image ya PDF bill allowed hai.", "warn");
          }
          draft[i]._billFile = file;
          draft[i]._removeBillPath = draft[i].billStoragePath || "";
          draft[i].attachName = file.name;
          draft[i].billUrl = "";
          paint();
          toast("Bill ready for upload: " + file.name, "info");
        });
      });

      document.querySelectorAll(".del-bill-rm").forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.idx);
          draft[i]._removeBillPath = draft[i].billStoragePath || "";
          draft[i].billUrl = "";
          draft[i].attachName = "";
          draft[i].billStoragePath = "";
          draft[i]._billFile = null;
          paint();
        };
      });

      const addBtn = document.getElementById("del-add-split");
      if (addBtn) addBtn.onclick = () => {
        demandItems.forEach((item, index) => {
          const remain = itemRemainingQty(item.itemName);
          if (remain > 0) {
            const id = "DEL-" + Date.now() + "-" + index;
            draft.push({
              id,
              itemName: item.itemName,
              deliveryDate: Utils.todayISO(),
              billDate: Utils.todayISO(),
              qty: remain,
              billNo: "",
              transportLr: "",
              remarks: "",
              billUrl: "",
              attachName: ""
            });
            unlockedRows.add(id);
          }
        });
        paint();
      };

      const fullBtn = document.getElementById("del-mark-full");
      if (fullBtn) fullBtn.onclick = () => {
        demandItems.forEach((item, index) => {
          const remain = itemRemainingQty(item.itemName);
          if (remain > 0) {
            const id = "DEL-" + Date.now() + "-" + index;
            draft.push({
              id,
              itemName: item.itemName,
              deliveryDate: Utils.todayISO(),
              billDate: Utils.todayISO(),
              qty: remain,
              billNo: "",
              transportLr: "",
              remarks: "Full dispatch",
              billUrl: "",
              attachName: ""
            });
            unlockedRows.add(id);
          }
        });
        paint();
      };

      document.getElementById("m-cancel").onclick = closeModal;
      document.getElementById("m-save").onclick = async () => {
        const cleaned = draft.filter((x) => (Number(x.qty) || 0) > 0);
        if (demandItems.length === 1) {
          cleaned.forEach((row) => {
            if (!row.itemName) row.itemName = demandItems[0].itemName;
          });
        }
        for (const row of cleaned) {
          if (!row.itemName || !demandItems.some((x) => x.itemName === row.itemName)) {
            return toast("Har dispatch row me item select karein.", "warn");
          }
          if (billMode === "shared") {
            row.billDate = sharedBill.billDate;
            row.billNo = sharedBill.billNo;
            row.transportLr = sharedBill.transportLr;
          }
        }
        const totalDel = cleaned.reduce((a, x) => a + (Number(x.qty) || 0), 0);
        if (totalDel > d.demandQty) {
          return toast(`Total dispatch qty (${num(totalDel)}) demand qty (${num(d.demandQty)}) se zyada hai.`, "warn");
        }
        try {
          for (const path of removedBillPaths) {
            await deleteBillFile(path);
          }
          if (billMode === "shared" && sharedBill._billFile) {
            const uploaded = await uploadBillFile(d.id, "shared-bill", sharedBill._billFile);
            sharedBill.billUrl = uploaded.url;
            sharedBill.billStoragePath = uploaded.path;
            sharedBill.attachName = sharedBill._billFile.name;
            if (sharedBill._removeBillPath && sharedBill._removeBillPath !== uploaded.path) {
              await deleteBillFile(sharedBill._removeBillPath);
            }
          } else if (billMode === "shared" && sharedBill._removeBillPath) {
            await deleteBillFile(sharedBill._removeBillPath);
          }
          for (const row of cleaned) {
            if (billMode === "shared") {
              row.billUrl = sharedBill.billUrl || "";
              row.billStoragePath = sharedBill.billStoragePath || "";
              row.attachName = sharedBill.attachName || "";
            }
            if (row._billFile) {
              const uploaded = await uploadBillFile(d.id, row.id || "DEL-" + Date.now(), row._billFile);
              row.billUrl = uploaded.url;
              row.billStoragePath = uploaded.path;
              if (row._removeBillPath && row._removeBillPath !== uploaded.path) {
                await deleteBillFile(row._removeBillPath);
              }
            } else if (row._removeBillPath) {
              await deleteBillFile(row._removeBillPath);
            }
            delete row._billFile;
            delete row._removeBillPath;
          }
          if (API.isServerMode) {
            const res = await API.request("PUT", `/api/demands/${encodeURIComponent(d.id)}/deliveries`, { deliveries: cleaned });
            closeModal();
            if (res && res.locked) {
              toast(`Saved deliveries for ${d.id} — 🔒 LOCKED (dispatch complete)`);
            } else {
              toast(`Saved deliveries for ${d.id}`);
            }
            await syncAndRender();
          } else {
            d.deliveries = cleaned;
            d.updatedAt = new Date().toISOString();
            Store.log("UPDATE_DELIVERY", `Updated deliveries for ${d.id}: ${totalDel}/${d.demandQty}`);
            Store.save();
            closeModal();
            toast(`Saved deliveries for ${d.id}`);
            render();
          }
        } catch (err) {
          toast(err.message, "error");
        }
      };
    }

    paint();
  }

  /* ---------------- User Management Modals (Admin Only) ---------------- */
  function openUserModal(uid) {
    const existing = uid ? (ctx.ui.usersList || []).find((u) => u.id === uid) : null;
    const regions = Object.keys(Store.state.masters.regions);
    const initRole = existing ? existing.role : "region";

    openModal({
      title: existing ? `Edit User — ${existing.email || existing.username}` : "Create New User Account",
      subtitle: "Naya account Firebase Auth me banta hai — sirf Admin user bana sakta hai",
      bodyHtml: `
        <div class="form-grid">
          <div class="form-field">
            <label>Email Address <span class="req">*</span></label>
            <input type="email" class="form-input" id="uf-username" ${existing ? "disabled" : ""} value="${esc(existing ? (existing.email || existing.username) : "")}" placeholder="e.g. delhi@example.com" autocomplete="off" />
          </div>
          <div class="form-field">
            <label>Full Name <span class="req">*</span></label>
            <input class="form-input" id="uf-fullname" value="${esc(existing ? existing.fullName : "")}" placeholder="e.g. Delhi Region Coordinator" />
          </div>
          <div class="form-field">
            <label>Role <span class="req">*</span></label>
            <select class="form-select" id="uf-role">
              <option value="admin" ${initRole === "admin" ? "selected" : ""}>Admin (Full Access)</option>
              <option value="accountant" ${initRole === "accountant" ? "selected" : ""}>Accountant (Billing & Deliveries)</option>
              <option value="region" ${initRole === "region" ? "selected" : ""}>Region User (Own Region Only)</option>
            </select>
          </div>
          <div class="form-field" id="uf-region-wrap" style="display:${initRole === "region" ? "flex" : "none"}">
            <label>Assigned Region <span class="req">*</span></label>
            <select class="form-select" id="uf-region">
              ${regions.map((r) => `<option value="${esc(r)}" ${existing && existing.region === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
            </select>
          </div>
          ${existing ? `
            <div class="form-field full">
              <label>Password</label>
              <button type="button" class="btn btn-secondary btn-sm" id="uf-send-reset">Send Password Reset Email</button>
              <span class="form-hint">User ke email par password reset link jayegi.</span>
            </div>
            <div class="form-field full">
              <label class="toggle-chip" style="width:fit-content">
                <input type="checkbox" id="uf-active" ${existing.active !== false ? "checked" : ""} />
                <span>Account Active (uncheck to temporarily block login)</span>
              </label>
            </div>
          ` : `
            <div class="form-field full">
              <label>Password (min 6 chars) <span class="req">*</span></label>
              <input type="password" class="form-input" id="uf-password" placeholder="Enter password" autocomplete="new-password" />
            </div>
          `}
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">${existing ? "Save User" : "Create User"}</button>`,
      size: "sm"
    });

    const roleSel = document.getElementById("uf-role");
    const regWrap = document.getElementById("uf-region-wrap");
    roleSel.onchange = () => { regWrap.style.display = roleSel.value === "region" ? "flex" : "none"; };

    const resetBtn = document.getElementById("uf-send-reset");
    if (resetBtn && existing) {
      resetBtn.onclick = async () => {
        resetBtn.disabled = true;
        try {
          await API.request("POST", "/api/users/" + encodeURIComponent(existing.id) + "/send-reset", {});
          toast("Password reset email sent to " + (existing.email || existing.username));
        } catch (e) {
          toast(dbmAuthError(e), "error");
        } finally {
          resetBtn.disabled = false;
        }
      };
    }

    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const role = roleSel.value;
      const payload = {
        fullName: document.getElementById("uf-fullname").value.trim(),
        role: role,
        region: role === "region" ? document.getElementById("uf-region").value : null
      };
      if (!payload.fullName) return toast("Full name zaroori hai.", "warn");
      try {
        if (existing) {
          payload.active = document.getElementById("uf-active").checked;
          await API.request("PUT", "/api/users/" + encodeURIComponent(existing.id), payload);
          toast(`Updated user ${existing.email || existing.username}`);
        } else {
          payload.email = document.getElementById("uf-username").value.trim().toLowerCase();
          payload.username = payload.email.split("@")[0];
          payload.password = document.getElementById("uf-password").value;
          if (!/^\S+@\S+\.\S+$/.test(payload.email)) return toast("Sahi email address daalein.", "warn");
          if (payload.password.length < 6) return toast("Password kam se kam 6 characters ka ho.", "warn");
          await API.request("POST", "/api/users", payload);
          toast(`Created user ${payload.email}`);
        }
        closeModal();
        const uRes = await API.request("GET", "/api/users");
        ctx.ui.usersList = uRes.users || [];
        render();
      } catch (err) {
        toast(dbmAuthError(err), "error");
      }
    };
  }

  function openChangePasswordModal() {
    openModal({
      title: "Change Password",
      subtitle: `Logged in as @${API.user.username}`,
      bodyHtml: `
        <div class="form-grid">
          <div class="form-field full"><label>Current Password</label><input type="password" class="form-input" id="cp-old" /></div>
          <div class="form-field full"><label>New Password (min 6 chars)</label><input type="password" class="form-input" id="cp-new" /></div>
        </div>
      `,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Update Password</button>`,
      size: "sm"
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      try {
        await API.request("POST", "/api/auth/change-password", {
          currentPassword: document.getElementById("cp-old").value,
          newPassword: document.getElementById("cp-new").value
        });
        closeModal();
        toast("Password updated successfully!");
      } catch (err) {
        toast(dbmAuthError(err), "error");
      }
    };
  }

  /* ---------------- WhatsApp Dispatch Message Modal ---------------- */
  function openWhatsAppModal(title, message, phone) {
    const cleanPhone = String(phone || "").replace(/[^\d]/g, "");
    const waPhone = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    openModal({
      title: title || "WhatsApp Dispatch Summary",
      subtitle: "Copy and send directly to vendor, transporter, or division responsible",
      bodyHtml: `<div class="whatsapp-preview">${esc(message)}</div>`,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Close</button><button class="btn btn-primary" id="wa-copy">Copy Message</button><a class="btn btn-whatsapp" href="${waUrl}" target="_blank" rel="noopener">Open in WhatsApp</a>`,
      size: "sm"
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("wa-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(message); toast("Message copied!"); }
      catch { toast("Copy manually from the preview box.", "warn"); }
    };
  }

  function buildDemandWhatsAppMessage(d) {
    return [
      `*DONATION BOX DEMAND — ${Store.state.settings.orgName}*`,
      `Demand ID: ${d.id}`,
      `Date: ${Utils.fmtDate(d.demandDate)}`,
      `Status: ${d.status}`,
      ``,
      `*Vendor:* ${d.vendor}`,
      d.demandBy ? `*Demand By:* ${d.demandBy}` : "",
      d.contactPerson ? `*Contact Person:* ${d.contactPerson}` : "",
      `*Item:* ${d.itemName} (${d.itemType})`,
      `*Demand Qty:* ${num(d.demandQty)}`,
      `*Delivered Qty:* ${num(d.deliveredQty)}`,
      `*Rest Balance:* ${num(d.restQty)}`,
      ``,
      `*Division:* ${d.division}, ${d.state} (${d.region})`,
      d.shippingAddress ? `*Shipping Address:*\n${d.shippingAddress}` : "",
      d.remarks ? `\n*Note:* ${d.remarks}` : "",
      ``,
      `JazakAllah Khair.`
    ].filter((line) => line !== undefined).join("\n");
  }

  function buildVendorWhatsAppMessage(vendorName) {
    const all = Analytics.getEnrichedDemands(ctx.year).filter((d) => d.vendor === vendorName && (d.status !== "COMPLETED" && d.status !== "CLOSED"));
    const vMeta = Store.state.masters.vendors.find((v) => v.name === vendorName) || {};
    const totalRest = all.reduce((a, d) => a + d.restQty, 0);
    let msg = `*PENDING DISPATCH REMINDER*\n*Vendor:* ${vendorName}\n*Dept:* ${Store.state.settings.orgName}\n*Date:* ${Utils.fmtDate(Utils.todayISO())}\n\n`;
    if (all.length === 0) msg += `Alhamdulillah! Currently no pending Donation Box balance for ${vendorName}.\n\nJazakAllah Khair.`;
    else {
      msg += `Total Pending Lines: *${all.length}*\nTotal Balance Qty: *${num(totalRest)}*\n\n`;
      all.forEach((d, i) => { msg += `${i + 1}. *${d.division}* (${d.state})\n   ${d.itemName} — Rest: *${num(d.restQty)}* / ${num(d.demandQty)}\n`; });
      msg += `\nPlease confirm dispatch schedule & LR details.\nJazakAllah Khair.`;
    }
    return { message: msg, phone: vMeta.phone || "" };
  }

  /* ---------------- Printable Challan / Reports ---------------- */
  function printChallan(demandId) {
    const d = Analytics.getEnrichedDemands("ALL").find((x) => x.id === demandId);
    if (!d) return;
    const area = document.getElementById("print-area");
    const itemRows = (Array.isArray(d.items) && d.items.length)
      ? d.items
      : [{ itemType: d.itemType, itemName: d.itemName, demandQty: d.demandQty }];
    const itemDelivered = (itemName) => d.deliveries.reduce((sum, del) => {
      if (del.itemName === itemName || (!del.itemName && itemRows.length === 1)) {
        return sum + Math.max(0, Number(del.qty) || 0);
      }
      return sum;
    }, 0);
    const itemClosed = (itemName) => (d.closeItems || []).reduce((sum, close) => {
      return close.itemName === itemName ? sum + (Number(close.closeQty) || 0) : sum;
    }, 0);
    const itemSummaryRows = itemRows.map((item) => {
      const delivered = itemDelivered(item.itemName);
      const closed = itemClosed(item.itemName);
      return `<tr><td>${esc(item.itemType || d.itemType || "—")}</td><td><strong>${esc(item.itemName || "—")}</strong></td><td class="num">${num(item.demandQty)}</td><td class="num">${num(delivered)}</td><td class="num">${num(closed)}</td><td class="num"><strong>${num(Math.max(0, Number(item.demandQty || 0) - delivered - closed))}</strong></td></tr>`;
    }).join("");
    const descriptionText = d.description || d.note || d.remarks || "—";
    area.innerHTML = `
      <div class="print-header">
        <div><h1>${esc(Store.state.settings.orgName)}</h1><p>DISPATCH CHALLAN / DEMAND HANDOVER SLIP • FY ${esc(Store.state.settings.fyLabel)}</p></div>
        <div style="text-align:right"><strong style="font-size:14px">${esc(d.id)}</strong><br/><span>Demand Date: ${Utils.fmtDate(d.demandDate)}</span><br/><span>Status: <strong>${esc(d.status)}</strong></span></div>
      </div>
      <div class="print-grid">
        <div class="print-box"><h4>Billing Address</h4>${esc(d.billingAddress || "—")}</div>
        <div class="print-box"><h4>Shipping Address</h4>${esc(d.shippingAddress || "—")}</div>
      </div>
      <div class="print-grid">
        <div class="print-box"><h4>Order Details</h4>Vendor: <strong>${esc(d.vendor)}</strong>\nRegion: ${esc(d.region)}\nState: ${esc(d.state)}\nDivision: <strong>${esc(d.division)}</strong>\nDemand By: <strong>${esc(d.demandBy || "—")}</strong>\nContact Person: <strong>${esc(d.contactPerson || "—")}</strong></div>
        <div class="print-box"><h4>Summary</h4>Priority: ${esc(d.priority || "Normal")}\nDescription / Note / Remark: ${esc(descriptionText)}\nClose Remark: ${esc(d.closeRemark || "—")}\nTotal Demand: <strong>${num(d.demandQty)}</strong></div>
      </div>
      <table class="print-table">
        <thead><tr><th>Item Type</th><th>Item Name</th><th class="num">Demand Qty</th><th class="num">Delivered Qty</th><th class="num">Closed Qty</th><th class="num">Balance Qty</th></tr></thead>
        <tbody>${itemSummaryRows}</tbody>
      </table>
      <table class="print-table">
        <thead><tr><th>#</th><th>Delivery Date</th><th>Bill Date</th><th>Bill No.</th><th>Transport / LR</th><th>Item</th><th class="num">Qty</th><th>Remarks</th></tr></thead>
        <tbody>${d.deliveries.length === 0 ? `<tr><td colspan="8" style="text-align:center">No dispatches recorded yet</td></tr>` :
          d.deliveries.map((del, i) => `<tr><td>${i + 1}</td><td>${del.deliveryDate ? Utils.fmtDate(del.deliveryDate) : "Date Pending"}</td><td>${del.billDate ? Utils.fmtDate(del.billDate) : "—"}</td><td>${esc(del.billNo || "—")}</td><td>${esc(del.transportLr || "—")}</td><td>${esc(del.itemName || d.itemName || "—")}</td><td class="num">${num(del.qty)}</td><td>${esc(del.remarks || "—")}</td></tr>`).join("")}</tbody>
      </table>
      <div class="print-signatures"><div class="print-sig-line">Prepared By (Dept.)</div><div class="print-sig-line">Dispatched By (Vendor)</div><div class="print-sig-line">Received By (Division)</div></div>
    `;
    window.print();
  }

  function printTableReport(title, items) {
    const area = document.getElementById("print-area");
    const sumDem = items.reduce((a, d) => a + d.demandQty, 0);
    const sumDel = items.reduce((a, d) => a + d.deliveredQty, 0);
    const sumRest = items.reduce((a, d) => a + d.restQty, 0);
    area.innerHTML = `
      <div class="print-header">
        <div><h1>${esc(Store.state.settings.orgName)}</h1><p>${esc(title)} • Printed ${Utils.fmtDate(Utils.todayISO())}</p></div>
        <div style="text-align:right"><span>Records: <strong>${items.length}</strong></span><br/><span>Rest Qty: <strong>${num(sumRest)}</strong></span></div>
      </div>
      <table class="print-table">
        <thead><tr><th>ID</th><th>Date</th><th>Vendor</th><th>Demand By</th><th>Contact Person</th><th>Division</th><th>Item</th><th class="num">Demand</th><th class="num">Sent</th><th class="num">Rest</th><th>Status</th></tr></thead>
        <tbody>
          ${items.map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.demandDate)}</td><td>${esc(d.vendor)}</td><td>${esc(d.demandBy || "—")}</td><td>${esc(d.contactPerson || "—")}</td><td>${esc(d.division)}</td><td>${esc(d.itemName)}</td><td class="num">${num(d.demandQty)}</td><td class="num">${num(d.deliveredQty)}</td><td class="num">${num(d.restQty)}</td><td>${esc(d.status)}</td></tr>`).join("")}
          <tr><td colspan="7"><strong>TOTAL</strong></td><td class="num"><strong>${num(sumDem)}</strong></td><td class="num"><strong>${num(sumDel)}</strong></td><td class="num"><strong>${num(sumRest)}</strong></td><td></td></tr>
        </tbody>
      </table>
    `;
    window.print();
  }

  /* ---------------- Master Data Helper ---------------- */
  async function persistMasters(logMessage) {
    if (API.isServerMode) {
      await API.request("PUT", "/api/masters", {
        vendors: Store.state.masters.vendors,
        itemTypes: Store.state.masters.itemTypes,
        regions: Store.state.masters.regions,
        addressBook: Store.state.masters.addressBook,
        logMessage
      });
      await syncAndRender();
    } else {
      Store.log("MASTER", logMessage);
      Store.save();
      render();
    }
  }

  function openVendorModal(index) {
    const isEdit = index != null;
    const v = isEdit ? Store.state.masters.vendors[index] : { name: "", city: "", phone: "", email: "", notes: "" };
    openModal({
      title: isEdit ? "Edit Vendor" : "Add New Vendor",
      bodyHtml: `<div class="form-grid"><div class="form-field full"><label>Vendor Name *</label><input class="form-input" id="vf-name" value="${esc(v.name)}"/></div><div class="form-field"><label>City</label><input class="form-input" id="vf-city" value="${esc(v.city)}"/></div><div class="form-field"><label>Phone</label><input class="form-input" id="vf-phone" value="${esc(v.phone)}"/></div><div class="form-field full"><label>Email</label><input class="form-input" id="vf-email" value="${esc(v.email)}"/></div><div class="form-field full"><label>Notes</label><input class="form-input" id="vf-notes" value="${esc(v.notes)}"/></div></div>`,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Vendor</button>`,
      size: "sm"
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const name = document.getElementById("vf-name").value.trim();
      if (!name) return toast("Vendor name is required.", "warn");
      const obj = { name, city: document.getElementById("vf-city").value.trim(), phone: document.getElementById("vf-phone").value.trim(), email: document.getElementById("vf-email").value.trim(), notes: document.getElementById("vf-notes").value.trim() };
      if (isEdit) Store.state.masters.vendors[index] = obj;
      else Store.state.masters.vendors.push(obj);
      closeModal();
      await persistMasters(`${isEdit ? "Updated" : "Added"} vendor: ${name}`);
      toast("Vendor saved.");
    };
  }

  function openAddressModal(index) {
    const isEdit = index != null;
    const m = Store.state.masters;
    const a = isEdit ? m.addressBook[index] : { label: "", region: Object.keys(m.regions)[0], state: "", division: "", pan: "", contactName: "", contactPhone: "", billingAddress: "", shippingAddress: "" };
    const initStates = m.regions[a.region] ? Object.keys(m.regions[a.region]) : [];
    const initState = a.state || initStates[0] || "";
    const initDivs = (m.regions[a.region] && m.regions[a.region][initState]) || [];

    openModal({
      title: isEdit ? "Edit Saved Address" : "Add Saved Address",
      bodyHtml: `<div class="form-grid"><div class="form-field full"><label>Label *</label><input class="form-input" id="af-label" value="${esc(a.label)}"/></div><div class="form-field"><label>Region</label><select class="form-select" id="af-region">${Object.keys(m.regions).map((r) => `<option value="${esc(r)}" ${r === a.region ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div><div class="form-field"><label>State</label><select class="form-select" id="af-state">${initStates.map((s) => `<option value="${esc(s)}" ${s === initState ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div><div class="form-field full"><label>Division</label><select class="form-select" id="af-div">${initDivs.map((dv) => `<option value="${esc(dv)}" ${dv === a.division ? "selected" : ""}>${esc(dv)}</option>`).join("")}</select></div><div class="form-field"><label>PAN</label><input class="form-input" id="af-pan" value="${esc(a.pan)}"/></div><div class="form-field"><label>Contact Name</label><input class="form-input" id="af-cname" value="${esc(a.contactName)}"/></div><div class="form-field full"><label>Phone</label><input class="form-input" id="af-phone" value="${esc(a.contactPhone)}"/></div><div class="form-field full"><label>Billing Address</label><textarea class="form-textarea" id="af-bill">${esc(a.billingAddress)}</textarea></div><div class="form-field full"><label>Shipping Address</label><textarea class="form-textarea" id="af-ship">${esc(a.shippingAddress)}</textarea></div></div>`,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Address</button>`
    });
    const elR = document.getElementById("af-region");
    const elS = document.getElementById("af-state");
    const elD = document.getElementById("af-div");
    elR.onchange = () => { const sts = Object.keys(m.regions[elR.value] || {}); elS.innerHTML = sts.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join(""); elD.innerHTML = ((m.regions[elR.value] && m.regions[elR.value][elS.value]) || []).map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join(""); };
    elS.onchange = () => { elD.innerHTML = ((m.regions[elR.value] && m.regions[elR.value][elS.value]) || []).map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join(""); };
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const label = document.getElementById("af-label").value.trim();
      if (!label) return toast("Label is required.", "warn");
      const obj = { id: isEdit ? a.id : "ADDR-" + Date.now(), label, region: elR.value, state: elS.value, division: elD.value, pan: document.getElementById("af-pan").value.trim(), contactName: document.getElementById("af-cname").value.trim(), contactPhone: document.getElementById("af-phone").value.trim(), billingAddress: document.getElementById("af-bill").value.trim(), shippingAddress: document.getElementById("af-ship").value.trim() };
      if (isEdit) m.addressBook[index] = obj;
      else m.addressBook.push(obj);
      closeModal();
      await persistMasters(`${isEdit ? "Updated" : "Added"} address book entry: ${label}`);
      toast("Address saved.");
    };
  }

  function openAddItemModal() {
    const types = Object.keys(Store.state.masters.itemTypes);
    openModal({
      title: "Add New Item to Catalog",
      bodyHtml: `<div class="form-grid"><div class="form-field full"><label>Category</label><select class="form-select" id="it-type">${types.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}</select></div><div class="form-field full"><label>Item Name *</label><input class="form-input" id="it-name"/></div></div>`,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Add Item</button>`,
      size: "sm"
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const t = document.getElementById("it-type").value;
      const n = document.getElementById("it-name").value.trim();
      if (!n) return toast("Item name is required.", "warn");
      if (!Store.state.masters.itemTypes[t].includes(n)) Store.state.masters.itemTypes[t].push(n);
      closeModal();
      await persistMasters(`Added item: ${n} (${t})`);
      toast(`Added ${n}`);
    };
  }

  function openAddDivisionModal() {
    const m = Store.state.masters;
    const regions = Object.keys(m.regions);
    const initStates = Object.keys(m.regions[regions[0]]);
    openModal({
      title: "Add New Division",
      bodyHtml: `<div class="form-grid"><div class="form-field"><label>Region</label><select class="form-select" id="dv-reg">${regions.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join("")}</select></div><div class="form-field"><label>State</label><select class="form-select" id="dv-st">${initStates.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select></div><div class="form-field full"><label>Division Name *</label><input class="form-input" id="dv-name"/></div></div>`,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Add Division</button>`,
      size: "sm"
    });
    const elR = document.getElementById("dv-reg");
    const elS = document.getElementById("dv-st");
    elR.onchange = () => { elS.innerHTML = Object.keys(m.regions[elR.value] || {}).map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join(""); };
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = async () => {
      const n = document.getElementById("dv-name").value.trim();
      if (!n) return toast("Division name is required.", "warn");
      if (!m.regions[elR.value][elS.value].includes(n)) m.regions[elR.value][elS.value].push(n);
      closeModal();
      await persistMasters(`Added division: ${n} (${elS.value})`);
      toast(`Added ${n}`);
    };
  }

  /* ---------------- CSV Import Preview ---------------- */
  function openPasteCSVModal() {
    openModal({
      title: "Paste Demand Register CSV",
      subtitle: "Paste CSV text exported from Google Sheets or Excel",
      bodyHtml: `<textarea class="form-textarea" id="paste-csv-area" style="min-height:220px;font-family:var(--mono);font-size:12px" placeholder="Paste Demand Register CSV rows including header row..."></textarea>`,
      footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-parse">Preview & Import</button>`
    });
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-parse").onclick = () => handleCSVImport(document.getElementById("paste-csv-area").value);
  }

  function handleCSVImport(csvText) {
    try {
      const parsed = Excel.parseDemandRegisterCSV(csvText);
      if (parsed.length === 0) return toast("No valid demand rows found in CSV.", "warn");
      openModal({
        title: `Import Preview — ${parsed.length} Record(s)`,
        bodyHtml: `<div class="table-wrap table-scroll" style="max-height:300px"><table class="data-table"><thead><tr><th>Date</th><th>Vendor</th><th>Division</th><th>Item</th><th class="num">Demand</th><th class="num">Delivered</th></tr></thead><tbody>${parsed.map((p) => `<tr><td>${esc(p.demandDate)}</td><td>${esc(p.vendor)}</td><td>${esc(p.division)}</td><td>${esc(p.itemName)}</td><td class="num">${num(p.demandQty)}</td><td class="num">${num(p.deliveries.reduce((a, x) => a + (x.qty || 0), 0))}</td></tr>`).join("")}</tbody></table></div>`,
        footerHtml: `<button class="btn btn-secondary" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-confirm-import">Append ${parsed.length} Record(s)</button>`,
        size: "lg"
      });
      document.getElementById("m-cancel").onclick = closeModal;
      document.getElementById("m-confirm-import").onclick = async () => {
        try {
          if (API.isServerMode) {
            await API.request("POST", "/api/import", { mode: "csv", records: parsed });
            closeModal();
            toast(`Imported ${parsed.length} records!`);
            await syncAndRender();
            navigate("register");
          } else {
            parsed.forEach((p) => Store.state.demands.push(Object.assign({ id: Store.nextDemandId(p.demandDate), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, p)));
            Store.log("CSV_IMPORT", `Imported ${parsed.length} records`);
            Store.save();
            closeModal();
            toast(`Imported ${parsed.length} records!`);
            navigate("register");
          }
        } catch (e) { toast(e.message, "error"); }
      };
    } catch (e) { toast(e.message || "Failed to parse CSV.", "error"); }
  }

  /* ---------------- Quick Search ---------------- */
  function openCmd() {
    document.getElementById("cmd-overlay").hidden = false;
    const inp = document.getElementById("cmd-input");
    inp.value = "";
    renderCmdResults("");
    setTimeout(() => inp.focus(), 20);
  }
  function closeCmd() { document.getElementById("cmd-overlay").hidden = true; }
  function renderCmdResults(q) {
    const el = document.getElementById("cmd-results");
    const query = q.trim().toLowerCase();
    const demands = Analytics.getEnrichedDemands("ALL").filter((d) => !query || [d.id, d.vendor, d.division, d.state, d.region, d.itemName, d.itemType, d.pan, d.phone].join(" ").toLowerCase().includes(query)).slice(0, 8);
    const navMatches = Object.entries(VIEW_META).filter(([k, [t]]) => {
      if (k === "users" && API.role() !== "admin") return false;
      if (k === "masters" && API.role() === "region") return false;
      return !query || t.toLowerCase().includes(query) || k.includes(query);
    }).slice(0, 4);
    let html = "";
    if (navMatches.length) html += `<div class="cmd-group-label">Pages</div>` + navMatches.map(([k, [t]]) => `<button class="cmd-item" data-cmd-nav="${k}"><span>${esc(t)}</span><span class="badge badge-neutral">Go</span></button>`).join("");
    if (demands.length) html += `<div class="cmd-group-label">Demands</div>` + demands.map((d) => `<button class="cmd-item" data-cmd-del="${esc(d.id)}"><div><strong>${esc(d.id)}</strong> • ${esc(d.division)}<div class="cell-sub">${esc(d.itemName)} × ${num(d.demandQty)}</div></div><span class="badge ${(d.status === "COMPLETED" || d.status === "CLOSED") ? "badge-success" : "badge-warn"}">${esc(d.status)}</span></button>`).join("");
    el.innerHTML = html || `<div class="empty-state" style="padding:20px"><p>No results</p></div>`;
    el.querySelectorAll("[data-cmd-nav]").forEach((b) => { b.onclick = () => { closeCmd(); navigate(b.dataset.cmdNav); }; });
    el.querySelectorAll("[data-cmd-del]").forEach((b) => { b.onclick = () => { closeCmd(); if (API.can("delivery")) openDeliveryModal(b.dataset.cmdDel); else printChallan(b.dataset.cmdDel); }; });
  }

  /* ---------------- View Event Delegation ---------------- */
  function bindViewEvents() {
    const container = document.getElementById("view-container");
    container.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.nav)));
    container.querySelectorAll("[data-export]").forEach((b) => {
      b.addEventListener("click", () => {
        const type = b.dataset.export;
        const demands = Analytics.getEnrichedDemands(ctx.year);
        if (type === "excel") { Excel.exportFullExcelWorkbook(ctx.year); toast("Exported complete Excel workbook (.xls)"); }
        else if (type === "demands") { Excel.exportDemandsCSV(demands); toast("Exported Demand Register CSV"); }
        else if (type === "pending") { Excel.exportPendingCSV(demands); toast("Exported Pending Dispatch CSV"); }
        else if (type === "divisions") { Excel.exportDivisionsCSV(Analytics.getGeoSummaries(demands).divisionRows); toast("Exported Division Tracker CSV"); }
        else if (type === "monthly") { Excel.exportMonthlyCSV(Analytics.getMonthlyReport(ctx.year === "ALL" ? 2026 : Number(ctx.year))); toast("Exported Month-Wise Summary CSV"); }
        else if (type === "json") { Utils.downloadFile("Donation_Box_Backup_" + Utils.todayISO() + ".json", Store.exportJSON(), "application/json"); toast("Full JSON backup downloaded"); }
      });
    });

    container.querySelectorAll("[data-action]").forEach((b) => {
      b.addEventListener("click", async () => {
        const act = b.dataset.action;
        const id = b.dataset.id;
        if (act === "new-demand") openDemandModal();
        else if (act === "edit") openDemandModal(id);
        else if (act === "delivery") openDeliveryModal(id);
        else if (act === "challan") printChallan(id);
        else if (act === "whatsapp") {
          const d = Analytics.getEnrichedDemands("ALL").find((x) => x.id === id);
          if (d) openWhatsAppModal(`WhatsApp Summary — ${d.id}`, buildDemandWhatsAppMessage(d), d.phone);
        } else if (act === "track-link") {
          const url = new URL('track.html', location.href);
          url.searchParams.set('id', id);
          const link = url.toString();
          try { await navigator.clipboard.writeText(link); toast('Track link copy ho gaya'); }
          catch (_) { prompt('Track link copy karein:', link); }
        } else if (act === "verify-demand") {
          openApprovalModal(id, "VERIFIED");
        } else if (act === "approve-demand") {
          openApprovalModal(id, "APPROVED");
        } else if (act === "reject-demand") {
          openApprovalModal(id, "REJECTED");
        } else if (act === "mark-notification-read") {
          try {
            await API.request("PUT", "/api/notifications/" + encodeURIComponent(id) + "/read");
            await syncAndRender();
          } catch (err) {
            toast(err.message, "error");
          }
        } else if (act === "vendor-whatsapp") {
          const res = buildVendorWhatsAppMessage(b.dataset.vendor);
          openWhatsAppModal(`Vendor Reminder — ${b.dataset.vendor}`, res.message, res.phone);
        } else if (act === "view-vendor-orders") {
          ctx.ui.regFilters = { search: "", status: "ALL", region: "ALL", vendor: b.dataset.vendor, itemType: "ALL" };
          navigate("register");
        } else if (act === "reply-viewer") {
          openViewerReplyModal(id);
        } else if (act === "close-demand" || act === "reopen-demand") {
          const d = Store.state.demands.find((x) => x.id === id);
          if (!d) return;
          const closing = act === "close-demand";
          if (closing) {
            openCloseDemandModal(id);
          } else {
            if (!confirm(`Demand ${d.id} reopen karein?`)) return;
            try {
              await API.request("PUT", "/api/demands/" + encodeURIComponent(id) + "/close", { closed: false, remark: d.closeRemark || "" });
              await syncAndRender();
              toast(`Demand ${d.id} reopened`);
            } catch (e) { toast(e.message || dbmAuthError(e), "error"); }
          }
        } else if (act === "lock" || act === "unlock") {
          const d = Store.state.demands.find((x) => x.id === id);
          if (!d) return;
          const locking = act === "lock";
          const msg = locking
            ? `Lock demand ${d.id}? Lock hone ke baad edit/dispatch band ho jayega.`
            : `Unlock demand ${d.id}? (Admin only)`;
          if (!confirm(msg)) return;
          try {
            await API.request("PUT", "/api/demands/" + encodeURIComponent(id) + "/lock", { locked: locking });
            await syncAndRender();
            toast(locking ? `🔒 Locked ${d.id}` : `🔓 Unlocked ${d.id}`);
          } catch (e) { toast(e.message || dbmAuthError(e), "error"); }
        } else if (act === "delete") {
          const d = Store.state.demands.find((x) => x.id === id);
          if (d && d.locked) return toast("Yeh demand 🔒 LOCKED hai — pehle Admin unlock kare.", "warn");
          if (d && confirm(`Delete demand ${d.id} (${d.division})?`)) {
            try {
              if (API.isServerMode) { await API.request("DELETE", "/api/demands/" + encodeURIComponent(id)); await syncAndRender(); }
              else { Store.state.demands = Store.state.demands.filter((x) => x.id !== id); Store.save(); render(); }
              toast(`Deleted ${d.id}`);
            } catch (e) { toast(e.message, "error"); }
          }
        } else if (act === "print-register") printTableReport("DONATION BOX DEMAND REGISTER", Analytics.getEnrichedDemands(ctx.year));
        else if (act === "print-pending") printTableReport("CURRENT PENDING DISPATCH HANDOVER", Analytics.getEnrichedDemands(ctx.year).filter((d) => (d.status !== "COMPLETED" && d.status !== "CLOSED")));
        else if (act === "add-vendor") openVendorModal();
        else if (act === "edit-vendor") openVendorModal(Number(b.dataset.index));
        else if (act === "delete-vendor") {
          const idx = Number(b.dataset.index);
          const name = Store.state.masters.vendors[idx].name;
          if (confirm(`Remove vendor "${name}"?`)) { Store.state.masters.vendors.splice(idx, 1); await persistMasters(`Removed vendor: ${name}`); }
        } else if (act === "add-address") openAddressModal();
        else if (act === "edit-address") openAddressModal(Number(b.dataset.index));
        else if (act === "delete-address") {
          if (confirm("Delete this saved address?")) { Store.state.masters.addressBook.splice(Number(b.dataset.index), 1); await persistMasters("Deleted address book entry"); }
        } else if (act === "add-item") openAddItemModal();
        else if (act === "delete-item") {
          const { type, name } = b.dataset;
          if (confirm(`Remove "${name}" from ${type}?`)) { Store.state.masters.itemTypes[type] = Store.state.masters.itemTypes[type].filter((x) => x !== name); await persistMasters(`Removed item: ${name}`); }
        } else if (act === "add-division") openAddDivisionModal();
        else if (act === "paste-csv") openPasteCSVModal();
        else if (act === "add-user") openUserModal();
        else if (act === "edit-user") openUserModal(b.dataset.uid);
        else if (act === "delete-user") {
          const u = (ctx.ui.usersList || []).find((x) => x.id === b.dataset.uid);
          const label = u ? (u.email || u.username) : "";
          if (u && confirm(`Disable login access for ${label}?`)) {
            try {
              await API.request("DELETE", "/api/users/" + encodeURIComponent(u.id));
              toast(`Access disabled for ${label}`);
              const uRes = await API.request("GET", "/api/users");
              ctx.ui.usersList = uRes.users || [];
              render();
            } catch (e) { toast(dbmAuthError(e), "error"); }
          }
        }
      });
    });

    // Dashboard controls
    container.querySelectorAll("[data-filter-div-region]").forEach((tr) => tr.addEventListener("click", () => { ctx.ui.dashDivRegion = tr.dataset.filterDivRegion; ctx.ui.dashDivStatus = "ALL"; render(); const card = document.getElementById("division-tracker-card"); if (card) card.scrollIntoView({ behavior: "smooth" }); }));
    const stAct = document.getElementById("dash-state-active-only");
    if (stAct) stAct.onchange = () => { ctx.ui.dashStateActiveOnly = stAct.checked; render(); };
    const divS = document.getElementById("dash-div-search");
    if (divS) divS.oninput = () => { ctx.ui.dashDivSearch = divS.value; render(); const el = document.getElementById("dash-div-search"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    const divR = document.getElementById("dash-div-region");
    if (divR) divR.onchange = () => { ctx.ui.dashDivRegion = divR.value; render(); };
    const divSt = document.getElementById("dash-div-status");
    if (divSt) divSt.onchange = () => { ctx.ui.dashDivStatus = divSt.value; render(); };
    const divClr = document.getElementById("dash-div-clear");
    if (divClr) divClr.onclick = () => { ctx.ui.dashDivRegion = "ALL"; ctx.ui.dashDivStatus = "ALL"; ctx.ui.dashDivSearch = ""; render(); };

    // Register filters
    const regS = document.getElementById("reg-search");
    if (regS) regS.oninput = () => { ctx.ui.regFilters.search = regS.value; render(); const el = document.getElementById("reg-search"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    const regSt = document.getElementById("reg-status");
    if (regSt) regSt.onchange = () => { ctx.ui.regFilters.status = regSt.value; render(); };
    const regR = document.getElementById("reg-region");
    if (regR) regR.onchange = () => { ctx.ui.regFilters.region = regR.value; render(); };
    const regV = document.getElementById("reg-vendor");
    if (regV) regV.onchange = () => { ctx.ui.regFilters.vendor = regV.value; render(); };
    const regT = document.getElementById("reg-itemtype");
    if (regT) regT.onchange = () => { ctx.ui.regFilters.itemType = regT.value; render(); };

    // Items summary filters
    const itQ = document.getElementById("items-q");
    if (itQ) itQ.oninput = () => { ctx.ui.itemsFilters.q = itQ.value; render(); const el=document.getElementById("items-q"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    const itT = document.getElementById("items-type");
    if (itT) itT.onchange = () => { ctx.ui.itemsFilters.type = itT.value; render(); };
    const itS = document.getElementById("items-status");
    if (itS) itS.onchange = () => { ctx.ui.itemsFilters.status = itS.value; render(); };

    // Dispatch controls
    const dispAll = document.getElementById("disp-show-all");
    if (dispAll) dispAll.onchange = () => { ctx.ui.dispShowAll = dispAll.checked; render(); };
    const dispEmp = document.getElementById("disp-toggle-empty");
    if (dispEmp) dispEmp.onclick = () => { ctx.ui.dispShowAll = true; render(); };
    const dispGrp = document.getElementById("disp-group-by");
    if (dispGrp) dispGrp.onchange = () => { ctx.ui.dispGroupBy = dispGrp.value; render(); };

    // Monthly controls
    container.querySelectorAll("[data-monthly-tab]").forEach((b) => { b.onclick = () => { ctx.ui.monthlyTab = b.dataset.monthlyTab; render(); }; });
    const mMode = document.getElementById("monthly-mode-select");
    if (mMode) mMode.onchange = async () => {
      Store.state.settings.monthlyMode = mMode.value;
      if (API.isServerMode && API.role() === "admin") {
        try { await API.request("PUT", "/api/settings", { monthlyMode: mMode.value }); } catch {}
      } else Store.save();
      render();
      toast(`Switched to ${mMode.value === "smart" ? "Smart" : "Strict"} date mode`);
    };
    const mMon = document.getElementById("mon-month-filter");
    if (mMon) mMon.onchange = () => { ctx.ui.monthlyMonthFilter = mMon.value; render(); };
    const mTyp = document.getElementById("mon-type-filter");
    if (mTyp) mTyp.onchange = () => { ctx.ui.monthlyTypeFilter = mTyp.value; render(); };
    const mReg = document.getElementById("mon-reg-filter");
    if (mReg) mReg.onchange = () => { ctx.ui.monthlyRegFilter = mReg.value; render(); };
    const mZero = document.getElementById("mon-hide-zero");
    if (mZero) mZero.onchange = () => { ctx.ui.monthlyHideZero = mZero.checked; render(); };

    // Master tabs
    container.querySelectorAll("[data-master-tab]").forEach((b) => { b.onclick = () => { ctx.ui.masterTab = b.dataset.masterTab; render(); }; });

    // Backup & Import controls
    const dz = document.getElementById("import-dropzone");
    const fi = document.getElementById("import-file-input");
    if (dz && fi) {
      dz.onclick = () => fi.click();
      fi.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const text = String(reader.result || "");
          if (file.name.toLowerCase().endsWith(".json")) {
            try {
              if (confirm("Restore full JSON backup? This will replace current demands & masters (user accounts stay safe).")) {
                if (API.isServerMode) { await API.request("POST", "/api/import", { mode: "json", state: JSON.parse(text) }); await syncAndRender(); }
                else { Store.importJSON(text); render(); }
                toast("Backup restored!");
                navigate("dashboard");
              }
            } catch (err) { toast(err.message || "Invalid JSON backup", "error"); }
          } else handleCSVImport(text);
          fi.value = "";
        };
        reader.readAsText(file);
      };
    }

    const saveSet = document.getElementById("save-settings-btn");
    if (saveSet) saveSet.onclick = async () => {
      const s = {
        orgName: document.getElementById("set-org-name").value.trim() || "Donation Box Dept.",
        fyLabel: document.getElementById("set-fy-label").value.trim() || "2026-2027",
        overdueDaysThreshold: Math.max(1, Number(document.getElementById("set-overdue-days").value) || 15)
      };
      try {
        if (API.isServerMode) { await API.request("PUT", "/api/settings", s); await syncAndRender(); }
        else { Object.assign(Store.state.settings, s); Store.save(); render(); }
        toast("Settings saved.");
      } catch (e) { toast(e.message, "error"); }
    };

    const resetBtn = document.getElementById("reset-sample-btn");
    if (resetBtn) resetBtn.onclick = async () => {
      if (confirm("Reset demands & masters back to original 4 sample records?")) {
        if (API.isServerMode) { await API.request("POST", "/api/reset", { mode: "sample" }); await syncAndRender(); }
        else { Store.resetToSample(); render(); }
        toast("Reset to original sample records.");
        navigate("dashboard");
      }
    };

    const clearBtn = document.getElementById("clear-all-btn");
    if (clearBtn) clearBtn.onclick = async () => {
      if (confirm("Delete ALL demand records? (Users & masters will remain safe.)")) {
        if (API.isServerMode) { await API.request("POST", "/api/reset", { mode: "clear" }); await syncAndRender(); }
        else { Store.clearAllDemands(); render(); }
        toast("All demand records cleared.", "warn");
      }
    };
  }

  /* ---------------- Boot ---------------- */
  async function init() {
    Store.setTheme(Store.getTheme());

    // Static app shell wiring
    document.querySelectorAll(".nav-item").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.view)));
    document.getElementById("new-demand-btn").onclick = () => openDemandModal();
    document.getElementById("year-filter").onchange = (e) => { ctx.year = e.target.value; render(); };
    document.getElementById("theme-toggle").onclick = () => { Store.setTheme(Store.getTheme() === "dark" ? "light" : "dark"); render(); };
    document.getElementById("mobile-menu-btn").onclick = () => { document.getElementById("sidebar").classList.add("open"); document.getElementById("sidebar-backdrop").classList.add("open"); };
    document.getElementById("sidebar-close-btn").onclick = closeSidebarMobile;
    document.getElementById("sidebar-backdrop").onclick = closeSidebarMobile;
    document.getElementById("modal-close-btn").onclick = closeModal;
    document.getElementById("modal-overlay").addEventListener("click", (e) => { if (e.target.id === "modal-overlay") closeModal(); });
    document.getElementById("global-search-btn").onclick = openCmd;
    document.getElementById("cmd-close-btn").onclick = closeCmd;
    document.getElementById("cmd-overlay").addEventListener("click", (e) => { if (e.target.id === "cmd-overlay") closeCmd(); });
    document.getElementById("cmd-input").oninput = (e) => renderCmdResults(e.target.value);
    document.getElementById("change-pw-btn").onclick = openChangePasswordModal;
    document.getElementById("logout-btn").onclick = async () => {
      if (!confirm("Are you sure you want to log out?")) return;
      await API.logout();
      showLoginScreen();
      toast("Logged out successfully.", "info");
    };

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !document.getElementById("app-shell").hidden) {
        e.preventDefault(); openCmd();
      } else if (e.key === "Escape") { closeCmd(); closeModal(); }
    });

    // Login Screen Wiring
    document.getElementById("login-toggle-pw").onclick = () => {
      const inp = document.getElementById("login-password");
      inp.type = inp.type === "password" ? "text" : "password";
    };
    document.querySelectorAll("[data-fill-user]").forEach((btn) => {
      btn.onclick = () => {
        document.getElementById("login-username").value = btn.dataset.fillUser;
        document.getElementById("login-password").value = btn.dataset.fillPass;
        document.getElementById("login-error").hidden = true;
      };
    });
    document.getElementById("login-form").onsubmit = async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("login-error");
      const btn = document.getElementById("login-submit-btn");
      const remember = document.getElementById("login-remember").checked;
      errEl.hidden = true;
      btn.disabled = true;
      btn.textContent = "Signing in...";
      try {
        await API.login(
          document.getElementById("login-username").value.trim(),
          document.getElementById("login-password").value,
          remember
        );
        // Login ke baad dbmOnAuth listener app khol dega
      } catch (err) {
        errEl.textContent = dbmAuthError(err);
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = "Sign In";
      }
    };

    // Boot: Firebase Auth listener
    dbmOnAuth(
      async (user) => {
        try {
          await enterAppAfterLogin();
          Store.watchDemands(() => {
            if (document.getElementById("app-shell").hidden) return;
            applyRoleUI();
            render();
          });
          Store.watchViewerRemarks(() => {
            if (document.getElementById("app-shell").hidden) return;
            render();
          });
          Store.watchNotifications(() => {
            if (document.getElementById("app-shell").hidden) return;
            render();
          });
          toast("Welcome, " + (API.user.fullName || API.user.username) + "!");
        } catch (err) {
          toast((err && err.message) || "Data load nahi ho paya.", "error");
        }
      },
      (notice) => {
        Store.unwatchDemands();
        showLoginScreen(notice || undefined);
      }
    );
  }

  document.addEventListener("DOMContentLoaded", init);
})();
