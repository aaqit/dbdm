/* =========================================================================
   Views Renderer — All 9 Application Screens
   ========================================================================= */

window.DBM = window.DBM || {};

(function (DBM) {
  const esc = (s) => DBM.Utils.escapeHtml(s);
  const num = (n) => DBM.Utils.fmtNum(n);
  const fmtDate = (d) => DBM.Utils.fmtDate(d);

  const ICONS = {
    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
    alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/></svg>`,
    print: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>`,
    list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`
  };

  function statusBadge(status) {
    const s = String(status || "").toUpperCase();
    if (s === "COMPLETED" || s === "CLEARED") return `<span class="badge badge-success">${esc(status)}</span>`;
    if (s === "CLOSED") return `<span class="badge badge-neutral" style="background:#475569;color:#fff">${esc(status)}</span>`;
    if (s === "PARTIAL") return `<span class="badge badge-info">${esc(status)}</span>`;
    if (s === "PENDING" || s === "OLD PENDING" || s === "BALANCE PENDING") return `<span class="badge badge-warn">${esc(status)}</span>`;
    if (s === "OVERDUE") return `<span class="badge badge-danger">${esc(status)}</span>`;
    return `<span class="badge badge-neutral">${esc(status || "NO DEMAND")}</span>`;
  }

  function progressBar(pct) {
    const cls = pct >= 100 ? "success" : pct > 0 ? "warn" : "";
    return `
      <div class="mini-progress">
        <div class="mini-progress-track"><div class="mini-progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div></div>
        <span class="mini-progress-label">${pct}%</span>
      </div>
    `;
  }

  function lockBadge(d) {
    if (!d.locked) return "";
    return ` <span class="badge badge-danger" title="Locked — edit/dispatch band hai">🔒 LOCKED</span>`;
  }

  function approvalBadge(d) {
    const status = String(d.approvalStatus || "APPROVED").toUpperCase();
    if (status === "PENDING") return `<span class="badge badge-warn" title="Waiting for accountant verification">PENDING APPROVAL</span>`;
    if (status === "VERIFIED") return `<span class="badge badge-info" title="Verified by accountant; waiting for admin approval">VERIFIED</span>`;
    if (status === "REJECTED") return `<span class="badge badge-danger" title="Demand rejected">REJECTED</span>`;
    return `<span class="badge badge-success" title="Demand approved">APPROVED</span>`;
  }

  function rowActions(d) {
    const canDel = DBM.API.can("delivery", d);
    const canEdit = (DBM.API.can("editDemand", d) || DBM.API.can("editBilling", d))
      && (DBM.API.role() !== "region" || d.approvalStatus === "PENDING");
    const canDelete = DBM.API.can("deleteDemand", d);
    const isAdmin = DBM.API.role() === "admin";
    const canClose = isAdmin || DBM.API.role() === "accountant";
    let lockBtn = "";
    let approvalBtns = "";
    if (DBM.API.can("approval") && d.approvalStatus === "PENDING") {
      if (DBM.API.role() === "accountant") {
        approvalBtns += `<button class="action-icon success" data-action="verify-demand" data-id="${esc(d.id)}" title="Verify demand">✓</button>`;
      }
      approvalBtns += `<button class="action-icon danger" data-action="reject-demand" data-id="${esc(d.id)}" title="Reject demand">✕</button>`;
    }
    if (DBM.API.role() === "admin" && d.approvalStatus === "VERIFIED") {
      approvalBtns += `<button class="action-icon success" data-action="approve-demand" data-id="${esc(d.id)}" title="Final admin approval">✓</button>`;
      approvalBtns += `<button class="action-icon danger" data-action="reject-demand" data-id="${esc(d.id)}" title="Reject demand">✕</button>`;
    }
    if (!d.locked && canDel && d.deliveredQty > 0) {
      lockBtn = `<button class="action-icon" data-action="lock" data-id="${esc(d.id)}" title="Lock Demand (dispatch ke baad edit band)">&#128274;</button>`;
    } else if (d.locked && isAdmin) {
      lockBtn = `<button class="action-icon success" data-action="unlock" data-id="${esc(d.id)}" title="Unlock Demand (Admin only)">&#128275;</button>`;
    }
    const isCompleted = d.status === "COMPLETED";
    const closeBtn = (canClose && !isCompleted)
      ? (d.closedManually
        ? `<button class="action-icon" data-action="reopen-demand" data-id="${esc(d.id)}" title="Reopen Demand">&#8617;</button>`
        : `<button class="action-icon danger" data-action="close-demand" data-id="${esc(d.id)}" title="Direct Close (remark ke sath)">&#10006;</button>`)
      : "";
    return `
      <div class="cell-actions">
        ${approvalBtns}
        ${canDel && !d.locked ? `<button class="action-icon primary" data-action="delivery" data-id="${esc(d.id)}" title="Manage Split Deliveries, Bill Attach & Billing">${ICONS.truck}</button>` : ""}
        ${closeBtn}
        ${lockBtn}
        <button class="action-icon" data-action="challan" data-id="${esc(d.id)}" title="Print Dispatch Challan">${ICONS.print}</button>
        <button class="action-icon" data-action="track-link" data-id="${esc(d.id)}" title="Copy Track Link (public view)">&#128279;</button>
        ${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text && canClose ? `<button class="action-icon" data-action="reply-viewer" data-id="${esc(d.id)}" title="Reply to Viewer Remark">&#128172;</button>` : ""}
        <button class="action-icon" data-action="whatsapp" data-id="${esc(d.id)}" title="WhatsApp / Copy Dispatch Summary">${ICONS.whatsapp}</button>
        ${canEdit && !d.locked ? `<button class="action-icon" data-action="edit" data-id="${esc(d.id)}" title="${DBM.API.role() === "accountant" ? "Edit Billing / Remarks" : "Edit Demand"}">${ICONS.edit}</button>` : ""}
        ${canDelete && !d.locked ? `<button class="action-icon danger" data-action="delete" data-id="${esc(d.id)}" title="Delete Demand">${ICONS.trash}</button>` : ""}
      </div>
    `;
  }

  /* =====================================================================
     1. DASHBOARD VIEW
     ===================================================================== */
  function renderDashboard(ctx) {
    const demands = DBM.Analytics.getEnrichedDemands(ctx.year);
    const kpi = DBM.Analytics.getKPIs(demands);
    const geo = DBM.Analytics.getGeoSummaries(demands);
    const chartYear = ctx.year === "ALL" ? 2026 : Number(ctx.year) || 2026;
    const monthly = DBM.Analytics.getMonthlyReport(chartYear);

    const divFilter = ctx.ui.dashDivStatus || "ALL";
    const divReg = ctx.ui.dashDivRegion || "ALL";
    const divSearch = (ctx.ui.dashDivSearch || "").toLowerCase();

    const filteredDivs = geo.divisionRows.filter((r) => {
      if (divReg !== "ALL" && r.region !== divReg) return false;
      if (divFilter === "ACTIVE" && r.demandQty === 0) return false;
      if (divFilter === "PENDING" && r.balanceQty === 0) return false;
      if (divFilter === "COMPLETED" && (r.status !== "COMPLETED" && r.status !== "CLOSED")) return false;
      if (divFilter === "NO DEMAND" && r.status !== "NO DEMAND") return false;
      if (divSearch && !(r.division.toLowerCase().includes(divSearch) || r.state.toLowerCase().includes(divSearch) || r.region.toLowerCase().includes(divSearch))) {
        return false;
      }
      return true;
    });

    const alerts = [];
    const role = DBM.API.role();
    const uid = DBM.API.user ? DBM.API.user.uid : "";
    const unreadNotifications = (DBM.Store.state.notifications || [])
      .filter((n) => {
        const targetMatch = n.targetRole === "all"
          || n.targetRole === role
          || (role === "admin" && n.targetRole === "accountant");
        const regionMatch = !n.targetRegion || role !== "region" || n.targetRegion === DBM.API.user.region;
        return targetMatch && regionMatch && !(n.readBy && n.readBy[uid]);
      })
      .slice(0, 3);
    unreadNotifications.forEach((n) => {
      alerts.push(`
        <div class="alert-bar info">
          ${ICONS.info}
          <div class="alert-bar-content">
            <strong>${esc(n.type === "approval_pending" ? "Approval Required" : "Demand Update")}:</strong>
            ${esc(n.message || n.demandId || "")}
          </div>
          <button class="btn btn-sm btn-secondary" data-action="mark-notification-read" data-id="${esc(n.id)}">Mark Read</button>
        </div>
      `);
    });
    if (DBM.API.role() === "region" && DBM.API.user && DBM.API.user.region) {
      alerts.push(`
        <div class="alert-bar info">
          ${ICONS.info}
          <div class="alert-bar-content">
            <strong>Region Login Active:</strong> Aap sirf <strong>${esc(DBM.API.user.region)}</strong> ka data dekh sakte hain aur nayi demand daal sakte hain. Billing/Delivery updates Accounts Department karta hai.
          </div>
        </div>
      `);
    }
    if (DBM.API.role() === "accountant") {
      alerts.push(`
        <div class="alert-bar info">
          ${ICONS.info}
          <div class="alert-bar-content">
            <strong>Accountant Login Active:</strong> Aap sabhi 6 regions ke Bills, Delivery Dates, Invoice/LR Numbers aur Reports manage kar sakte hain.
          </div>
        </div>
      `);
    }
    if (kpi.missingDatesRecords > 0) {
      alerts.push(`
        <div class="alert-bar">
          ${ICONS.calendar}
          <div class="alert-bar-content">
            <strong>Data Health Notice:</strong> ${kpi.missingDatesRecords} delivered record(s) are missing an actual <strong>Delivery Date</strong> (from the imported Excel sheet). Month-Wise Report is currently using <em>Smart Mode</em> (Bill/Demand date fallback) so totals match accurately.
          </div>
          <button class="btn btn-sm btn-secondary" data-nav="register">Review & Add Dates</button>
        </div>
      `);
    }
    if (kpi.overdueDemands > 0) {
      alerts.push(`
        <div class="alert-bar danger">
          ${ICONS.alert}
          <div class="alert-bar-content">
            <strong>Overdue Alert:</strong> ${kpi.overdueDemands} pending order(s) have been open for more than ${DBM.Store.state.settings.overdueDaysThreshold} days.
          </div>
          <button class="btn btn-sm btn-danger" data-nav="dispatch">Open Dispatch Queue</button>
        </div>
      `);
    }

    const html = `
      ${alerts.join("")}

      <!-- KPI Row -->
      <div class="grid grid-5">
        <div class="kpi-card accent-blue">
          <div class="kpi-top">
            <span class="kpi-label">Total Demands</span>
            <div class="kpi-icon">${ICONS.list}</div>
          </div>
          <div class="kpi-value">${num(kpi.totalDemands)}</div>
          <div class="kpi-meta">${kpi.completedDemands} Completed • ${kpi.partialDemands} Partial</div>
        </div>
        <div class="kpi-card ${kpi.openDemands > 0 ? "accent-amber" : "accent-green"}">
          <div class="kpi-top">
            <span class="kpi-label">Pending Demands</span>
            <div class="kpi-icon">${ICONS.clock}</div>
          </div>
          <div class="kpi-value">${num(kpi.openDemands)}</div>
          <div class="kpi-meta">${kpi.overdueDemands > 0 ? `<span style="color:var(--danger);font-weight:700">${kpi.overdueDemands} overdue</span>` : "No overdue lines"}</div>
        </div>
        <div class="kpi-card accent-teal">
          <div class="kpi-top">
            <span class="kpi-label">Total Demand Qty</span>
            <div class="kpi-icon">${ICONS.box}</div>
          </div>
          <div class="kpi-value">${num(kpi.totalDemandQty)}</div>
          <div class="kpi-meta">${ctx.year === "ALL" ? "All years combined" : "Year " + ctx.year}</div>
        </div>
        <div class="kpi-card accent-green">
          <div class="kpi-top">
            <span class="kpi-label">Total Sent Qty</span>
            <div class="kpi-icon">${ICONS.check}</div>
          </div>
          <div class="kpi-card accent-amber">
            <div class="kpi-top">
              <span class="kpi-label">Total Closed Qty</span>
              <div class="kpi-icon">${ICONS.clock}</div>
            </div>
            <div class="kpi-value">${num(kpi.totalClosedQty)}</div>
            <div class="kpi-meta">Manual close quantity</div>
          </div>
          <div class="kpi-value">${num(kpi.totalDeliveredQty)}</div>
          <div class="kpi-meta">${kpi.fulfillmentPct}% fulfillment${kpi.avgTurnaround !== null ? " • Avg " + kpi.avgTurnaround + "d" : ""}</div>
        </div>
        <div class="kpi-card ${kpi.totalRestQty > 0 ? "accent-amber" : "accent-teal"}">
          <div class="kpi-top">
            <span class="kpi-label">Total Balance Qty</span>
            <div class="kpi-icon">${ICONS.truck}</div>
          </div>
          <div class="kpi-value">${num(kpi.totalRestQty)}</div>
          <div class="kpi-meta">${kpi.totalRestQty === 0 ? "All demands cleared" : "Still to be dispatched"}</div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-2-1">
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Monthly Trend — ${chartYear}</h3>
              <span class="card-subtitle">Demand vs Delivery quantities & Month-End pending balance</span>
            </div>
            <div class="card-actions">
              <button class="btn btn-sm btn-secondary" data-nav="monthly">Full Monthly Report</button>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container" id="dash-monthly-chart"></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Region Breakdown</h3>
              <span class="card-subtitle">Delivered vs Demand Qty by Region</span>
            </div>
          </div>
          <div class="card-body" id="dash-region-chart"></div>
        </div>
      </div>

      <!-- Region & State Tables -->
      <div class="grid grid-1-1">
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Region-Wise Summary</h3>
              <span class="card-subtitle">Click a region row to filter the Division Tracker below</span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Region</th>
                  <th class="num">Demand</th>
                  <th class="num">Sent</th>
                  <th class="num">Balance</th>
                  <th class="num">Pending</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                ${geo.regionRows.map((r) => `
                  <tr class="clickable" data-filter-div-region="${esc(r.region)}">
                    <td class="cell-primary">${esc(r.region)}</td>
                    <td class="num">${num(r.demandQty)}</td>
                    <td class="num">${num(r.sentQty)}</td>
                    <td class="num" style="color:${r.balanceQty > 0 ? "var(--warn)" : "inherit"};font-weight:${r.balanceQty > 0 ? "700" : "400"}">${num(r.balanceQty)}</td>
                    <td class="num">${num(r.pendingLines)}</td>
                    <td>${progressBar(r.pct)}</td>
                  </tr>
                `).join("")}
                <tr class="row-total">
                  <td>GRAND TOTAL</td>
                  <td class="num">${num(kpi.totalDemandQty)}</td>
                  <td class="num">${num(kpi.totalDeliveredQty)}</td>
                  <td class="num">${num(kpi.totalRestQty)}</td>
                  <td class="num">${num(kpi.openDemands)}</td>
                  <td>${progressBar(kpi.fulfillmentPct)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">State-Wise Summary</h3>
              <span class="card-subtitle">${geo.stateRows.filter((s) => s.demandQty > 0).length} active states of ${geo.stateRows.length}</span>
            </div>
            <div class="card-actions">
              <label class="toggle-chip">
                <input type="checkbox" id="dash-state-active-only" ${ctx.ui.dashStateActiveOnly ? "checked" : ""}/>
                <span>Active only</span>
              </label>
            </div>
          </div>
          <div class="table-wrap table-scroll" style="max-height:360px">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Region</th>
                  <th>State</th>
                  <th class="num">Demand</th>
                  <th class="num">Sent</th>
                  <th class="num">Balance</th>
                  <th class="num">Lines</th>
                </tr>
              </thead>
              <tbody>
                ${geo.stateRows
                  .filter((s) => !ctx.ui.dashStateActiveOnly || s.demandQty > 0)
                  .map((s) => `
                  <tr class="${s.demandQty === 0 ? "row-muted" : ""}">
                    <td>${esc(s.region.replace(" Region", ""))}</td>
                    <td class="${s.demandQty > 0 ? "cell-primary" : ""}">${esc(s.state)}</td>
                    <td class="num">${num(s.demandQty)}</td>
                    <td class="num">${num(s.sentQty)}</td>
                    <td class="num">${num(s.balanceQty)}</td>
                    <td class="num">${num(s.pendingLines)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Division-Wise Pending & Delivery Tracker -->
      <div class="card" id="division-tracker-card">
        <div class="card-header">
          <div class="card-title-group">
            <h3 class="card-title">Division-Wise Pending & Delivery Tracker</h3>
            <span class="card-subtitle">Showing ${filteredDivs.length} of ${geo.divisionRows.length} mapped divisions</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-sm btn-secondary" data-export="divisions">${ICONS.download} Export CSV</button>
          </div>
        </div>
        <div class="toolbar">
          <input type="text" class="toolbar-input search" id="dash-div-search" placeholder="Search division, state or region..." value="${esc(ctx.ui.dashDivSearch || "")}" />
          <select class="toolbar-select" id="dash-div-region">
            <option value="ALL">All Regions</option>
            ${Object.keys(DBM.Store.state.masters.regions).map((r) => `<option value="${esc(r)}" ${divReg === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
          <select class="toolbar-select" id="dash-div-status">
            <option value="ALL" ${divFilter === "ALL" ? "selected" : ""}>All Statuses</option>
            <option value="ACTIVE" ${divFilter === "ACTIVE" ? "selected" : ""}>Active Demands Only</option>
            <option value="PENDING" ${divFilter === "PENDING" ? "selected" : ""}>Pending Balance Only</option>
            <option value="COMPLETED" ${divFilter === "COMPLETED" ? "selected" : ""}>Completed Only</option>
            <option value="NO DEMAND" ${divFilter === "NO DEMAND" ? "selected" : ""}>No Demand Only</option>
          </select>
          ${(divReg !== "ALL" || divFilter !== "ALL" || divSearch) ? `<button class="btn btn-sm btn-secondary" id="dash-div-clear">Reset Filters</button>` : ""}
        </div>
        <div class="table-wrap table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Region</th>
                <th>State</th>
                <th>Division</th>
                <th class="num">Demand Qty</th>
                <th class="num">Sent Qty</th>
                <th class="num">Balance Qty</th>
                <th class="num">Pending Lines</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filteredDivs.length === 0 ? `<tr><td colspan="8"><div class="empty-state"><h3>No matching divisions</h3><p>Try clearing your filter criteria.</p></div></td></tr>` :
                filteredDivs.map((dv) => `
                  <tr class="${dv.demandQty === 0 ? "row-muted" : ""}">
                    <td>${esc(dv.region)}</td>
                    <td>${esc(dv.state)}</td>
                    <td class="${dv.demandQty > 0 ? "cell-primary" : ""}">${esc(dv.division)}</td>
                    <td class="num">${num(dv.demandQty)}</td>
                    <td class="num">${num(dv.sentQty)}</td>
                    <td class="num" style="color:${dv.balanceQty > 0 ? "var(--warn)" : "inherit"}">${num(dv.balanceQty)}</td>
                    <td class="num">${num(dv.pendingLines)}</td>
                    <td>${statusBadge(dv.status)}</td>
                  </tr>
                `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    return {
      html,
      afterRender() {
        DBM.Charts.renderMonthlyCombo("dash-monthly-chart", monthly.months);
        DBM.Charts.renderHorizontalBars(
          "dash-region-chart",
          geo.regionRows.map((r) => ({ label: r.region.replace(" Region", ""), a: r.demandQty, b: r.sentQty })),
          "Demand Qty",
          "Sent Qty"
        );
      }
    };
  }

  /* =====================================================================
     2. DEMAND REGISTER VIEW
     ===================================================================== */
  function renderRegister(ctx) {
    const all = DBM.Analytics.getEnrichedDemands(ctx.year);
    const f = ctx.ui.regFilters || {};
    const search = (f.search || "").toLowerCase();

    const rows = all.filter((d) => {
      if (f.status && f.status !== "ALL") {
        if (f.status === "OPEN" && (d.status === "COMPLETED" || d.status === "CLOSED")) return false;
        else if (f.status === "OVERDUE" && !d.isOverdue) return false;
        else if (f.status === "MISSING_DATE" && d.missingDeliveryDateCount === 0) return false;
        else if (["PENDING", "PARTIAL", "COMPLETED", "CLOSED"].includes(f.status) && d.status !== f.status) return false;
      }
      if (f.region && f.region !== "ALL" && d.region !== f.region) return false;
      if (f.vendor && f.vendor !== "ALL" && d.vendor !== f.vendor) return false;
      if (f.itemType && f.itemType !== "ALL" && d.itemType !== f.itemType) return false;
      if (search) {
        const blob = [d.id, d.vendor, d.region, d.state, d.division, d.itemType, d.itemName, d.billingAddress, d.shippingAddress, d.phone, d.pan, d.remarks].join(" ").toLowerCase();
        if (!blob.includes(search)) return false;
      }
      return true;
    });

    const sumDem = rows.reduce((a, d) => a + d.demandQty, 0);
    const sumDel = rows.reduce((a, d) => a + d.deliveredQty, 0);
    const sumRest = rows.reduce((a, d) => a + d.restQty, 0);

    const vendors = Array.from(new Set([
      ...DBM.Store.state.masters.vendors.map((v) => v.name),
      ...all.map((d) => d.vendor).filter(Boolean)
    ]));

    const html = `
      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3 class="card-title">Donation Box Demand Register</h3>
            <span class="card-subtitle">Showing ${rows.length} of ${all.length} entries • Unlimited split deliveries supported per demand</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-sm btn-secondary" data-export="demands">${ICONS.download} CSV</button>
            <button class="btn btn-sm btn-secondary" data-export="excel">${ICONS.download} Full Excel</button>
            <button class="btn btn-sm btn-secondary" data-action="print-register">${ICONS.print} Print</button>
            ${DBM.API.can("createDemand") ? `<button class="btn btn-sm btn-primary" data-action="new-demand">${ICONS.plus} Add Demand</button>` : ""}
          </div>
        </div>

        <div class="toolbar">
          <input type="text" class="toolbar-input search" id="reg-search" placeholder="Search ID, vendor, division, item, PAN, phone..." value="${esc(f.search || "")}" />
          <select class="toolbar-select" id="reg-status">
            <option value="ALL">All Statuses</option>
            <option value="OPEN" ${f.status === "OPEN" ? "selected" : ""}>Open (Pending + Partial)</option>
            <option value="PENDING" ${f.status === "PENDING" ? "selected" : ""}>Pending</option>
            <option value="PARTIAL" ${f.status === "PARTIAL" ? "selected" : ""}>Partial</option>
            <option value="COMPLETED" ${f.status === "COMPLETED" ? "selected" : ""}>Completed</option>
            <option value="CLOSED" ${f.status === "CLOSED" ? "selected" : ""}>Closed</option>
            <option value="OVERDUE" ${f.status === "OVERDUE" ? "selected" : ""}>Overdue (&gt;${DBM.Store.state.settings.overdueDaysThreshold}d)</option>
            <option value="MISSING_DATE" ${f.status === "MISSING_DATE" ? "selected" : ""}>Missing Delivery Date</option>
          </select>
          <select class="toolbar-select" id="reg-region">
            <option value="ALL">All Regions</option>
            ${Object.keys(DBM.Store.state.masters.regions).map((r) => `<option value="${esc(r)}" ${f.region === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
          <select class="toolbar-select" id="reg-vendor">
            <option value="ALL">All Vendors</option>
            ${vendors.map((v) => `<option value="${esc(v)}" ${f.vendor === v ? "selected" : ""}>${esc(v)}</option>`).join("")}
          </select>
          <select class="toolbar-select" id="reg-itemtype">
            <option value="ALL">All Item Types</option>
            ${Object.keys(DBM.Store.state.masters.itemTypes).map((t) => `<option value="${esc(t)}" ${f.itemType === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID & Date</th>
                <th>Vendor</th>
                <th>Region / State / Division</th>
                <th>Item</th>
                <th>Bill & Delivery</th>
                <th class="num">Demand</th>
                <th class="num">Delivered</th>
                <th class="num">Rest</th>
                <th>Status / Aging</th>
                <th class="center">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="10"><div class="empty-state">${ICONS.box}<h3>No demands found</h3><p>Adjust filters or add a new demand order.</p><button class="btn btn-primary btn-sm" data-action="new-demand">${ICONS.plus} Add First Demand</button></div></td></tr>` :
                rows.map((d) => `
                  <tr class="${d.isOverdue ? "row-overdue" : ""}">
                    <td>
                      <div class="cell-primary" style="font-family:var(--mono);font-size:12px">${esc(d.id)}</div>
                      <div class="cell-sub">${fmtDate(d.demandDate)}</div>
                      ${d.priority === "Urgent" ? `<span class="badge badge-danger" style="margin-top:3px;font-size:9.5px;padding:1px 6px">URGENT</span>` : ""}
                    </td>
                    <td>
                      <div class="cell-primary">${esc(d.vendor || "—")}</div>
                      ${d.phone ? `<div class="cell-sub">📞 ${esc(d.phone)}</div>` : ""}
                      ${d.demandBy ? `<div class="cell-sub">Demand By: ${esc(d.demandBy)}</div>` : ""}
                      ${d.contactPerson ? `<div class="cell-sub">Contact: ${esc(d.contactPerson)}</div>` : ""}
                    </td>
                    <td>
                      <div class="cell-primary">${esc(d.division)}</div>
                      <div class="cell-sub">${esc(d.state)} • ${esc(d.region.replace(" Region", ""))}</div>
                    </td>
                    <td>
                      <div class="cell-primary">${esc(d.itemName)}</div>
                      <div class="cell-sub">${esc(d.itemType)}</div>
                    </td>
                    <td>
                      <div style="font-size:12px">
                        <span style="color:var(--text-muted)">Bill:</span> ${d.firstBillDate ? fmtDate(d.firstBillDate) : "—"}
                      </div>
                      <div style="font-size:12px;margin-top:2px">
                        <span style="color:var(--text-muted)">Del:</span>
                        ${d.missingDeliveryDateCount > 0
                          ? (DBM.API.can("delivery", d) && !d.locked
                              ? `<button class="btn btn-xs btn-secondary" style="border-color:var(--warn-border);background:var(--warn-bg);color:var(--warn)" data-action="delivery" data-id="${esc(d.id)}">+ Add Date</button>`
                              : `<span class="badge badge-warn" style="font-size:9.5px;padding:1px 6px">Date Pending</span>`)
                          : d.lastDeliveryDate
                            ? `${fmtDate(d.lastDeliveryDate)}${d.deliveries.length > 1 ? ` <span class="badge badge-primary" style="font-size:9.5px;padding:1px 5px">${d.deliveries.length} splits</span>` : ""}`
                            : "—"}
                      </div>
                      ${d.hasBill ? `<div style="font-size:11px;margin-top:3px"><span class="badge badge-success" style="font-size:9.5px;padding:1px 5px">📎 Bill attached</span></div>` : ""}
                    </td>
                    <td class="num" style="font-weight:700">${num(d.demandQty)}</td>
                    <td class="num" style="color:var(--success);font-weight:700">${num(d.deliveredQty)}</td>
                    <td class="num" style="color:${d.restQty > 0 ? "var(--warn)" : "var(--text-muted)"};font-weight:${d.restQty > 0 ? "700" : "500"}">${num(d.restQty)}</td>
                    <td>
                      ${statusBadge(d.status)}${lockBadge(d)}${approvalBadge(d)}${d.closeRemark ? `<div class="cell-sub" style="margin-top:4px;color:#64748b">Close Remark: ${esc(d.closeRemark)}</div>` : ""}${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text ? `<div class="cell-sub" style="margin-top:4px;color:#0f766e">Viewer Remark: ${esc(((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text)}</div>` : ""}${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].adminReply ? `<div class="cell-sub" style="margin-top:4px;color:#1d4ed8">Admin Reply: ${esc(((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].adminReply)}</div>` : ""}${Array.isArray(d.closeItems) && d.closeItems.length ? `<div class="cell-sub" style="margin-top:4px;color:#475569">Close Items: ${esc(d.closeItems.map((x)=>esc(x.itemName)+" ("+num(x.closeQty)+")").join(", "))}</div>` : ""}
                      <div class="cell-sub" style="margin-top:3px">
                        ${(d.status === "COMPLETED" || d.status === "CLOSED")
                          ? (d.turnaroundDays !== null ? `Done in ${d.turnaroundDays}d` : "Completed")
                          : (d.isOverdue ? `<span style="color:var(--danger);font-weight:700">${d.agingDays}d overdue</span>` : `${d.agingDays ?? 0}d open`)}
                      </div>
                    </td>
                    <td class="center">${rowActions(d)}</td>
                  </tr>
                `).join("")}
            </tbody>
            ${rows.length > 0 ? `
              <tfoot>
                <tr>
                  <td colspan="5">FILTERED TOTAL (${rows.length} record${rows.length === 1 ? "" : "s"})</td>
                  <td class="num">${num(sumDem)}</td>
                  <td class="num">${num(sumDel)}</td>
                  <td class="num">${num(sumRest)}</td>
                  <td colspan="2">${progressBar(sumDem > 0 ? Math.round((sumDel / sumDem) * 100) : 0)}</td>
                </tr>
              </tfoot>
            ` : ""}
          </table>
        </div>
      </div>
    `;

    return { html };
  }

  /* =====================================================================
     3. PENDING DISPATCH VIEW
     ===================================================================== */
  function renderDispatch(ctx) {
    const all = DBM.Analytics.getEnrichedDemands(ctx.year);
    const showAll = !!ctx.ui.dispShowAll;
    const groupBy = ctx.ui.dispGroupBy || "NONE";
    const list = showAll ? all : all.filter((d) => (d.status !== "COMPLETED" && d.status !== "CLOSED"));

    const sumDem = list.reduce((a, d) => a + d.demandQty, 0);
    const sumDel = list.reduce((a, d) => a + d.deliveredQty, 0);
    const sumRest = list.reduce((a, d) => a + d.restQty, 0);

    function renderRows(items) {
      return items.map((d) => {
        const itemDetails = (Array.isArray(d.items) && d.items.length)
          ? d.items
          : [{ itemType: d.itemType, itemName: d.itemName, demandQty: d.demandQty }];
        const itemHtml = itemDetails.map((item) =>
          `<div class="cell-primary">${esc(item.itemName || "—")} × ${num(item.demandQty)}</div><div class="cell-sub">${esc(item.itemType || "—")}</div>`
        ).join("");
        return `
        <tr class="${d.isOverdue ? "row-overdue" : ""}">
          <td>
            <div class="cell-primary">${esc(d.vendor || "Unassigned")}</div>
            <div class="cell-sub" style="font-family:var(--mono)">${esc(d.id)}</div>
            ${d.demandBy ? `<div class="cell-sub">Demand By: ${esc(d.demandBy)}</div>` : ""}
            ${d.contactPerson ? `<div class="cell-sub">Contact: ${esc(d.contactPerson)}</div>` : ""}
          </td>
          <td>${esc(d.region.replace(" Region", ""))}</td>
          <td>
            <div class="cell-primary">${esc(d.division)}</div>
            <div class="cell-sub">${esc(d.state)}</div>
          </td>
          <td>
            <div>${fmtDate(d.demandDate)}</div>
            <div class="cell-sub">${(d.status === "COMPLETED" || d.status === "CLOSED") ? "Cleared" : d.isOverdue ? `<span style="color:var(--danger);font-weight:700">${d.agingDays}d overdue</span>` : `${d.agingDays ?? 0}d aging`}</div>
          </td>
          <td>${itemHtml}</td>
          <td class="num">${num(d.demandQty)}</td>
          <td class="num">${num(d.deliveredQty)}</td>
          <td class="num" style="font-weight:800;color:${d.restQty > 0 ? "var(--warn)" : "var(--success)"}">${num(d.restQty)}</td>
          <td>${statusBadge(d.status)}${lockBadge(d)}${d.closeRemark ? `<div class="cell-sub" style="margin-top:4px;color:#64748b">Close Remark: ${esc(d.closeRemark)}</div>` : ""}${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text ? `<div class="cell-sub" style="margin-top:4px;color:#0f766e">Viewer Remark: ${esc(((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text)}</div>` : ""}${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].adminReply ? `<div class="cell-sub" style="margin-top:4px;color:#1d4ed8">Admin Reply: ${esc(((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].adminReply)}</div>` : ""}${Array.isArray(d.closeItems) && d.closeItems.length ? `<div class="cell-sub" style="margin-top:4px;color:#475569">Close Items: ${esc(d.closeItems.map((x)=>esc(x.itemName)+" ("+num(x.closeQty)+")").join(", "))}</div>` : ""}</td>
          <td class="center">
            <div class="cell-actions">
              ${DBM.API.can("delivery", d) && !d.locked ? `<button class="btn btn-xs btn-primary" data-action="delivery" data-id="${esc(d.id)}">Dispatch</button>` : ""}
              ${DBM.API.can("delivery", d) && !d.locked && d.deliveredQty > 0 ? `<button class="btn btn-xs btn-secondary" data-action="lock" data-id="${esc(d.id)}" title="Lock demand — edit band">🔒 Lock</button>` : ""}
              ${DBM.API.role() === "admin" && d.locked ? `<button class="btn btn-xs btn-secondary" data-action="unlock" data-id="${esc(d.id)}" title="Unlock (Admin only)">🔓 Unlock</button>` : ""}
              <button class="action-icon" data-action="whatsapp" data-id="${esc(d.id)}" title="WhatsApp Summary">${ICONS.whatsapp}</button>
              <button class="action-icon" data-action="challan" data-id="${esc(d.id)}" title="Print Challan">${ICONS.print}</button>
            </div>
          </td>
        </tr>
      `;
      }).join("");
    }

    let bodyHtml = "";
    if (list.length === 0) {
      bodyHtml = `
        <div class="empty-state">
          <div style="color:var(--success)">${ICONS.check}</div>
          <h3>All Dispatches Cleared!</h3>
          <p>There are currently no pending or partial orders waiting to be sent.</p>
          <button class="btn btn-sm btn-secondary" id="disp-toggle-empty">Show Completed Orders</button>
        </div>
      `;
    } else if (groupBy === "NONE") {
      bodyHtml = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vendor / ID</th>
                <th>Region</th>
                <th>Division</th>
                <th>Demand Date</th>
                <th>Item</th>
                <th class="num">Demand</th>
                <th class="num">Sent</th>
                <th class="num">Rest Qty</th>
                <th>Status</th>
                <th class="center">Action</th>
              </tr>
            </thead>
            <tbody>${renderRows(list)}</tbody>
            <tfoot>
              <tr>
                <td colspan="5">TOTAL (${list.length} lines)</td>
                <td class="num">${num(sumDem)}</td>
                <td class="num">${num(sumDel)}</td>
                <td class="num">${num(sumRest)}</td>
                <td colspan="2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
    } else {
      const groups = {};
      list.forEach((d) => {
        const key = groupBy === "VENDOR" ? (d.vendor || "Unassigned") : (d.region || "Unknown");
        if (!groups[key]) groups[key] = [];
        groups[key].push(d);
      });
      bodyHtml = `<div class="card-body">` + Object.entries(groups).map(([gName, items]) => {
        const gRest = items.reduce((a, d) => a + d.restQty, 0);
        return `
          <div class="cat-group">
            <div class="cat-group-head" style="cursor:default">
              <div class="cat-group-head-left">${esc(gName)} <span class="badge badge-neutral">${items.length} line(s)</span></div>
              <div class="cat-group-head-right">
                <span>Rest: <strong style="color:${gRest > 0 ? "var(--warn)" : "var(--success)"}">${num(gRest)}</strong></span>
                ${groupBy === "VENDOR" ? `<button class="btn btn-xs btn-whatsapp" data-action="vendor-whatsapp" data-vendor="${esc(gName)}">${ICONS.whatsapp} WhatsApp List</button>` : ""}
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Vendor / ID</th><th>Region</th><th>Division</th><th>Demand Date</th><th>Item</th>
                    <th class="num">Demand</th><th class="num">Sent</th><th class="num">Rest</th><th>Status</th><th class="center">Action</th>
                  </tr>
                </thead>
                <tbody>${renderRows(items)}</tbody>
              </table>
            </div>
          </div>
        `;
      }).join("") + `</div>`;
    }

    return {
      html: `
        <div class="grid grid-4">
          <div class="kpi-card accent-amber">
            <div class="kpi-top"><span class="kpi-label">Pending Lines</span><div class="kpi-icon">${ICONS.truck}</div></div>
            <div class="kpi-value">${num(all.filter((d) => (d.status !== "COMPLETED" && d.status !== "CLOSED")).length)}</div>
            <div class="kpi-meta">${all.filter((d) => d.isOverdue).length} overdue (&gt;${DBM.Store.state.settings.overdueDaysThreshold}d)</div>
          </div>
          <div class="kpi-card accent-teal">
            <div class="kpi-top"><span class="kpi-label">Pending Qty To Send</span><div class="kpi-icon">${ICONS.box}</div></div>
            <div class="kpi-value">${num(all.reduce((a, d) => a + d.restQty, 0))}</div>
            <div class="kpi-meta">Remaining across open demands</div>
          </div>
          <div class="kpi-card accent-green">
            <div class="kpi-top"><span class="kpi-label">Completed / Closed</span><div class="kpi-icon">${ICONS.check}</div></div>
            <div class="kpi-value">${num(all.filter((d) => (d.status === "COMPLETED" || d.status === "CLOSED")).length)}</div>
            <div class="kpi-meta">Completed: ${num(all.filter((d)=>d.status==="COMPLETED").length)} ? Closed: ${num(all.filter((d)=>d.status==="CLOSED").length)}</div>
          </div>
          <div class="kpi-card accent-amber">
            <div class="kpi-top"><span class="kpi-label">Total Closed (${year})</span><div class="kpi-icon">${ICONS.clock}</div></div>
            <div class="kpi-value">${num(report.yearTotal.closeQty)}</div>
            <div class="kpi-meta">Manual close quantity</div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Current Pending Dispatch | Handover List</h3>
              <span class="card-subtitle">Prepare vendor dispatch sheets & WhatsApp follow-ups</span>
            </div>
            <div class="card-actions">
              <label class="toggle-chip">
                <input type="checkbox" id="disp-show-all" ${showAll ? "checked" : ""}/>
                <span>Include Completed</span>
              </label>
              <select class="toolbar-select" id="disp-group-by">
                <option value="NONE" ${groupBy === "NONE" ? "selected" : ""}>Flat List</option>
                <option value="VENDOR" ${groupBy === "VENDOR" ? "selected" : ""}>Group by Vendor</option>
                <option value="REGION" ${groupBy === "REGION" ? "selected" : ""}>Group by Region</option>
              </select>
              <button class="btn btn-sm btn-secondary" data-export="pending">${ICONS.download} Export CSV</button>
              <button class="btn btn-sm btn-secondary" data-action="print-pending">${ICONS.print} Print Handover</button>
            </div>
          </div>
          ${bodyHtml}
        </div>
      `
    };
  }

  /* =====================================================================
     4. MONTH-WISE REPORT VIEW
     ===================================================================== */
  function renderMonthly(ctx) {
    const year = ctx.year === "ALL" ? 2026 : Number(ctx.year) || 2026;
    const mode = DBM.Store.state.settings.monthlyMode || "smart";
    const report = DBM.Analytics.getMonthlyReport(year, mode);
    const tab = ctx.ui.monthlyTab || "summary";
    const hideZero = ctx.ui.monthlyHideZero !== false;
    const mFilter = ctx.ui.monthlyMonthFilter || "ALL";
    const typeFilter = ctx.ui.monthlyTypeFilter || "ALL";
    const regFilter = ctx.ui.monthlyRegFilter || "ALL";

    let tabContent = "";

    if (tab === "summary") {
      tabContent = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title"><span class="section-num">01</span> MONTH-WISE SUMMARY | JANUARY–DECEMBER ${year}</h3>
              <span class="card-subtitle">Demand, Delivery, Month-End Pending Balance & Status</span>
            </div>
            <button class="btn btn-sm btn-secondary" data-export="monthly">${ICONS.download} Export CSV</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th class="num">Demand Qty</th>
                  <th class="num">Delivery Qty</th>
                  <th class="num">Close Qty</th>
                  <th class="num">Rest at Month End</th>
                  <th class="num">Pending Lines</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${report.months.map((m) => `
                  <tr class="${m.demandQty === 0 && m.deliveryQty === 0 && m.restAtEnd === 0 ? "row-muted" : ""}">
                    <td class="cell-primary">${esc(m.fullLabel)} ${m.fallbackUsed ? `<span class="badge badge-info" style="font-size:9.5px;padding:1px 5px" title="Used Bill/Demand date fallback because Delivery Date was blank">Bill Date</span>` : ""}</td>
                    <td class="num">${num(m.demandQty)}</td>
                    <td class="num" style="color:${m.deliveryQty > 0 ? "var(--success)" : "inherit"}">${num(m.deliveryQty)}</td>
                    <td class="num" style="color:${m.closeQty > 0 ? "var(--warn)" : "inherit"}">${num(m.closeQty)}</td>
                    <td class="num" style="color:${m.restAtEnd > 0 ? "var(--warn)" : "inherit"};font-weight:${m.restAtEnd > 0 ? "700" : "400"}">${num(m.restAtEnd)}</td>
                    <td class="num">${num(m.pendingLines)}</td>
                    <td>${statusBadge(m.status)}</td>
                  </tr>
                `).join("")}
                <tr class="row-total">
                  <td>YEAR TOTAL</td>
                  <td class="num">${num(report.yearTotal.demandQty)}</td>
                  <td class="num">${num(report.yearTotal.deliveryQty)}</td>
                  <td class="num">${num(report.yearTotal.closeQty)}</td>
                  <td class="num">${num(report.yearTotal.restAtEnd)}</td>
                  <td class="num">${num(report.yearTotal.closingPendingLines)} <span style="font-weight:500;font-size:11px">(closing)</span></td>
                  <td>${statusBadge(report.yearTotal.status)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "itemtype") {
      const filtered = report.itemTypeMonthly.filter((r) => {
        if (mFilter !== "ALL" && r.monthKey !== mFilter) return false;
        if (typeFilter !== "ALL" && r.itemType !== typeFilter) return false;
        if (hideZero && r.demandQty === 0 && r.deliveryQty === 0 && r.restAtEnd === 0) return false;
        return true;
      });
      tabContent = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title"><span class="section-num">02</span> ITEM-WISE MONTHLY HANDOVER REPORT</h3>
              <span class="card-subtitle">Showing ${filtered.length} rows</span>
            </div>
          </div>
          <div class="toolbar">
            <select class="toolbar-select" id="mon-month-filter">
              <option value="ALL">All Months</option>
              ${report.months.map((m) => `<option value="${m.monthKey}" ${mFilter === m.monthKey ? "selected" : ""}>${m.fullLabel}</option>`).join("")}
            </select>
            <select class="toolbar-select" id="mon-type-filter">
              <option value="ALL">All Item Types</option>
              ${Object.keys(DBM.Store.state.masters.itemTypes).map((t) => `<option value="${esc(t)}" ${typeFilter === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
            </select>
            <label class="toggle-chip"><input type="checkbox" id="mon-hide-zero" ${hideZero ? "checked" : ""}/><span>Hide zero rows</span></label>
          </div>
          <div class="table-wrap table-scroll">
            <table class="data-table">
              <thead><tr><th>Month</th><th>Items Type</th><th class="num">Demand Qty</th><th class="num">Delivery Qty</th><th class="num">Close Qty</th><th class="num">Rest at Month End</th><th class="num">Pending Lines</th></tr></thead>
              <tbody>
                ${filtered.length === 0 ? `<tr><td colspan="7"><div class="empty-state"><p>No non-zero records for selected filters.</p></div></td></tr>` :
                  filtered.map((r) => `
                    <tr>
                      <td>${esc(r.monthLabel)}</td>
                      <td class="cell-primary">${esc(r.itemType)}</td>
                      <td class="num">${num(r.demandQty)}</td>
                      <td class="num">${num(r.deliveryQty)}</td>
                      <td class="num">${num(r.closeQty)}</td>
                      <td class="num" style="color:${r.restAtEnd > 0 ? "var(--warn)" : "inherit"}">${num(r.restAtEnd)}</td>
                      <td class="num">${num(r.pendingLines)}</td>
                    </tr>
                  `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "itemname") {
      const filtered = report.itemNameMonthly.filter((r) => {
        if (mFilter !== "ALL" && r.monthKey !== mFilter) return false;
        if (typeFilter !== "ALL" && r.itemType !== typeFilter) return false;
        if (hideZero && r.demandQty === 0 && r.deliveryQty === 0 && r.restAtEnd === 0) return false;
        return true;
      });
      tabContent = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title"><span class="section-num">03</span> MONTH-WISE ITEM NAME DETAILS</h3>
              <span class="card-subtitle">Showing ${filtered.length} rows (${hideZero ? "zeros hidden" : "all 300 rows"})</span>
            </div>
          </div>
          <div class="toolbar">
            <select class="toolbar-select" id="mon-month-filter">
              <option value="ALL">All Months</option>
              ${report.months.map((m) => `<option value="${m.monthKey}" ${mFilter === m.monthKey ? "selected" : ""}>${m.fullLabel}</option>`).join("")}
            </select>
            <select class="toolbar-select" id="mon-type-filter">
              <option value="ALL">All Item Types</option>
              ${Object.keys(DBM.Store.state.masters.itemTypes).map((t) => `<option value="${esc(t)}" ${typeFilter === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
            </select>
            <label class="toggle-chip"><input type="checkbox" id="mon-hide-zero" ${hideZero ? "checked" : ""}/><span>Hide zero rows</span></label>
          </div>
          <div class="table-wrap table-scroll">
            <table class="data-table">
              <thead><tr><th>Month</th><th>Items Type</th><th>Items Name</th><th class="num">Demand Qty</th><th class="num">Delivery Qty</th><th class="num">Close Qty</th><th class="num">Balance at Month End</th></tr></thead>
              <tbody>
                ${filtered.length === 0 ? `<tr><td colspan="7"><div class="empty-state"><p>No non-zero records for selected filters.</p></div></td></tr>` :
                  filtered.map((r) => `
                    <tr>
                      <td>${esc(r.monthLabel)}</td>
                      <td>${esc(r.itemType)}</td>
                      <td class="cell-primary">${esc(r.itemName)}</td>
                      <td class="num">${num(r.demandQty)}</td>
                      <td class="num">${num(r.deliveryQty)}</td>
                      <td class="num">${num(r.closeQty)}</td>
                      <td class="num" style="color:${r.restAtEnd > 0 ? "var(--warn)" : "inherit"}">${num(r.restAtEnd)}</td>
                    </tr>
                  `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "region") {
      const filtered = report.regionMonthly.filter((r) => {
        if (mFilter !== "ALL" && r.monthKey !== mFilter) return false;
        if (regFilter !== "ALL" && r.region !== regFilter) return false;
        if (hideZero && r.demandQty === 0 && r.deliveryQty === 0 && r.restAtEnd === 0) return false;
        return true;
      });
      tabContent = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title"><span class="section-num">04</span> MONTH-WISE REGION SUMMARY</h3>
              <span class="card-subtitle">Showing ${filtered.length} rows</span>
            </div>
          </div>
          <div class="toolbar">
            <select class="toolbar-select" id="mon-month-filter">
              <option value="ALL">All Months</option>
              ${report.months.map((m) => `<option value="${m.monthKey}" ${mFilter === m.monthKey ? "selected" : ""}>${m.fullLabel}</option>`).join("")}
            </select>
            <select class="toolbar-select" id="mon-reg-filter">
              <option value="ALL">All Regions</option>
              ${Object.keys(DBM.Store.state.masters.regions).map((rg) => `<option value="${esc(rg)}" ${regFilter === rg ? "selected" : ""}>${esc(rg)}</option>`).join("")}
            </select>
            <label class="toggle-chip"><input type="checkbox" id="mon-hide-zero" ${hideZero ? "checked" : ""}/><span>Hide zero rows</span></label>
          </div>
          <div class="table-wrap table-scroll">
            <table class="data-table">
              <thead><tr><th>Month</th><th>Region</th><th class="num">Demand Qty</th><th class="num">Delivery Qty</th><th class="num">Close Qty</th><th class="num">Balance at Month End</th><th class="num">Pending Lines</th></tr></thead>
              <tbody>
                ${filtered.length === 0 ? `<tr><td colspan="7"><div class="empty-state"><p>No non-zero records for selected filters.</p></div></td></tr>` :
                  filtered.map((r) => `
                    <tr>
                      <td>${esc(r.monthLabel)}</td>
                      <td class="cell-primary">${esc(r.region)}</td>
                      <td class="num">${num(r.demandQty)}</td>
                      <td class="num">${num(r.deliveryQty)}</td>
                      <td class="num">${num(r.closeQty)}</td>
                      <td class="num" style="color:${r.restAtEnd > 0 ? "var(--warn)" : "inherit"}">${num(r.restAtEnd)}</td>
                      <td class="num">${num(r.pendingLines)}</td>
                    </tr>
                  `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return {
      html: `
        <div class="grid grid-3">
          <div class="kpi-card accent-teal">
            <div class="kpi-top"><span class="kpi-label">Total Demand (${year})</span><div class="kpi-icon">${ICONS.box}</div></div>
            <div class="kpi-value">${num(report.yearTotal.demandQty)}</div>
            <div class="kpi-meta">Opening balance: ${num(report.openingBeforeYear)}</div>
          </div>
          <div class="kpi-card accent-green">
            <div class="kpi-top"><span class="kpi-label">Total Delivery (${year})</span><div class="kpi-icon">${ICONS.check}</div></div>
            <div class="kpi-value">${num(report.yearTotal.deliveryQty)}</div>
            <div class="kpi-meta">Mode: ${mode === "smart" ? "Smart Date Fallback" : "Strict Delivery Date"}</div>
          </div>
          <div class="kpi-card ${report.yearTotal.restAtEnd > 0 ? "accent-amber" : "accent-teal"}">
            <div class="kpi-top"><span class="kpi-label">Year-End Rest Qty</span><div class="kpi-icon">${ICONS.clock}</div></div>
            <div class="kpi-value">${num(report.yearTotal.restAtEnd)}</div>
            <div class="kpi-meta">${statusBadge(report.yearTotal.status)}</div>
          </div>
        </div>

        <div class="alert-bar info">
          ${ICONS.info}
          <div class="alert-bar-content">
            <strong>Date Allocation Mode:</strong>
            ${mode === "smart"
              ? "<strong>Smart Mode</strong> uses actual Delivery Date, and automatically falls back to Bill Date / Demand Date for old imported records missing a Delivery Date."
              : "<strong>Strict Mode</strong> matches the original Excel formula — deliveries only count in a month after an explicit Delivery Date is added."}
          </div>
          <select class="toolbar-select" id="monthly-mode-select" style="font-weight:600">
            <option value="smart" ${mode === "smart" ? "selected" : ""}>Smart Mode (Recommended)</option>
            <option value="strict" ${mode === "strict" ? "selected" : ""}>Strict Mode (Excel Exact)</option>
          </select>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Monthly Demand • Delivery • Rest Balance (${year})</h3>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container" id="monthly-page-chart"></div>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div class="tabs">
            <button class="tab-btn ${tab === "summary" ? "active" : ""}" data-monthly-tab="summary">01 Month Summary</button>
            <button class="tab-btn ${tab === "itemtype" ? "active" : ""}" data-monthly-tab="itemtype">02 Item Type Handover</button>
            <button class="tab-btn ${tab === "itemname" ? "active" : ""}" data-monthly-tab="itemname">03 Item Name Details</button>
            <button class="tab-btn ${tab === "region" ? "active" : ""}" data-monthly-tab="region">04 Region Summary</button>
          </div>
        </div>

        ${tabContent}
      `,
      afterRender() {
        DBM.Charts.renderMonthlyCombo("monthly-page-chart", report.months);
      }
    };
  }

  /* =====================================================================
     5. BOX DETAILS (U / M / S / K) VIEW
     ===================================================================== */
  function renderBoxes(ctx) {
    const demands = DBM.Analytics.getEnrichedDemands(ctx.year);
    const box = DBM.Analytics.getBoxMatrix(demands);
    const colors = ["#0f766e", "#2563eb", "#d97706", "#7c3aed"];

    return {
      html: `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">BOX Demand • Delivery • Rest Matrix</h3>
              <span class="card-subtitle">Only records where Items Type = BOX • U = Umoomi | M = Mini | S = Small | K = Khusoosi</span>
            </div>
          </div>
          <div class="card-body">
            <div class="matrix-card">
              ${box.types.map((t, i) => `
                <div class="box-stat">
                  <div class="box-stat-head">
                    <span class="box-code" style="background:${colors[i]}">${t.code}</span>
                    <span>${esc(t.name)}</span>
                  </div>
                  ${progressBar(t.pct)}
                  <div class="box-stat-nums">
                    <div><span>Demand</span><strong>${num(t.demand)}</strong></div>
                    <div><span>Sent</span><strong style="color:var(--success)">${num(t.delivery)}</strong></div>
                    <div><span>Closed</span><strong style="color:var(--warn)">${num(t.closed)}</strong></div>
                    <div><span>Rest</span><strong style="color:${t.rest > 0 ? "var(--warn)" : "inherit"}">${num(t.rest)}</strong></div>
                  </div>
                </div>
              `).join("")}
              <div class="box-stat total">
                <div class="box-stat-head">
                  <span class="box-code">∑</span>
                  <span>ALL BOX TOTAL</span>
                </div>
                ${progressBar(box.total.pct)}
                <div class="box-stat-nums">
                  <div><span>Demand</span><strong>${num(box.total.demand)}</strong></div>
                  <div><span>Sent</span><strong style="color:var(--success)">${num(box.total.delivery)}</strong></div>
                  <div><span>Closed</span><strong style="color:var(--warn)">${num(box.total.closed)}</strong></div>
                  <div><span>Rest</span><strong style="color:${box.total.rest > 0 ? "var(--warn)" : "inherit"}">${num(box.total.rest)}</strong></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-1-1">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Demand Share by BOX Type</h3></div>
            <div class="card-body" id="box-donut-chart"></div>
          </div>
          <div class="card">
            <div class="card-header"><h3 class="card-title">Matrix Summary Table</h3></div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>BOX</th><th class="num">U (Umoomi)</th><th class="num">M (Mini)</th><th class="num">S (Small)</th><th class="num">K (Khusoosi)</th><th class="num">TOTAL</th></tr>
                </thead>
                <tbody>
                  <tr><td class="cell-primary">DEMAND</td>${box.types.map((t) => `<td class="num">${num(t.demand)}</td>`).join("")}<td class="num" style="font-weight:800">${num(box.total.demand)}</td></tr>
                  <tr><td class="cell-primary" style="color:var(--success)">DELIVERY</td>${box.types.map((t) => `<td class="num">${num(t.delivery)}</td>`).join("")}<td class="num" style="font-weight:800;color:var(--success)">${num(box.total.delivery)}</td></tr>
                  <tr><td class="cell-primary" style="color:var(--warn)">CLOSED</td>${box.types.map((t) => `<td class="num">${num(t.closed)}</td>`).join("")}<td class="num" style="font-weight:800;color:var(--warn)">${num(box.total.closed)}</td></tr>
                  <tr class="row-total"><td>REST</td>${box.types.map((t) => `<td class="num">${num(t.rest)}</td>`).join("")}<td class="num">${num(box.total.rest)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">BOX Demand Records</h3>
              <span class="card-subtitle">${box.records.length} record(s)</span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Vendor / ID</th><th>Region</th><th>Division</th><th>Demand Date</th><th>Box Type</th><th class="num">Demand Qty</th><th class="num">Delivery Qty</th><th class="num">Closed Qty</th><th class="num">Rest Qty</th><th>Status</th><th class="center">Actions</th></tr>
              </thead>
              <tbody>
                ${box.records.length === 0 ? `<tr><td colspan="11"><div class="empty-state"><p>No BOX demands found.</p></div></td></tr>` :
                  box.records.map((d) => `
                    <tr>
                      <td><div class="cell-primary">${esc(d.vendor)}</div><div class="cell-sub" style="font-family:var(--mono)">${esc(d.id)}</div></td>
                      <td>${esc(d.region.replace(" Region", ""))}</td>
                      <td><div class="cell-primary">${esc(d.division)}</div><div class="cell-sub">${esc(d.state)}</div></td>
                      <td>${fmtDate(d.demandDate)}</td>
                      <td class="cell-primary">${esc(d.itemName)}</td>
                      <td class="num">${num(d.demandQty)}</td>
                      <td class="num" style="color:var(--success)">${num(d.deliveredQty)}</td>
                      <td class="num" style="color:var(--warn)">${num(d.closeQtyTotal)}</td>
                      <td class="num" style="color:${d.restQty > 0 ? "var(--warn)" : "inherit"}">${num(d.restQty)}</td>
                      <td>${statusBadge(d.status)}${lockBadge(d)}${d.closeRemark ? `<div class="cell-sub" style="margin-top:4px;color:#64748b">Close Remark: ${esc(d.closeRemark)}</div>` : ""}${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text ? `<div class="cell-sub" style="margin-top:4px;color:#0f766e">Viewer Remark: ${esc(((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].text)}</div>` : ""}${((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id] && ((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].adminReply ? `<div class="cell-sub" style="margin-top:4px;color:#1d4ed8">Admin Reply: ${esc(((DBM.Store.state && DBM.Store.state.viewerRemarks)||{})[d.id].adminReply)}</div>` : ""}${Array.isArray(d.closeItems) && d.closeItems.length ? `<div class="cell-sub" style="margin-top:4px;color:#475569">Close Items: ${esc(d.closeItems.map((x)=>esc(x.itemName)+" ("+num(x.closeQty)+")").join(", "))}</div>` : ""}</td>
                      <td class="center">${rowActions(d)}</td>
                    </tr>
                  `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `,
      afterRender() {
        DBM.Charts.renderDonut(
          "box-donut-chart",
          box.types.map((t, i) => ({ label: t.name, value: t.demand, color: colors[i] })),
          "Total BOX",
          num(box.total.demand)
        );
      }
    };
  }

  /* =====================================================================
     6. ALL ITEMS SUMMARY VIEW
     ===================================================================== */
  function renderItems(ctx) {
    const demands = DBM.Analytics.getEnrichedDemands(ctx.year);
    const summary = DBM.Analytics.getAllItemsSummary(demands);
    const f = (ctx.ui && ctx.ui.itemsFilters) ? ctx.ui.itemsFilters : { q:"", type:"ALL", status:"ALL" };
    const q = String(f.q || "").trim().toLowerCase();
    const typeFilter = f.type || "ALL";
    const statusFilter = f.status || "ALL";
    const filteredCategories = summary.categories.map((c) => {
      if (typeFilter !== "ALL" && c.itemType !== typeFilter) return null;
      const items = c.items.filter((it) => {
        const hay = (it.itemName + " " + it.itemType + " " + it.status).toLowerCase();
        if (q && !hay.includes(q)) return false;
        if (statusFilter !== "ALL" && String(it.status).toLowerCase() !== statusFilter.toLowerCase()) return false;
        return true;
      });
      if (!items.length) return null;
      const demandQty = items.reduce((a,it)=>a+it.demandQty,0);
      const deliveryQty = items.reduce((a,it)=>a+it.deliveryQty,0);
      const closedQty = items.reduce((a,it)=>a+it.closedQty,0);
      const restQty = items.reduce((a,it)=>a+it.restQty,0);
      return Object.assign({}, c, {
        items,
        itemCount: items.length,
        demandQty,
        deliveryQty,
        closedQty,
        restQty,
        pct: demandQty > 0 ? Math.round((deliveryQty / demandQty) * 100) : 0
      });
    }).filter(Boolean);
    const displaySummary = {
      categories: filteredCategories,
      grandTotal: {
        demandQty: filteredCategories.reduce((a,c)=>a+c.demandQty,0),
        deliveryQty: filteredCategories.reduce((a,c)=>a+c.deliveryQty,0),
        closedQty: filteredCategories.reduce((a,c)=>a+c.closedQty,0),
        restQty: filteredCategories.reduce((a,c)=>a+c.restQty,0),
        itemCount: filteredCategories.reduce((a,c)=>a+c.items.length,0),
        activeItemCount: filteredCategories.reduce((a,c)=>a+c.items.filter(it=>it.demandQty>0).length,0),
        pct: (()=>{ const d=filteredCategories.reduce((a,c)=>a+c.demandQty,0); const s=filteredCategories.reduce((a,c)=>a+c.deliveryQty,0); return d>0?Math.round((s/d)*100):0; })()
      }
    };

    return {
      html: `
        <div class="card" style="margin-bottom:12px">
          <div class="card-body" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
            <div class="form-field" style="min-width:220px;flex:1">
              <label>?? Search Item</label>
              <input id="items-q" class="form-input" type="text" placeholder="Search item name..." value="${esc(f.q || '')}" />
            </div>
            <div class="form-field" style="min-width:180px">
              <label>Item Type</label>
              <select id="items-type" class="form-select">
                <option value="ALL" ${typeFilter==='ALL'?'selected':''}>All Types</option>
                ${summary.categories.map((c)=>`<option value="${esc(c.itemType)}" ${typeFilter===c.itemType?'selected':''}>${esc(c.itemType)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field" style="min-width:170px">
              <label>Status</label>
              <select id="items-status" class="form-select">
                <option value="ALL" ${statusFilter==='ALL'?'selected':''}>All Status</option>
                <option value="Pending" ${statusFilter==='Pending'?'selected':''}>Pending</option>
                <option value="Partial" ${statusFilter==='Partial'?'selected':''}>Partial</option>
                <option value="Completed" ${statusFilter==='Completed'?'selected':''}>Completed</option>
                <option value="Closed" ${statusFilter==='Closed'?'selected':''}>Closed</option>
                <option value="No Demand" ${statusFilter==='No Demand'?'selected':''}>No Demand</option>
              </select>
            </div>
            <div style="font-size:12px;color:var(--text-muted);padding-bottom:8px">Showing ${filteredCategories.reduce((a,c)=>a+c.items.length,0)} items</div>
          </div>
        </div>
        <div class="grid grid-5">
          <div class="kpi-card accent-teal"><div class="kpi-top"><span class="kpi-label">Total Demand Qty</span><div class="kpi-icon">${ICONS.box}</div></div><div class="kpi-value">${num(displaySummary.grandTotal.demandQty)}</div></div>
          <div class="kpi-card accent-green"><div class="kpi-top"><span class="kpi-label">Total Delivery Qty</span><div class="kpi-icon">${ICONS.check}</div></div><div class="kpi-value">${num(displaySummary.grandTotal.deliveryQty)}</div></div>
          <div class="kpi-card accent-amber"><div class="kpi-top"><span class="kpi-label">Total Closed Qty</span><div class="kpi-icon">${ICONS.clock}</div></div><div class="kpi-value">${num(displaySummary.grandTotal.closedQty)}</div></div>
          <div class="kpi-card accent-amber"><div class="kpi-top"><span class="kpi-label">Total Rest Qty</span><div class="kpi-icon">${ICONS.clock}</div></div><div class="kpi-value">${num(displaySummary.grandTotal.restQty)}</div></div>
          <div class="kpi-card accent-blue"><div class="kpi-top"><span class="kpi-label">Catalog Coverage</span><div class="kpi-icon">${ICONS.list}</div></div><div class="kpi-value">${displaySummary.grandTotal.activeItemCount} / ${displaySummary.grandTotal.itemCount}</div><div class="kpi-meta">Active items across ${displaySummary.categories.length} categories</div></div>
        </div>

        <div class="grid grid-3-2">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Category Totals</h3></div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Items Type</th><th class="num">Items</th><th class="num">Demand</th><th class="num">Delivery</th><th class="num">Closed</th><th class="num">Rest</th><th>Progress</th></tr></thead>
                <tbody>
                  ${displaySummary.categories.map((c) => `
                    <tr class="${c.demandQty === 0 ? "row-muted" : ""}">
                      <td class="cell-primary">${esc(c.itemType)}</td>
                      <td class="num">${c.itemCount}</td>
                      <td class="num">${num(c.demandQty)}</td>
                      <td class="num">${num(c.deliveryQty)}</td>
                      <td class="num">${num(c.closedQty)}</td>
                      <td class="num">${num(c.restQty)}</td>
                      <td>${progressBar(c.pct)}</td>
                    </tr>
                  `).join("")}
                  <tr class="row-total">
                    <td>GRAND TOTAL</td>
                    <td class="num">${displaySummary.grandTotal.itemCount}</td>
                    <td class="num">${num(displaySummary.grandTotal.demandQty)}</td>
                    <td class="num">${num(displaySummary.grandTotal.deliveryQty)}</td>
                    <td class="num">${num(displaySummary.grandTotal.closedQty)}</td>
                    <td class="num">${num(displaySummary.grandTotal.restQty)}</td>
                    <td>${progressBar(displaySummary.grandTotal.pct)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3 class="card-title">Category Distribution</h3></div>
            <div class="card-body" id="items-cat-chart"></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Item-Wise Summary by Category</h3>
              <span class="card-subtitle">All 7 categories & ${displaySummary.grandTotal.itemCount} catalog items</span>
            </div>
          </div>
          <div class="card-body">
            ${(filteredCategories.length ? filteredCategories : []).map((c) => `
              <div class="cat-group">
                <div class="cat-group-head" style="cursor:default">
                  <div class="cat-group-head-left">${esc(c.itemType.toUpperCase())} <span class="badge badge-neutral">${c.itemCount} item${c.itemCount > 1 ? "s" : ""}</span></div>
                  <div class="cat-group-head-right">
                    <span>Demand: <strong>${num(c.demandQty)}</strong></span>
                    <span style="color:var(--success)">Sent: <strong>${num(c.deliveryQty)}</strong></span>
                    <span style="color:var(--warn)">Closed: <strong>${num(c.closedQty)}</strong></span>
                    <span style="color:${c.restQty > 0 ? "var(--warn)" : "var(--text-muted)"}">Rest: <strong>${num(c.restQty)}</strong></span>
                  </div>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Item Name</th><th class="num">Orders</th><th class="num">Demand Qty</th><th class="num">Delivery Qty</th><th class="num">Closed Qty</th><th class="num">Rest Qty</th><th>Status</th></tr></thead>
                    <tbody>
                      ${c.items.map((it) => `
                        <tr class="${it.demandQty === 0 ? "row-muted" : ""}">
                          <td class="${it.demandQty > 0 ? "cell-primary" : ""}">${esc(it.itemName)}</td>
                          <td class="num">${num(it.orderCount)}</td>
                          <td class="num">${num(it.demandQty)}</td>
                          <td class="num">${num(it.deliveryQty)}</td>
                          <td class="num">${num(it.closedQty)}</td>
                          <td class="num">${num(it.restQty)}</td>
                          <td>${statusBadge(it.status)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              </div>
            `).join("")}
            ${filteredCategories.length === 0 ? '<div class="empty-state" style="padding:18px"><p>No items match current filters.</p></div>' : ''}
          </div>
        </div>
      `,
      afterRender() {
        DBM.Charts.renderHorizontalBars(
          "items-cat-chart",
          filteredCategories.map((c) => ({ label: c.itemType, a: c.demandQty, b: c.deliveryQty })),
          "Demand Qty",
          "Delivery Qty"
        );
      }
    };
  }

  /* =====================================================================
     7. VENDOR PERFORMANCE VIEW
     ===================================================================== */
  function renderVendors(ctx) {
    const demands = DBM.Analytics.getEnrichedDemands(ctx.year);
    const vendors = DBM.Analytics.getVendorPerformance(demands);

    return {
      html: `
        <div class="grid grid-3">
          ${vendors.map((v) => `
            <div class="vendor-card">
              <div class="vendor-head">
                <div>
                  <div class="vendor-name">${esc(v.name)}</div>
                  <div class="vendor-city">${esc(v.city || "Vendor")}${v.phone ? " • 📞 " + esc(v.phone) : ""}</div>
                </div>
                ${v.overdueOrders > 0 ? `<span class="badge badge-danger">${v.overdueOrders} overdue</span>` : v.restQty > 0 ? `<span class="badge badge-warn">${v.openOrders} open</span>` : v.orderCount > 0 ? `<span class="badge badge-success">Cleared</span>` : `<span class="badge badge-neutral">Idle</span>`}
              </div>
              <div class="vendor-stats">
                <div><span>Demand</span><strong>${num(v.demandQty)}</strong></div>
                <div><span>Sent</span><strong style="color:var(--success)">${num(v.deliveredQty)}</strong></div>
                <div><span>Closed</span><strong style="color:var(--warn)">${num(v.closedQty)}</strong></div>
                <div><span>Rest</span><strong style="color:${v.restQty > 0 ? "var(--warn)" : "inherit"}">${num(v.restQty)}</strong></div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-muted);margin-bottom:4px">
                  <span>Fulfillment • ${v.orderCount} order(s)</span>
                  <span>${v.avgTurnaround !== null ? "Avg " + v.avgTurnaround + "d turnaround" : "No turnaround yet"}</span>
                </div>
                ${progressBar(v.pct)}
              </div>
              <div style="display:flex;gap:8px;margin-top:auto">
                <button class="btn btn-sm btn-secondary" style="flex:1" data-action="view-vendor-orders" data-vendor="${esc(v.name)}">View Orders</button>
                <button class="btn btn-sm btn-whatsapp" data-action="vendor-whatsapp" data-vendor="${esc(v.name)}">${ICONS.whatsapp} Summary</button>
              </div>
            </div>
          `).join("")}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Vendor Performance Comparison Table</h3>
              <span class="card-subtitle">Manage vendor contact info inside Master Data</span>
            </div>
            <button class="btn btn-sm btn-secondary" data-nav="masters">Manage Vendors</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Vendor</th><th>City</th><th class="num">Orders</th><th class="num">Open</th><th class="num">Demand Qty</th><th class="num">Delivered</th><th class="num">Closed</th><th class="num">Rest</th><th class="num">Avg Days</th><th>Progress</th></tr></thead>
              <tbody>
                ${vendors.map((v) => `
                  <tr class="${v.orderCount === 0 ? "row-muted" : ""}">
                    <td class="cell-primary">${esc(v.name)}</td>
                    <td>${esc(v.city || "—")}</td>
                    <td class="num">${num(v.orderCount)}</td>
                    <td class="num">${num(v.openOrders)}</td>
                    <td class="num">${num(v.demandQty)}</td>
                    <td class="num">${num(v.deliveredQty)}</td>
                    <td class="num">${num(v.closedQty)}</td>
                    <td class="num">${num(v.restQty)}</td>
                    <td class="num">${v.avgTurnaround !== null ? v.avgTurnaround + "d" : "—"}</td>
                    <td>${progressBar(v.pct)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `
    };
  }

  /* =====================================================================
     8. MASTER DATA VIEW
     ===================================================================== */
  function renderMasters(ctx) {
    const m = DBM.Store.state.masters;
    const tab = ctx.ui.masterTab || "vendors";
    let body = "";

    if (tab === "vendors") {
      body = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group"><h3 class="card-title">Vendors Directory</h3><span class="card-subtitle">${m.vendors.length} suppliers configured</span></div>
            <button class="btn btn-sm btn-primary" data-action="add-vendor">${ICONS.plus} Add Vendor</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Vendor Name</th><th>City</th><th>Phone</th><th>Notes</th><th class="center">Actions</th></tr></thead>
              <tbody>
                ${m.vendors.map((v, i) => `
                  <tr>
                    <td class="cell-primary">${esc(v.name)}</td>
                    <td>${esc(v.city || "—")}</td>
                    <td>${esc(v.phone || "—")}</td>
                    <td>${esc(v.notes || "—")}</td>
                    <td class="center">
                      <button class="action-icon" data-action="edit-vendor" data-index="${i}" title="Edit">${ICONS.edit}</button>
                      <button class="action-icon danger" data-action="delete-vendor" data-index="${i}" title="Delete">${ICONS.trash}</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "address") {
      body = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group"><h3 class="card-title">Saved Address Book</h3><span class="card-subtitle">Auto-fills Billing, Shipping, PAN & Contact Phone when creating a New Demand</span></div>
            <button class="btn btn-sm btn-primary" data-action="add-address">${ICONS.plus} Add Saved Address</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Label</th><th>Division / State</th><th>PAN</th><th>Contact</th><th>Billing Preview</th><th class="center">Actions</th></tr></thead>
              <tbody>
                ${m.addressBook.map((a, i) => `
                  <tr>
                    <td class="cell-primary">${esc(a.label)}</td>
                    <td><div>${esc(a.division)}</div><div class="cell-sub">${esc(a.state)} • ${esc(a.region.replace(" Region", ""))}</div></td>
                    <td style="font-family:var(--mono);font-size:12px">${esc(a.pan || "—")}</td>
                    <td><div>${esc(a.contactName || "—")}</div><div class="cell-sub">${esc(a.contactPhone || "")}</div></td>
                    <td><div class="addr-preview" title="${esc(a.billingAddress)}">${esc(a.billingAddress)}</div></td>
                    <td class="center">
                      <button class="action-icon" data-action="edit-address" data-index="${i}" title="Edit">${ICONS.edit}</button>
                      <button class="action-icon danger" data-action="delete-address" data-index="${i}" title="Delete">${ICONS.trash}</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === "items") {
      body = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group"><h3 class="card-title">Item Types & Catalog</h3><span class="card-subtitle">Add custom items or categories anytime</span></div>
            <button class="btn btn-sm btn-primary" data-action="add-item">${ICONS.plus} Add Item</button>
          </div>
          <div class="card-body">
            ${Object.entries(m.itemTypes).map(([type, names]) => `
              <div class="cat-group">
                <div class="cat-group-head" style="cursor:default">
                  <div class="cat-group-head-left">${esc(type)} <span class="badge badge-neutral">${names.length}</span></div>
                </div>
                <div class="card-body">
                  <div class="chip-list">
                    ${names.map((n) => `
                      <span class="chip">
                        ${esc(n)}
                        <button data-action="delete-item" data-type="${esc(type)}" data-name="${esc(n)}" title="Remove item">&times;</button>
                      </span>
                    `).join("")}
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    } else if (tab === "geo") {
      body = `
        <div class="card">
          <div class="card-header">
            <div class="card-title-group"><h3 class="card-title">Regions, States & Divisions</h3><span class="card-subtitle">Drives cascading dropdowns across the entire app</span></div>
            <button class="btn btn-sm btn-primary" data-action="add-division">${ICONS.plus} Add Division</button>
          </div>
          <div class="card-body">
            ${Object.entries(m.regions).map(([reg, stMap]) => `
              <div class="cat-group">
                <div class="cat-group-head" style="cursor:default">
                  <div class="cat-group-head-left">${esc(reg)}</div>
                  <div class="cat-group-head-right"><span>${Object.keys(stMap).length} States • ${Object.values(stMap).flat().length} Divisions</span></div>
                </div>
                <div class="card-body">
                  ${Object.entries(stMap).map(([st, divs]) => `
                    <div style="margin-bottom:12px">
                      <div style="font-weight:700;font-size:12.5px;margin-bottom:6px;color:var(--primary-text)">${esc(st)} (${divs.length})</div>
                      <div class="chip-list">
                        ${divs.map((dv) => `<span class="chip">${esc(dv)}</span>`).join("")}
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    return {
      html: `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div class="tabs">
            <button class="tab-btn ${tab === "vendors" ? "active" : ""}" data-master-tab="vendors">Vendors (${m.vendors.length})</button>
            <button class="tab-btn ${tab === "address" ? "active" : ""}" data-master-tab="address">Address Book (${m.addressBook.length})</button>
            <button class="tab-btn ${tab === "items" ? "active" : ""}" data-master-tab="items">Items Catalog</button>
            <button class="tab-btn ${tab === "geo" ? "active" : ""}" data-master-tab="geo">Regions / Divisions</button>
          </div>
        </div>
        ${body}
      `
    };
  }

  /* =====================================================================
     9. IMPORT / EXPORT / BACKUP VIEW
     ===================================================================== */
  function renderBackup() {
    const logs = DBM.Store.state.logs || [];
    const s = DBM.Store.state.settings;
    const isAdmin = DBM.API.role() === "admin";

    return {
      html: `
        <div class="grid ${isAdmin ? "grid-2" : "grid-1-1"}">
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3 class="card-title">Export Reports & Excel Workbook</h3>
                <span class="card-subtitle">${DBM.API.role() === "region" ? "Exports your assigned region's data only" : "Open natively in Microsoft Excel & Google Sheets"}</span>
              </div>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:10px">
              <button class="btn btn-primary" data-export="excel">${ICONS.download} Download Complete Multi-Sheet Excel Workbook (.xls)</button>
              <div class="grid grid-2" style="gap:10px">
                <button class="btn btn-secondary" data-export="demands">${ICONS.download} Demand Register (.csv)</button>
                <button class="btn btn-secondary" data-export="pending">${ICONS.download} Pending Dispatch (.csv)</button>
                <button class="btn btn-secondary" data-export="monthly">${ICONS.download} Month-Wise Summary (.csv)</button>
                <button class="btn btn-secondary" data-export="divisions">${ICONS.download} Division Tracker (.csv)</button>
              </div>
              ${isAdmin ? `
                <hr style="border:0;border-top:1px solid var(--border);margin:6px 0"/>
                <button class="btn btn-soft" data-export="json">${ICONS.download} Download Full Software Backup (.json)</button>
                <span class="form-hint">Recommended: Take a weekly .json backup to safely transfer data to another computer or restore anytime.</span>
              ` : ""}
            </div>
          </div>

          ${isAdmin ? `
            <div class="card">
              <div class="card-header">
                <div class="card-title-group">
                  <h3 class="card-title">Smart Import (CSV or JSON Backup)</h3>
                  <span class="card-subtitle">Supports your original Google Sheet Demand Register CSV format!</span>
                </div>
              </div>
              <div class="card-body" style="display:flex;flex-direction:column;gap:12px">
                <div class="dropzone" id="import-dropzone">
                  ${ICONS.upload}
                  <div style="font-weight:700;margin-top:6px">Click to upload .csv (Demand Register) or .json (Backup)</div>
                  <div class="form-hint" style="margin-top:3px">Automatically cleans vendor/region/division typos like "Smd plastic mumba" → "Smd Plastic Mumbai"</div>
                  <input type="file" id="import-file-input" accept=".csv,.json" hidden />
                </div>
                <button class="btn btn-secondary" data-action="paste-csv">Or Paste CSV Data Directly</button>
              </div>
            </div>
          ` : `
            <div class="card">
              <div class="card-header"><h3 class="card-title">Role Access Info</h3></div>
              <div class="card-body">
                <div class="alert-bar info">
                  ${ICONS.info}
                  <div class="alert-bar-content">
                    Import, Restore Backup, Settings, Reset, and Clear actions are restricted to <strong>Admin</strong> accounts only.
                  </div>
                </div>
              </div>
            </div>
          `}
        </div>

        ${isAdmin ? `
          <div class="grid grid-2">
            <div class="card">
              <div class="card-header"><h3 class="card-title">Department Settings</h3></div>
              <div class="card-body">
                <div class="form-grid">
                  <div class="form-field full">
                    <label>Department / Organization Header (for Print & Challan)</label>
                    <input class="form-input" id="set-org-name" value="${esc(s.orgName)}" />
                  </div>
                  <div class="form-field">
                    <label>Financial Year Label</label>
                    <input class="form-input" id="set-fy-label" value="${esc(s.fyLabel)}" />
                  </div>
                  <div class="form-field">
                    <label>Overdue Alert Threshold (Days)</label>
                    <input type="number" min="1" max="365" class="form-input" id="set-overdue-days" value="${esc(s.overdueDaysThreshold)}" />
                  </div>
                  <div class="form-field full">
                    <button class="btn btn-primary btn-sm" id="save-settings-btn">Save Settings</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3 class="card-title">Data Maintenance</h3></div>
              <div class="card-body" style="display:flex;flex-direction:column;gap:10px">
                <div class="alert-bar info">
                  ${ICONS.info}
                  <div class="alert-bar-content">${DBM.API.isServerMode ? "All data & user accounts are saved live in <strong>Firebase Realtime Database</strong> (multi-user)." : "All records are saved in your browser's local storage automatically."}</div>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
                  <button class="btn btn-secondary" id="reset-sample-btn">Reset to Original 4 Sample Records</button>
                  <button class="btn btn-danger" id="clear-all-btn">Clear All Demand Records</button>
                </div>
              </div>
            </div>
          </div>
        ` : ""}

        ${DBM.API.can("logs") ? `
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3 class="card-title">Activity Log / Audit Trail</h3>
                <span class="card-subtitle">Recent ${Math.min(35, logs.length)} actions with user & role tracking</span>
              </div>
            </div>
            <div class="table-wrap table-scroll" style="max-height:320px">
              <table class="data-table">
                <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Details</th></tr></thead>
                <tbody>
                  ${logs.slice(0, 35).map((l) => `
                    <tr>
                      <td style="white-space:nowrap;color:var(--text-muted);font-size:12px">${new Date(l.ts).toLocaleString("en-IN")}</td>
                      <td>
                        <div class="cell-primary" style="font-size:12px">${esc(l.user || "system")}</div>
                        ${l.role ? `<span class="badge badge-role-${esc(l.role)}" style="font-size:9.5px;padding:1px 5px">${esc(l.role.toUpperCase())}</span>` : ""}
                      </td>
                      <td><span class="badge badge-neutral" style="font-family:var(--mono)">${esc(l.action)}</span></td>
                      <td>${esc(l.message)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : ""}
      `
    };
  }

  /* =====================================================================
     10. USERS & ROLES MANAGEMENT VIEW (Admin Only)
     ===================================================================== */
  function renderUsers(ctx) {
    const users = ctx.ui.usersList || [];
    const roleCounts = {
      admin: users.filter((u) => u.role === "admin").length,
      accountant: users.filter((u) => u.role === "accountant").length,
      region: users.filter((u) => u.role === "region").length
    };
    const roleBadge = (r) => {
      if (r === "admin") return `<span class="badge badge-role-admin">ADMIN</span>`;
      if (r === "accountant") return `<span class="badge badge-role-accountant">ACCOUNTANT</span>`;
      return `<span class="badge badge-role-region">REGION</span>`;
    };

    return {
      html: `
        <div class="grid grid-4">
          <div class="kpi-card accent-teal"><div class="kpi-top"><span class="kpi-label">Total Users</span></div><div class="kpi-value">${users.length}</div><div class="kpi-meta">${users.filter((u) => u.active).length} active accounts</div></div>
          <div class="kpi-card" style="--kpi-accent:#7c3aed"><div class="kpi-top"><span class="kpi-label">Admins</span></div><div class="kpi-value">${roleCounts.admin}</div><div class="kpi-meta">Full system control</div></div>
          <div class="kpi-card accent-blue"><div class="kpi-top"><span class="kpi-label">Accountants</span></div><div class="kpi-value">${roleCounts.accountant}</div><div class="kpi-meta">Billing, deliveries & reports</div></div>
          <div class="kpi-card accent-green"><div class="kpi-top"><span class="kpi-label">Region Users</span></div><div class="kpi-value">${roleCounts.region}</div><div class="kpi-meta">Scoped to assigned region</div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">Role Permissions Matrix</h3>
              <span class="card-subtitle">Enforced in the interface and stored live in Firebase Realtime Database</span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Capability</th><th class="center">Admin</th><th class="center">Accountant</th><th class="center">Region User</th></tr>
              </thead>
              <tbody>
                <tr><td class="cell-primary">Data Visibility</td><td class="center">All 6 Regions</td><td class="center">All 6 Regions</td><td class="center">Assigned Region Only</td></tr>
                <tr><td class="cell-primary">Create New Demand</td><td class="center">✅</td><td class="center">—</td><td class="center">✅ (Own Region)</td></tr>
                <tr><td class="cell-primary">Edit Demand / Delete</td><td class="center">✅ Full</td><td class="center">Billing / Remarks</td><td class="center">Edit Pending Only</td></tr>
                <tr><td class="cell-primary">Record Bill Date, Invoice, LR & Delivery</td><td class="center">✅</td><td class="center">✅</td><td class="center">— (View Only)</td></tr>
                <tr><td class="cell-primary">Print Challan & WhatsApp Summary</td><td class="center">✅</td><td class="center">✅</td><td class="center">✅ (Own Region)</td></tr>
                <tr><td class="cell-primary">Master Data, Import/Export & Users</td><td class="center">✅ Full</td><td class="center">Address Book + Export</td><td class="center">Export Own Region</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3 class="card-title">All User Accounts</h3>
              <span class="card-subtitle">Create new region users, reset passwords, or disable access anytime</span>
            </div>
            <button class="btn btn-sm btn-primary" data-action="add-user">${ICONS.plus} Add User</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Name / Username</th><th>Role</th><th>Assigned Region</th><th>Status</th><th>Last Login</th><th class="center">Actions</th></tr>
              </thead>
              <tbody>
                ${users.length === 0 ? `<tr><td colspan="6"><div class="empty-state"><p>Loading user accounts...</p></div></td></tr>` :
                  users.map((u) => `
                    <tr class="${!u.active ? "row-muted" : ""}">
                      <td>
                        <div class="cell-primary">${esc(u.fullName || "—")}</div>
                        <div class="cell-sub" style="font-family:var(--mono)">${esc(u.email || ("@" + (u.username || "")))}</div>
                      </td>
                      <td>${roleBadge(u.role)}</td>
                      <td>${u.role === "region" ? esc(u.region || "—") : `<span style="color:var(--text-muted)">All Regions</span>`}</td>
                      <td>${u.active ? `<span class="badge badge-success">Active</span>` : `<span class="badge badge-danger">Disabled</span>`}</td>
                      <td style="font-size:12px;color:var(--text-muted)">${u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("en-IN") : "Never"}</td>
                      <td class="center">
                        <div class="cell-actions">
                          <button class="action-icon" data-action="edit-user" data-uid="${esc(u.id)}" title="Edit / Reset Password">${ICONS.edit}</button>
                          <button class="action-icon danger" data-action="delete-user" data-uid="${esc(u.id)}" title="Disable User Login">${ICONS.trash}</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `
    };
  }

  DBM.Views = {
    dashboard: renderDashboard,
    register: renderRegister,
    dispatch: renderDispatch,
    monthly: renderMonthly,
    boxes: renderBoxes,
    items: renderItems,
    vendors: renderVendors,
    masters: renderMasters,
    users: renderUsers,
    backup: renderBackup,
    ICONS
  };
})(window.DBM);
