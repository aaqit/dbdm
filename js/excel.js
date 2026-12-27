/* =========================================================================
   Excel (.xls SpreadsheetML multi-sheet), CSV Export & Smart CSV Importer
   ========================================================================= */

window.DBM = window.DBM || {};

(function (DBM) {
  function xmlEsc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function csvCell(val) {
    const s = String(val == null ? "" : val);
    if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function toCSV(headers, rows) {
    const lines = [headers.map(csvCell).join(",")];
    for (const r of rows) {
      lines.push(r.map(csvCell).join(","));
    }
    return "\uFEFF" + lines.join("\r\n");
  }

  function exportDemandsCSV(demands) {
    const headers = [
      "Demand ID", "Demand Date", "1st Bill Date", "1st Delivery Date", "2nd Bill Date", "2nd Delivery Date",
      "Aging / Status", "Vendor", "Region", "State", "Division", "Billing Address", "Shipping Address",
      "Items Type", "Items Name", "Demand Quantity", "Delivery Quantity", "Close Quantity", "Rest Quantity",
      "1st Delivery Qty", "2nd Delivery Qty", "Extra Deliveries Qty", "Priority", "Remarks"
    ];
    const rows = demands.map((d) => {
      const d1 = d.deliveries[0] || {};
      const d2 = d.deliveries[1] || {};
      const extraQty = d.deliveries.slice(2).reduce((a, x) => a + (Number(x.qty) || 0), 0);
      return [
        d.id, d.demandDate, d1.billDate || "", d1.deliveryDate || "", d2.billDate || "", d2.deliveryDate || "",
        d.status === "COMPLETED" ? "Completed" : (d.agingDays != null ? d.agingDays + " Days" : d.status),
        d.vendor, d.region, d.state, d.division, d.billingAddress, d.shippingAddress,
        d.itemType, d.itemName, d.demandQty, d.deliveredQty, d.closeQtyTotal, d.restQty,
        d1.qty || "", d2.qty || "", extraQty || "", d.priority || "Normal", d.remarks || ""
      ];
    });
    DBM.Utils.downloadFile("Donation_Box_Demand_Register_" + DBM.Utils.todayISO() + ".csv", toCSV(headers, rows), "text/csv;charset=utf-8");
  }

  function exportPendingCSV(demands) {
    const pending = demands.filter((d) => d.status !== "COMPLETED");
    const headers = ["Demand ID", "Vendor", "Region", "State", "Division", "Demand Date", "Aging (Days)", "Items Type", "Items Name", "Demand Qty", "Delivery Qty", "Close Qty", "Rest Qty", "Status", "Contact Phone", "Shipping Address"];
    const rows = pending.map((d) => [
      d.id, d.vendor, d.region, d.state, d.division, d.demandDate, d.agingDays ?? "",
      d.itemType, d.itemName, d.demandQty, d.deliveredQty, d.closeQtyTotal, d.restQty, d.status, d.phone, d.shippingAddress
    ]);
    DBM.Utils.downloadFile("Pending_Dispatch_" + DBM.Utils.todayISO() + ".csv", toCSV(headers, rows), "text/csv;charset=utf-8");
  }

  function exportDivisionsCSV(divisionRows) {
    const headers = ["Region", "State", "Division", "Demand Qty", "Sent Qty", "Balance Qty", "Pending Lines", "Status"];
    const rows = divisionRows.map((r) => [r.region, r.state, r.division, r.demandQty, r.sentQty, r.balanceQty, r.pendingLines, r.status]);
    DBM.Utils.downloadFile("Division_Tracker_" + DBM.Utils.todayISO() + ".csv", toCSV(headers, rows), "text/csv;charset=utf-8");
  }

  function exportMonthlyCSV(report) {
    const headers = ["Month", "Demand Qty", "Delivery Qty", "Close Qty", "Rest at Month End", "Pending Lines", "Status"];
    const rows = report.months.map((m) => [m.monthDate, m.demandQty, m.deliveryQty, m.closeQty, m.restAtEnd, m.pendingLines, m.status]);
    rows.push(["YEAR TOTAL", report.yearTotal.demandQty, report.yearTotal.deliveryQty, report.yearTotal.closeQty, report.yearTotal.restAtEnd, report.yearTotal.pendingLinesSum, report.yearTotal.status]);
    DBM.Utils.downloadFile("Month_Wise_Summary_" + report.year + ".csv", toCSV(headers, rows), "text/csv;charset=utf-8");
  }

  /* Build a true Multi-Sheet Excel Workbook (.xls SpreadsheetML XML) */
  function buildSheetXML(name, title, subtitle, headers, rows, totalsRow) {
    const safeName = String(name).replace(/[\\/?*[\]:]/g, "").slice(0, 31);
    const colsCount = headers.length;
    let xml = `<Worksheet ss:Name="${xmlEsc(safeName)}"><Table>`;

    // Title rows
    xml += `<Row ss:Height="24"><Cell ss:MergeAcross="${Math.max(0, colsCount - 1)}" ss:StyleID="Title"><Data ss:Type="String">${xmlEsc(title)}</Data></Cell></Row>`;
    if (subtitle) {
      xml += `<Row ss:Height="17"><Cell ss:MergeAcross="${Math.max(0, colsCount - 1)}" ss:StyleID="Subtitle"><Data ss:Type="String">${xmlEsc(subtitle)}</Data></Cell></Row>`;
    }
    xml += `<Row ss:Height="8"></Row>`;

    // Header
    xml += `<Row ss:Height="20">`;
    headers.forEach((h) => {
      xml += `<Cell ss:StyleID="Header"><Data ss:Type="String">${xmlEsc(h)}</Data></Cell>`;
    });
    xml += `</Row>`;

    // Data rows
    rows.forEach((r) => {
      xml += `<Row>`;
      r.forEach((cell) => {
        if (typeof cell === "number" && isFinite(cell)) {
          xml += `<Cell ss:StyleID="Num"><Data ss:Type="Number">${cell}</Data></Cell>`;
        } else {
          xml += `<Cell ss:StyleID="Cell"><Data ss:Type="String">${xmlEsc(cell == null ? "" : cell)}</Data></Cell>`;
        }
      });
      xml += `</Row>`;
    });

    if (totalsRow) {
      xml += `<Row ss:Height="19">`;
      totalsRow.forEach((cell) => {
        if (typeof cell === "number" && isFinite(cell)) {
          xml += `<Cell ss:StyleID="TotalNum"><Data ss:Type="Number">${cell}</Data></Cell>`;
        } else {
          xml += `<Cell ss:StyleID="Total"><Data ss:Type="String">${xmlEsc(cell == null ? "" : cell)}</Data></Cell>`;
        }
      });
      xml += `</Row>`;
    }

    xml += `</Table></Worksheet>`;
    return xml;
  }

  function exportFullExcelWorkbook(year) {
    const demands = DBM.Analytics.getEnrichedDemands("ALL");
    const kpi = DBM.Analytics.getKPIs(demands);
    const geo = DBM.Analytics.getGeoSummaries(demands);
    const reportYear = year === "ALL" ? 2026 : Number(year) || 2026;
    const monthly = DBM.Analytics.getMonthlyReport(reportYear);
    const box = DBM.Analytics.getBoxMatrix(demands);
    const allItems = DBM.Analytics.getAllItemsSummary(demands);
    const vendors = DBM.Analytics.getVendorPerformance(demands);

    const headerXML = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Calibri" ss:Size="10"/></Style>
  <Style ss:ID="Title"><Font ss:FontName="Calibri" ss:Size="14" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#0F766E" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="Subtitle"><Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#475569"/><Interior ss:Color="#E6F6F4" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="Header"><Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#134E4A" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/></Borders><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="Cell"><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders><Alignment ss:Vertical="Center" ss:WrapText="1"/></Style>
  <Style ss:ID="Num"><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders><NumberFormat ss:Format="#,##0"/><Alignment ss:Horizontal="Right" ss:Vertical="Center"/></Style>
  <Style ss:ID="Total"><Font ss:Bold="1"/><Interior ss:Color="#CCFBF1" ss:Pattern="Solid"/><Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F766E"/></Borders></Style>
  <Style ss:ID="TotalNum"><Font ss:Bold="1"/><Interior ss:Color="#CCFBF1" ss:Pattern="Solid"/><NumberFormat ss:Format="#,##0"/><Alignment ss:Horizontal="Right"/><Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F766E"/></Borders></Style>
</Styles>`;

    const sheets = [
      buildSheetXML(
        "Dashboard Summary",
        "DONATION BOX | DEMAND MANAGEMENT DASHBOARD",
        "Dawateislami India • Generated " + DBM.Utils.todayISO(),
        ["Region", "Demand Qty", "Sent Qty", "Balance Qty", "Pending Lines", "Completion %"],
        geo.regionRows.map((r) => [r.region, r.demandQty, r.sentQty, r.balanceQty, r.pendingLines, r.pct + "%"]),
        ["GRAND TOTAL", kpi.totalDemandQty, kpi.totalDeliveredQty, kpi.totalRestQty, kpi.openDemands, kpi.fulfillmentPct + "%"]
      ),
      buildSheetXML(
        "Month-Wise " + reportYear,
        "MONTH-WISE DEMAND • DELIVERY • REST (" + reportYear + ")",
        "Date Mode: " + (monthly.mode === "smart" ? "Smart (Delivery → Bill → Demand fallback)" : "Strict (Explicit Delivery Date only)"),
        ["Month", "Demand Qty", "Delivery Qty", "Close Qty", "Rest at Month End", "Pending Lines", "Status"],
        monthly.months.map((m) => [m.fullLabel, m.demandQty, m.deliveryQty, m.closeQty, m.restAtEnd, m.pendingLines, m.status]),
        ["YEAR TOTAL", monthly.yearTotal.demandQty, monthly.yearTotal.deliveryQty, monthly.yearTotal.closeQty, monthly.yearTotal.restAtEnd, monthly.yearTotal.pendingLinesSum, monthly.yearTotal.status]
      ),
      buildSheetXML(
        "Demand Register",
        "DONATION BOX DEMAND REGISTER 2026-2027",
        "Complete register with billing, shipping & split delivery tracking",
        ["ID", "Demand Date", "1st Bill Date", "1st Delivery Date", "Vendor", "Region", "State", "Division", "Items Type", "Items Name", "Demand Qty", "Delivered Qty", "Closed Qty", "Rest Qty", "Status", "Billing Address", "Shipping Address"],
        demands.map((d) => [d.id, d.demandDate, d.firstBillDate, d.firstDeliveryDate, d.vendor, d.region, d.state, d.division, d.itemType, d.itemName, d.demandQty, d.deliveredQty, d.closeQtyTotal, d.restQty, d.status, d.billingAddress, d.shippingAddress]),
        ["TOTAL", "", "", "", "", "", "", "", "", "", kpi.totalDemandQty, kpi.totalDeliveredQty, kpi.totalClosedQty, kpi.totalRestQty, "", "", ""]
      ),
      buildSheetXML(
        "Pending Dispatch",
        "CURRENT PENDING DISPATCH | HANDOVER LIST",
        "Unfulfilled & partial orders requiring dispatch",
        ["ID", "Vendor", "Region", "State", "Division", "Demand Date", "Aging (Days)", "Items Type", "Items Name", "Demand Qty", "Delivered Qty", "Closed Qty", "Rest Qty", "Status"],
        demands.filter((d) => d.status !== "COMPLETED").map((d) => [d.id, d.vendor, d.region, d.state, d.division, d.demandDate, d.agingDays ?? 0, d.itemType, d.itemName, d.demandQty, d.deliveredQty, d.closeQtyTotal, d.restQty, d.status]),
        ["TOTAL PENDING", "", "", "", "", "", "", "", "", demands.filter((d) => d.status !== "COMPLETED").reduce((a, d) => a + d.demandQty, 0), demands.filter((d) => d.status !== "COMPLETED").reduce((a, d) => a + d.deliveredQty, 0), demands.filter((d) => d.status !== "COMPLETED").reduce((a, d) => a + d.closeQtyTotal, 0), kpi.totalRestQty, ""]
      ),
      buildSheetXML(
        "BOX Details",
        "BOX DEMAND • DELIVERY • REST DETAILS (U/M/S/K)",
        "U = Umoomi | M = Mini | S = Small | K = Khusoosi",
        ["Code", "Box Name", "Demand Qty", "Delivery Qty", "Closed Qty", "Rest Qty", "Completion %"],
        box.types.map((t) => [t.code, t.name, t.demand, t.delivery, t.closed, t.rest, t.pct + "%"]),
        ["TOTAL", "All BOX", box.total.demand, box.total.delivery, box.total.closed, box.total.rest, box.total.pct + "%"]
      ),
      buildSheetXML(
        "All Items Summary",
        "ALL ITEMS | DEMAND • DELIVERY • REST SUMMARY",
        "Category-wise and Item-wise breakdown across all 7 categories",
        ["Items Type", "Items Name", "Demand Qty", "Delivery Qty", "Closed Qty", "Rest Qty", "Status"],
        allItems.categories.flatMap((cat) =>
          cat.items.map((it) => [it.itemType, it.itemName, it.demandQty, it.deliveryQty, it.closedQty, it.restQty, it.status])
        ),
        ["GRAND TOTAL", allItems.grandTotal.itemCount + " Items", allItems.grandTotal.demandQty, allItems.grandTotal.deliveryQty, allItems.grandTotal.closedQty, allItems.grandTotal.restQty, ""]
      ),
      buildSheetXML(
        "State Summary",
        "STATE-WISE SUMMARY",
        "All 21+ states mapped to Regions",
        ["Region", "State", "Demand Qty", "Sent Qty", "Balance Qty", "Pending Lines"],
        geo.stateRows.map((s) => [s.region, s.state, s.demandQty, s.sentQty, s.balanceQty, s.pendingLines])
      ),
      buildSheetXML(
        "Division Tracker",
        "DIVISION-WISE PENDING & DELIVERY TRACKER",
        "All mapped divisions across India",
        ["Region", "State", "Division", "Demand Qty", "Sent Qty", "Balance Qty", "Pending Lines", "Status"],
        geo.divisionRows.map((dv) => [dv.region, dv.state, dv.division, dv.demandQty, dv.sentQty, dv.balanceQty, dv.pendingLines, dv.status])
      ),
      buildSheetXML(
        "Vendor Performance",
        "VENDOR PERFORMANCE & LEDGER",
        "Total orders, balance and average turnaround days",
        ["Vendor", "City", "Orders", "Open", "Overdue", "Demand Qty", "Delivered Qty", "Closed Qty", "Rest Qty", "Avg Turnaround (Days)"],
        vendors.map((v) => [v.name, v.city, v.orderCount, v.openOrders, v.overdueOrders, v.demandQty, v.deliveredQty, v.closedQty, v.restQty, v.avgTurnaround == null ? "—" : v.avgTurnaround])
      )
    ];

    const footerXML = `</Workbook>`;
    DBM.Utils.downloadFile(
      "Donation_Box_Complete_Workbook_" + DBM.Utils.todayISO() + ".xls",
      headerXML + sheets.join("") + footerXML,
      "application/vnd.ms-excel;charset=utf-8"
    );
  }

  /* RFC-4180 CSV parser (handles quoted multiline cells!) */
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let cur = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cur);
          cur = "";
        } else if (ch === "\n") {
          row.push(cur);
          rows.push(row);
          row = [];
          cur = "";
        } else if (ch === "\r") {
          // ignore
        } else {
          cur += ch;
        }
      }
    }
    if (cur.length > 0 || row.length > 0) {
      row.push(cur);
      rows.push(row);
    }
    return rows;
  }

  /* Smart CSV Demand Register Parser (works with original Google Sheet format AND exported format!) */
  function parseDemandRegisterCSV(csvText) {
    const rows = parseCSV(csvText.replace(/^\uFEFF/, ""));
    // Find header row containing Demand Date + Vendor + Demand Quantity
    let headerIdx = -1;
    for (let i = 0; i < rows.length; i++) {
      const joined = rows[i].map((c) => c.toLowerCase().trim()).join("|");
      if (joined.includes("demand date") && (joined.includes("vendor") || joined.includes("region")) && joined.includes("items")) {
        headerIdx = i;
        break;
      }
    }
    if (headerIdx === -1) {
      throw new Error("Could not find Demand Register header row (needs 'Demand Date', 'Vendor', 'Items Type', 'Demand Quantity').");
    }

    const headers = rows[headerIdx].map((h) => h.trim().toLowerCase());
    const col = (...names) => {
      for (const n of names) {
        const idx = headers.findIndex((h) => h === n || h.includes(n));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const idxDate = col("demand date");
    const idx1Bill = col("1st bill date");
    const idx1DelDate = col("1st delivery date");
    const idx2Bill = col("2nd bill date");
    const idx2DelDate = col("2nd delivery date");
    const idxVendor = col("vendor");
    const idxRegion = col("region");
    const idxState = col("state");
    const idxDiv = col("division");
    const idxBillAddr = col("billing address");
    const idxShipAddr = col("shipping address");
    const idxItemType = col("items type", "item type");
    const idxItemName = col("items name", "item name");
    const idxDemandQty = col("demand quantity", "demand qty");
    const idxDelQty = col("delivery quantity", "delivery qty", "delivered qty");
    const idx1DelQty = col("1st delivery qty");
    const idx2DelQty = col("2nd delivery qty");

    const parsed = [];
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every((c) => !String(c || "").trim())) continue;

      const dDate = idxDate !== -1 ? String(r[idxDate] || "").trim() : "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dDate)) continue; // Stop at summary / footer rows

      const rawVendor = idxVendor !== -1 ? r[idxVendor] : "";
      const rawRegion = idxRegion !== -1 ? r[idxRegion] : "";
      const rawState = idxState !== -1 ? r[idxState] : "";
      const rawDiv = idxDiv !== -1 ? r[idxDiv] : "";
      const rawType = idxItemType !== -1 ? r[idxItemType] : "";
      const rawName = idxItemName !== -1 ? r[idxItemName] : "";

      const region = DBM.Utils.matchRegion(rawRegion);
      const state = DBM.Utils.matchState(rawState, region);
      const division = DBM.Utils.matchDivision(rawDiv, region, state);
      const vendor = DBM.Utils.matchVendor(rawVendor);
      const itemType = DBM.Utils.matchItemType(rawType);
      const itemName = DBM.Utils.matchItemName(rawName, itemType);

      const demandQty = Number(String(idxDemandQty !== -1 ? r[idxDemandQty] : 0).replace(/,/g, "")) || 0;
      const totalDelQty = Number(String(idxDelQty !== -1 ? r[idxDelQty] : 0).replace(/,/g, "")) || 0;
      const del1Qty = Number(String(idx1DelQty !== -1 ? r[idx1DelQty] : 0).replace(/,/g, "")) || 0;
      const del2Qty = Number(String(idx2DelQty !== -1 ? r[idx2DelQty] : 0).replace(/,/g, "")) || 0;

      const deliveries = [];
      if (del1Qty > 0 || (idx1Bill !== -1 && r[idx1Bill]) || (idx1DelDate !== -1 && r[idx1DelDate])) {
        const qty1 = del1Qty > 0 ? del1Qty : (del2Qty === 0 ? totalDelQty : 0);
        if (qty1 > 0) {
          deliveries.push({
            id: "DEL-" + Date.now() + "-" + i + "-1",
            billDate: idx1Bill !== -1 ? String(r[idx1Bill] || "").trim() : "",
            deliveryDate: idx1DelDate !== -1 ? String(r[idx1DelDate] || "").trim() : "",
            qty: qty1,
            billNo: "",
            transportLr: "",
            remarks: "Imported from CSV (1st Delivery)"
          });
        }
      }
      if (del2Qty > 0) {
        deliveries.push({
          id: "DEL-" + Date.now() + "-" + i + "-2",
          billDate: idx2Bill !== -1 ? String(r[idx2Bill] || "").trim() : "",
          deliveryDate: idx2DelDate !== -1 ? String(r[idx2DelDate] || "").trim() : "",
          qty: del2Qty,
          billNo: "",
          transportLr: "",
          remarks: "Imported from CSV (2nd Delivery)"
        });
      }
      if (deliveries.length === 0 && totalDelQty > 0) {
        deliveries.push({
          id: "DEL-" + Date.now() + "-" + i + "-0",
          billDate: idx1Bill !== -1 ? String(r[idx1Bill] || "").trim() : "",
          deliveryDate: idx1DelDate !== -1 ? String(r[idx1DelDate] || "").trim() : "",
          qty: totalDelQty,
          billNo: "",
          transportLr: "",
          remarks: "Imported from CSV"
        });
      }

      parsed.push({
        demandDate: dDate,
        vendor,
        region,
        state,
        division,
        billingAddress: idxBillAddr !== -1 ? String(r[idxBillAddr] || "").trim() : "",
        shippingAddress: idxShipAddr !== -1 ? String(r[idxShipAddr] || "").trim() : "",
        itemType,
        itemName,
        demandQty,
        deliveries,
        priority: "Normal",
        remarks: "Imported from CSV",
        normalized: vendor !== String(rawVendor || "").trim() || division !== String(rawDiv || "").trim() || region !== String(rawRegion || "").trim()
      });
    }

    return parsed;
  }

  DBM.Excel = {
    exportDemandsCSV,
    exportPendingCSV,
    exportDivisionsCSV,
    exportMonthlyCSV,
    exportFullExcelWorkbook,
    parseDemandRegisterCSV
  };
})(window.DBM);
