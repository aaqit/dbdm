/* =========================================================================
   Pure SVG Charts with Interactive Tooltips (Zero CDN / 100% Offline)
   ========================================================================= */

window.DBM = window.DBM || {};

(function (DBM) {
  function fmtShort(n) {
    if (n >= 100000) return (n / 100000).toFixed(1).replace(/\.0$/, "") + "L";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(n);
  }

  function showTooltip(evt, html) {
    const tip = document.getElementById("chart-tooltip");
    if (!tip) return;
    tip.innerHTML = html;
    tip.hidden = false;
    const x = Math.min(window.innerWidth - 250, evt.clientX + 14);
    const y = Math.min(window.innerHeight - 100, evt.clientY - 12);
    tip.style.left = Math.max(10, x) + "px";
    tip.style.top = Math.max(10, y) + "px";
  }

  function hideTooltip() {
    const tip = document.getElementById("chart-tooltip");
    if (tip) tip.hidden = true;
  }

  function bindTooltips(container) {
    if (!container) return;
    container.querySelectorAll("[data-tip]").forEach((el) => {
      el.addEventListener("mousemove", (e) => showTooltip(e, el.getAttribute("data-tip")));
      el.addEventListener("mouseleave", hideTooltip);
    });
  }

  /* Grouped Bar + Balance Line Chart (Monthly Demand / Delivery / Rest) */
  function renderMonthlyCombo(containerId, months) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const W = 760;
    const H = 260;
    const pad = { top: 20, right: 20, bottom: 38, left: 50 };
    const cw = W - pad.left - pad.right;
    const ch = H - pad.top - pad.bottom;

    const maxVal = Math.max(
      100,
      ...months.map((m) => Math.max(m.demandQty, m.deliveryQty, m.restAtEnd))
    );
    const niceMax = Math.ceil(maxVal / 500) * 500 || maxVal;
    const ticks = 4;

    const yPos = (v) => pad.top + ch - (v / niceMax) * ch;
    const step = cw / months.length;
    const barW = Math.max(8, Math.min(18, step * 0.3));

    let gridSvg = "";
    for (let i = 0; i <= ticks; i++) {
      const val = (niceMax / ticks) * i;
      const y = yPos(val);
      gridSvg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="var(--border)" stroke-dasharray="${i === 0 ? "" : "3,3"}" />`;
      gridSvg += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-muted)">${fmtShort(Math.round(val))}</text>`;
    }

    let barsSvg = "";
    const linePoints = [];

    months.forEach((m, i) => {
      const cx = pad.left + step * i + step / 2;
      const dH = (m.demandQty / niceMax) * ch;
      const delH = (m.deliveryQty / niceMax) * ch;
      const tip = `<strong>${m.fullLabel}</strong>Demand: ${DBM.Utils.fmtNum(m.demandQty)}<br>Delivery: ${DBM.Utils.fmtNum(m.deliveryQty)}<br>Rest Balance: ${DBM.Utils.fmtNum(m.restAtEnd)}<br>Status: ${m.status}`.replace(/"/g, "&quot;");

      barsSvg += `<g data-tip="${tip}" style="cursor:pointer">`;
      barsSvg += `<rect x="${cx - step * 0.45}" y="${pad.top}" width="${step * 0.9}" height="${ch}" fill="transparent"/>`;
      if (m.demandQty > 0) {
        barsSvg += `<rect x="${cx - barW - 1}" y="${yPos(m.demandQty)}" width="${barW}" height="${Math.max(2, dH)}" rx="3" fill="#0f766e" opacity="0.92"/>`;
      }
      if (m.deliveryQty > 0) {
        barsSvg += `<rect x="${cx + 1}" y="${yPos(m.deliveryQty)}" width="${barW}" height="${Math.max(2, delH)}" rx="3" fill="#10b981" opacity="0.92"/>`;
      }
      barsSvg += `<text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-secondary)">${m.label}</text>`;
      barsSvg += `</g>`;

      linePoints.push(`${cx},${yPos(m.restAtEnd)}`);
    });

    const lineSvg = `<polyline fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linejoin="round" points="${linePoints.join(" ")}" />` +
      months.map((m, i) => {
        const cx = pad.left + step * i + step / 2;
        const cy = yPos(m.restAtEnd);
        return `<circle cx="${cx}" cy="${cy}" r="${m.restAtEnd > 0 ? 4 : 2.5}" fill="#f59e0b" stroke="var(--surface)" stroke-width="1.5"/>`;
      }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly demand, delivery and rest balance chart">
        ${gridSvg}
        ${barsSvg}
        ${lineSvg}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:#0f766e"></span>Demand Qty</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#10b981"></span>Delivery Qty</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b"></span>Month-End Rest Balance</span>
      </div>
    `;
    bindTooltips(el);
  }

  /* Horizontal Bar Chart (Region or Category Breakdown) */
  function renderHorizontalBars(containerId, items, valueLabelA, valueLabelB) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const maxVal = Math.max(1, ...items.map((x) => Math.max(x.a, x.b)));
    const rowsHtml = items.map((item) => {
      const pctA = Math.max(0, (item.a / maxVal) * 100);
      const pctB = Math.max(0, (item.b / maxVal) * 100);
      const tip = `<strong>${DBM.Utils.escapeHtml(item.label)}</strong>${valueLabelA}: ${DBM.Utils.fmtNum(item.a)}<br>${valueLabelB}: ${DBM.Utils.fmtNum(item.b)}<br>Pending: ${DBM.Utils.fmtNum(Math.max(0, item.a - item.b))}`.replace(/"/g, "&quot;");
      return `
        <div data-tip="${tip}" style="margin-bottom:12px;cursor:default">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px">
            <span style="font-weight:600;color:var(--text)">${DBM.Utils.escapeHtml(item.label)}</span>
            <span class="tabular" style="color:var(--text-muted);font-size:12px">
              <strong style="color:var(--text)">${DBM.Utils.fmtNum(item.b)}</strong> / ${DBM.Utils.fmtNum(item.a)}
            </span>
          </div>
          <div style="height:8px;border-radius:999px;background:var(--border);overflow:hidden;position:relative">
            <div style="position:absolute;inset:0 auto 0 0;width:${pctA}%;background:rgba(15,118,110,0.28);border-radius:999px"></div>
            <div style="position:absolute;inset:0 auto 0 0;width:${pctB}%;background:#0f766e;border-radius:999px"></div>
          </div>
        </div>
      `;
    }).join("");

    el.innerHTML = `
      <div>${rowsHtml}</div>
      <div class="chart-legend" style="margin-top:8px">
        <span class="legend-item"><span class="legend-swatch" style="background:rgba(15,118,110,0.28)"></span>${valueLabelA}</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#0f766e"></span>${valueLabelB}</span>
      </div>
    `;
    bindTooltips(el);
  }

  /* Clean Donut Chart */
  function renderDonut(containerId, slices, centerTitle, centerValue) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const total = slices.reduce((a, s) => a + Math.max(0, s.value), 0);
    const size = 190;
    const cx = size / 2;
    const cy = size / 2;
    const r = 68;
    const circ = 2 * Math.PI * r;

    let offset = 0;
    let arcs = "";

    if (total === 0) {
      arcs = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="22"/>`;
    } else {
      slices.forEach((s) => {
        if (s.value <= 0) return;
        const frac = s.value / total;
        const len = frac * circ;
        const pct = Math.round(frac * 100);
        const tip = `<strong>${DBM.Utils.escapeHtml(s.label)}</strong>Qty: ${DBM.Utils.fmtNum(s.value)} (${pct}%)`.replace(/"/g, "&quot;");
        arcs += `<circle data-tip="${tip}" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" style="cursor:pointer;transition:opacity 0.15s"/>`;
        offset += len;
      });
    }

    const legend = slices.map((s) => {
      const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;padding:4px 0">
          <span style="display:inline-flex;align-items:center;gap:7px">
            <span class="legend-swatch" style="background:${s.color};border-radius:999px"></span>
            <span>${DBM.Utils.escapeHtml(s.label)}</span>
          </span>
          <strong class="tabular">${DBM.Utils.fmtNum(s.value)} <span style="color:var(--text-muted);font-weight:500">(${pct}%)</span></strong>
        </div>
      `;
    }).join("");

    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;justify-content:center">
        <svg viewBox="0 0 ${size} ${size}" style="width:170px;height:170px;flex-shrink:0">
          ${arcs}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">${DBM.Utils.escapeHtml(centerTitle)}</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="20" font-weight="800" fill="var(--text)">${DBM.Utils.escapeHtml(String(centerValue))}</text>
        </svg>
        <div style="flex:1;min-width:150px">${legend}</div>
      </div>
    `;
    bindTooltips(el);
  }

  DBM.Charts = {
    renderMonthlyCombo,
    renderHorizontalBars,
    renderDonut
  };
})(window.DBM);
