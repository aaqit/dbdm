/* =========================================================================
   Analytics Engine — Single Source of Truth for KPIs & All Reports
   Supports unlimited split deliveries, Smart vs Strict monthly date modes,
   and accurate Region / State / Division / BOX / Item / Vendor summaries.
   ========================================================================= */

window.DBM = window.DBM || {};

(function (DBM) {
  function enrichDemand(d) {
    const { Store, Utils } = DBM;
    const deliveries = Array.isArray(d.deliveries) ? d.deliveries : [];
    const demandQty = Math.max(0, Number(d.demandQty) || 0);
    const deliveredQty = deliveries.reduce((acc, del) => acc + Math.max(0, Number(del.qty) || 0), 0);
    const closeItems = Array.isArray(d.closeItems) ? d.closeItems : [];
    const closeQtyTotal = closeItems.length
      ? closeItems.reduce((sum, close) => sum + Math.max(0, Number(close.closeQty) || 0), 0)
      : Math.max(0, Number(d.closeQtyTotal || 0));
    const fulfilledQty = deliveredQty + closeQtyTotal;
    const restQty = Math.max(0, demandQty - fulfilledQty);
    const overQty = fulfilledQty > demandQty ? fulfilledQty - demandQty : 0;
    const locked = d.locked === true;
    const hasBill = deliveries.some((x) => !!(x.billUrl || x.attachName));

    let status = "PENDING";
    if (demandQty > 0 && fulfilledQty >= demandQty) {
      status = "COMPLETED";
    } else if (fulfilledQty > 0 && fulfilledQty < demandQty) {
      status = "PARTIAL";
    }
    const closedManually = d.closedManually === true;
    const closeRemark = String(d.closeRemark || "").trim();
    if (closedManually) status = "CLOSED";

    const datedDeliveries = deliveries.filter((x) => x.deliveryDate);
    const missingDeliveryDateCount = deliveries.filter((x) => (Number(x.qty) || 0) > 0 && !x.deliveryDate).length;
    const sortedDelDates = datedDeliveries.map((x) => x.deliveryDate).sort();
    const sortedBillDates = deliveries.map((x) => x.billDate).filter(Boolean).sort();

    const firstBillDate = sortedBillDates[0] || "";
    const lastBillDate = sortedBillDates[sortedBillDates.length - 1] || "";
    const firstDeliveryDate = sortedDelDates[0] || "";
    const lastDeliveryDate = sortedDelDates[sortedDelDates.length - 1] || "";

    const today = Utils.todayISO();
    const threshold = Number(Store.state.settings.overdueDaysThreshold) || 15;

    let agingDays = null;
    let turnaroundDays = null;
    if (status === "COMPLETED") {
      if (lastDeliveryDate && d.demandDate) {
        turnaroundDays = Utils.daysBetween(d.demandDate, lastDeliveryDate);
      } else if (lastBillDate && d.demandDate) {
        turnaroundDays = Utils.daysBetween(d.demandDate, lastBillDate);
      }
    } else if (d.demandDate) {
      agingDays = Utils.daysBetween(d.demandDate, today);
    }

    const isOverdue = status !== "COMPLETED" && agingDays !== null && agingDays > threshold;
    const completionPct = demandQty > 0 ? Math.min(100, Math.round((fulfilledQty / demandQty) * 100)) : 0;

    return Object.assign({}, d, {
      demandQty,
      deliveredQty,
      restQty,
      overQty,
      locked,
      hasBill,
      closedManually,
      closeRemark,
      closeItems,
      closeQtyTotal,
      status,
      deliveries,
      firstBillDate,
      lastBillDate,
      firstDeliveryDate,
      lastDeliveryDate,
      missingDeliveryDateCount,
      agingDays,
      turnaroundDays,
      isOverdue,
      completionPct,
      phone: Utils.extractPhone(d.shippingAddress || d.billingAddress),
      pan: Utils.extractPAN(d.billingAddress || d.shippingAddress)
    });
  }

  function getDemandItemRows(d) {
    const demandItems = Array.isArray(d.items) && d.items.length
      ? d.items
      : [{ itemType: d.itemType, itemName: d.itemName, demandQty: d.demandQty }];
    const deliveredByItem = {};
    const closedByItem = {};
    (d.deliveries || []).forEach((del) => {
      const name = String(del.itemName || "").trim();
      if (name) deliveredByItem[name] = (deliveredByItem[name] || 0) + Math.max(0, Number(del.qty) || 0);
    });
    (d.closeItems || []).forEach((close) => {
      const name = String(close.itemName || "").trim();
      if (name) closedByItem[name] = (closedByItem[name] || 0) + Math.max(0, Number(close.closeQty) || 0);
    });
    if (demandItems.length === 1) {
      const name = demandItems[0].itemName;
      (d.deliveries || []).forEach((del) => {
        if (!String(del.itemName || "").trim()) {
          deliveredByItem[name] = (deliveredByItem[name] || 0) + Math.max(0, Number(del.qty) || 0);
        }
      });
    }
    return demandItems.map((item) => {
      const demandQty = Math.max(0, Number(item.demandQty) || 0);
      const deliveredQty = Math.max(0, Number(deliveredByItem[item.itemName]) || 0);
      const closedQty = Math.max(0, Number(closedByItem[item.itemName]) || 0);
      return {
        itemType: item.itemType || d.itemType,
        itemName: item.itemName || d.itemName,
        demandQty,
        deliveredQty,
        closedQty,
        restQty: Math.max(0, demandQty - deliveredQty - closedQty)
      };
    });
  }

  function getEnrichedDemands(yearFilter) {
    const raw = DBM.Store.state.demands || [];
    const enriched = raw.map(enrichDemand);
    if (!yearFilter || yearFilter === "ALL") {
      return enriched.sort((a, b) => (b.demandDate || "").localeCompare(a.demandDate || "") || b.id.localeCompare(a.id));
    }
    const yStr = String(yearFilter);
    return enriched
      .filter((d) => {
        if ((d.demandDate || "").startsWith(yStr)) return true;
        if (d.deliveries.some((del) => (del.deliveryDate || "").startsWith(yStr) || (del.billDate || "").startsWith(yStr))) return true;
        return false;
      })
      .sort((a, b) => (b.demandDate || "").localeCompare(a.demandDate || "") || b.id.localeCompare(a.id));
  }

  function getKPIs(demands) {
    const totalDemands = demands.length;
    const completedDemands = demands.filter((d) => d.status === "COMPLETED" || d.status === "CLOSED").length;
    const partialDemands = demands.filter((d) => d.status === "PARTIAL").length;
    const pendingDemands = demands.filter((d) => d.status === "PENDING").length;
    const closedDemands = demands.filter((d) => d.status === "CLOSED").length;
    const openDemands = partialDemands + pendingDemands;
    const overdueDemands = demands.filter((d) => d.isOverdue && d.status !== "CLOSED").length;

    const totalDemandQty = demands.reduce((a, d) => a + d.demandQty, 0);
    const totalDeliveredQty = demands.reduce((a, d) => a + d.deliveredQty, 0);
    const totalClosedQty = demands.reduce((a, d) => a + d.closeQtyTotal, 0);
    const totalRestQty = demands.reduce((a, d) => a + d.restQty, 0);
    const fulfillmentPct = totalDemandQty > 0 ? Math.round((totalDeliveredQty / totalDemandQty) * 100) : 0;

    const missingDatesRecords = demands.filter((d) => d.missingDeliveryDateCount > 0).length;
    const turnarounds = demands.filter((d) => d.turnaroundDays !== null).map((d) => d.turnaroundDays);
    const avgTurnaround = turnarounds.length ? Math.round(turnarounds.reduce((a, b) => a + b, 0) / turnarounds.length) : null;

    return {
      totalDemands,
      completedDemands,
      partialDemands,
      pendingDemands,
      openDemands,
      overdueDemands,
      totalDemandQty,
      totalDeliveredQty,
      totalClosedQty,
      totalRestQty,
      fulfillmentPct,
      missingDatesRecords,
      avgTurnaround
    };
  }

  function getGeoSummaries(demands) {
    const regionsMaster = DBM.Store.state.masters.regions;
    const regionRows = [];
    const stateRows = [];
    const divisionRows = [];

    for (const [region, stateMap] of Object.entries(regionsMaster)) {
      const rDemands = demands.filter((d) => d.region === region);
      const rDemandQty = rDemands.reduce((a, d) => a + d.demandQty, 0);
      const rSentQty = rDemands.reduce((a, d) => a + d.deliveredQty, 0);
      const rBalanceQty = rDemands.reduce((a, d) => a + d.restQty, 0);
      const rPendingLines = rDemands.filter((d) => d.status !== "COMPLETED").length;

      regionRows.push({
        region,
        demandCount: rDemands.length,
        demandQty: rDemandQty,
        sentQty: rSentQty,
        balanceQty: rBalanceQty,
        pendingLines: rPendingLines,
        pct: rDemandQty > 0 ? Math.round((rSentQty / rDemandQty) * 100) : 0
      });

      for (const [state, divisions] of Object.entries(stateMap)) {
        const sDemands = rDemands.filter((d) => d.state === state);
        const sDemandQty = sDemands.reduce((a, d) => a + d.demandQty, 0);
        const sSentQty = sDemands.reduce((a, d) => a + d.deliveredQty, 0);
        const sBalanceQty = sDemands.reduce((a, d) => a + d.restQty, 0);
        const sPendingLines = sDemands.filter((d) => d.status !== "COMPLETED").length;

        stateRows.push({
          region,
          state,
          demandCount: sDemands.length,
          demandQty: sDemandQty,
          sentQty: sSentQty,
          balanceQty: sBalanceQty,
          pendingLines: sPendingLines,
          pct: sDemandQty > 0 ? Math.round((sSentQty / sDemandQty) * 100) : 0
        });

        for (const division of divisions) {
          const dDemands = sDemands.filter((d) => d.division === division);
          const dDemandQty = dDemands.reduce((a, d) => a + d.demandQty, 0);
          const dSentQty = dDemands.reduce((a, d) => a + d.deliveredQty, 0);
          const dBalanceQty = dDemands.reduce((a, d) => a + d.restQty, 0);
          const dPendingLines = dDemands.filter((d) => d.status !== "COMPLETED").length;

          let status = "NO DEMAND";
          if (dDemandQty > 0 && dBalanceQty === 0) status = "COMPLETED";
          else if (dSentQty > 0 && dBalanceQty > 0) status = "PARTIAL";
          else if (dDemandQty > 0) status = "PENDING";

          divisionRows.push({
            region,
            state,
            division,
            demandCount: dDemands.length,
            demandQty: dDemandQty,
            sentQty: dSentQty,
            balanceQty: dBalanceQty,
            pendingLines: dPendingLines,
            status,
            pct: dDemandQty > 0 ? Math.round((dSentQty / dDemandQty) * 100) : 0
          });
        }
      }
    }

    return { regionRows, stateRows, divisionRows };
  }

  /* Helper to decide which date a delivery belongs to */
  function getEffectiveDeliveryDate(demand, del, mode) {
    if (del.deliveryDate) return del.deliveryDate;
    if (mode === "strict") return "";
    // Smart mode: fall back to billDate, then demandDate
    return del.billDate || demand.demandDate || "";
  }

  function getMonthlyReport(year, modeOverride) {
    const mode = modeOverride || DBM.Store.state.settings.monthlyMode || "smart";
    const allDemands = (DBM.Store.state.demands || []).map(enrichDemand);
    const y = Number(year) || 2026;
    const months = [];

    const itemTypes = Object.keys(DBM.Store.state.masters.itemTypes);
    const regions = Object.keys(DBM.Store.state.masters.regions);

    // Flatten item catalog
    const allItems = [];
    for (const [type, names] of Object.entries(DBM.Store.state.masters.itemTypes)) {
      for (const name of names) {
        allItems.push({ itemType: type, itemName: name });
      }
    }

    // Track cumulative openings before Jan 1 of target year
    const yearStart = `${y}-01-01`;

    function monthEndStr(mIdx) {
      const lastDay = new Date(y, mIdx + 1, 0).getDate();
      return `${y}-${String(mIdx + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    }

    function monthKey(mIdx) {
      return `${y}-${String(mIdx + 1).padStart(2, "0")}`;
    }

    function getBalanceUpTo(cutoffDate, filterFn) {
      let demandSum = 0;
      let delSum = 0;
      let pendingLines = 0;

      for (const d of allDemands) {
        if (filterFn && !filterFn(d)) continue;
        const dDemIn = d.demandDate && d.demandDate <= cutoffDate ? d.demandQty : 0;
        let dDelIn = 0;
        for (const del of d.deliveries) {
          const eff = getEffectiveDeliveryDate(d, del, mode);
          if (eff && eff <= cutoffDate) {
            dDelIn += Math.max(0, Number(del.qty) || 0);
          }
        }
        const closeQty = d.closedAt && d.closedAt.slice(0, 10) <= cutoffDate
          ? Math.max(0, Number(d.closeQtyTotal) || 0)
          : 0;
        demandSum += dDemIn;
        delSum += dDelIn + closeQty;
        if (dDemIn > dDelIn + closeQty) pendingLines += 1;
      }

      return { balance: Math.max(0, demandSum - delSum), pendingLines };
    }

    function getItemBalanceUpTo(cutoffDate, itemType, itemName) {
      let demandSum = 0;
      let fulfilledSum = 0;
      let pendingLines = 0;
      for (const d of allDemands) {
        const itemRows = getDemandItemRows(d).filter((item) =>
          item.itemType === itemType && (!itemName || item.itemName === itemName)
        );
        if (!itemRows.length) continue;
        const demandIn = d.demandDate && d.demandDate <= cutoffDate
          ? itemRows.reduce((sum, item) => sum + item.demandQty, 0)
          : 0;
        let fulfilledIn = 0;
        for (const del of d.deliveries) {
          const eff = getEffectiveDeliveryDate(d, del, mode);
          if (!eff || eff > cutoffDate) continue;
          const row = itemRows.find((item) =>
            del.itemName === item.itemName
            || (!del.itemName && itemRows.length === 1 && item.itemName === itemRows[0].itemName)
          );
          if (row) fulfilledIn += Math.max(0, Number(del.qty) || 0);
        }
        if (d.closedAt && d.closedAt.slice(0, 10) <= cutoffDate) {
          fulfilledIn += itemRows.reduce((sum, item) => sum + item.closedQty, 0);
        }
        demandSum += demandIn;
        fulfilledSum += fulfilledIn;
        if (demandIn > fulfilledIn) pendingLines += 1;
      }
      return { balance: Math.max(0, demandSum - fulfilledSum), pendingLines };
    }

    const itemTypeMonthly = [];
    const itemNameMonthly = [];
    const regionMonthly = [];

    let totalDemandYear = 0;
    let totalDeliveryYear = 0;
    let sumPendingLines = 0;

    for (let m = 0; m < 12; m++) {
      const mk = monthKey(m);
      const mEnd = monthEndStr(m);
      const mStart = `${mk}-01`;

      let mDemand = 0;
      let mDelivery = 0;
      let mClose = 0;
      let fallbackUsed = false;

      for (const d of allDemands) {
        if ((d.demandDate || "").startsWith(mk)) mDemand += d.demandQty;
        if ((d.closedAt || "").startsWith(mk)) mClose += d.closeQtyTotal;
        for (const del of d.deliveries) {
          const eff = getEffectiveDeliveryDate(d, del, mode);
          if (eff && eff.startsWith(mk)) {
            mDelivery += Math.max(0, Number(del.qty) || 0);
            if (!del.deliveryDate && mode === "smart") fallbackUsed = true;
          }
        }
      }

      const endState = getBalanceUpTo(mEnd);
      const status =
        endState.balance === 0
          ? "CLEARED"
          : mDemand > 0 || mDelivery > 0
            ? "PENDING"
            : "OLD PENDING";

      months.push({
        monthIndex: m,
        monthDate: mStart,
        monthKey: mk,
        label: DBM.Utils.monthLabel(m),
        fullLabel: DBM.Utils.monthFullLabel(m) + " " + y,
        demandQty: mDemand,
        deliveryQty: mDelivery,
        closeQty: mClose,
        restAtEnd: endState.balance,
        pendingLines: endState.pendingLines,
        status,
        fallbackUsed
      });

      totalDemandYear += mDemand;
      totalDeliveryYear += mDelivery;
      sumPendingLines += endState.pendingLines;

      // 02 Item-Type Monthly Handover
      for (const type of itemTypes) {
        let tDem = 0;
        let tDel = 0;
        let tClose = 0;
        for (const d of allDemands) {
          const rows = getDemandItemRows(d).filter((item) => item.itemType === type);
          if ((d.demandDate || "").startsWith(mk)) {
            tDem += rows.reduce((sum, item) => sum + item.demandQty, 0);
          }
          for (const del of d.deliveries) {
            const eff = getEffectiveDeliveryDate(d, del, mode);
            if (eff && eff.startsWith(mk)) {
              const row = rows.find((item) =>
                del.itemName === item.itemName
                || (!del.itemName && rows.length === 1 && item.itemName === rows[0].itemName)
              );
              if (row) tDel += Math.max(0, Number(del.qty) || 0);
            }
            if ((d.closedAt || "").startsWith(mk)) {
              tClose += rows.reduce((sum, item) => sum + item.closedQty, 0);
            }
          }
        }
        const tEnd = getItemBalanceUpTo(mEnd, type);
        itemTypeMonthly.push({
          monthDate: mStart,
          monthKey: mk,
          monthLabel: DBM.Utils.monthLabel(m) + " " + y,
          itemType: type,
          demandQty: tDem,
          deliveryQty: tDel,
          closeQty: tClose,
          restAtEnd: tEnd.balance,
          pendingLines: tEnd.pendingLines
        });
      }

      // 03 Item-Name Monthly Details
      for (const it of allItems) {
        let iDem = 0;
        let iDel = 0;
        let iClose = 0;
        for (const d of allDemands) {
          const rows = getDemandItemRows(d).filter((item) =>
            item.itemType === it.itemType && item.itemName === it.itemName
          );
          if ((d.demandDate || "").startsWith(mk)) {
            iDem += rows.reduce((sum, item) => sum + item.demandQty, 0);
          }
          for (const del of d.deliveries) {
            const eff = getEffectiveDeliveryDate(d, del, mode);
            if (eff && eff.startsWith(mk)) {
              const row = rows.find((item) =>
                del.itemName === item.itemName
                || (!del.itemName && rows.length === 1 && item.itemName === rows[0].itemName)
              );
              if (row) iDel += Math.max(0, Number(del.qty) || 0);
            }
            if ((d.closedAt || "").startsWith(mk)) {
              iClose += rows.reduce((sum, item) => sum + item.closedQty, 0);
            }
          }
        }
        const iEnd = getItemBalanceUpTo(mEnd, it.itemType, it.itemName);
        itemNameMonthly.push({
          monthDate: mStart,
          monthKey: mk,
          monthLabel: DBM.Utils.monthLabel(m) + " " + y,
          itemType: it.itemType,
          itemName: it.itemName,
          demandQty: iDem,
          deliveryQty: iDel,
          closeQty: iClose,
          restAtEnd: iEnd.balance,
          pendingLines: iEnd.pendingLines
        });
      }

      // 04 Region Monthly Summary
      for (const reg of regions) {
        let rDem = 0;
        let rDel = 0;
        let rClose = 0;
        for (const d of allDemands) {
          if (d.region !== reg) continue;
          if ((d.demandDate || "").startsWith(mk)) rDem += d.demandQty;
          for (const del of d.deliveries) {
            const eff = getEffectiveDeliveryDate(d, del, mode);
            if (eff && eff.startsWith(mk)) rDel += Math.max(0, Number(del.qty) || 0);
          }
          if ((d.closedAt || "").startsWith(mk)) rClose += d.closeQtyTotal;
        }
        const rEnd = getBalanceUpTo(mEnd, (d) => d.region === reg);
        regionMonthly.push({
          monthDate: mStart,
          monthKey: mk,
          monthLabel: DBM.Utils.monthLabel(m) + " " + y,
          region: reg,
          demandQty: rDem,
          deliveryQty: rDel,
          closeQty: rClose,
          restAtEnd: rEnd.balance,
          pendingLines: rEnd.pendingLines
        });
      }
    }

    const closingState = getBalanceUpTo(`${y}-12-31`);

    return {
      year: y,
      mode,
      months,
      yearTotal: {
        demandQty: totalDemandYear,
        deliveryQty: totalDeliveryYear,
        closeQty: months.reduce((sum, month) => sum + month.closeQty, 0),
        restAtEnd: closingState.balance,
        pendingLinesSum: sumPendingLines,
        closingPendingLines: closingState.pendingLines,
        status: closingState.balance === 0 ? "CLEARED" : "BALANCE PENDING"
      },
      itemTypeMonthly,
      itemNameMonthly,
      regionMonthly,
      hasFallbackDates: months.some((m) => m.fallbackUsed),
      openingBeforeYear: getBalanceUpTo(new Date(y, 0, 0).toISOString().slice(0, 10)).balance,
      allDemandsCount: allDemands.length,
      yearStart
    };
  }

  function getBoxMatrix(demands) {
    const boxDemands = demands.filter((d) => d.itemType === "BOX");
    const boxRows = boxDemands.flatMap(getDemandItemRows).filter((item) => item.itemType === "BOX");
    const defs = [
      { code: "U", name: "Umoomi Box", short: "Umoomi" },
      { code: "M", name: "Mini Box", short: "Mini" },
      { code: "S", name: "Small Box", short: "Small" },
      { code: "K", name: "Khusoosi Box", short: "Khusoosi" }
    ];

    const types = defs.map((def) => {
      const matched = boxRows.filter((item) => item.itemName === def.name);
      const demand = matched.reduce((a, item) => a + item.demandQty, 0);
      const delivery = matched.reduce((a, item) => a + item.deliveredQty, 0);
      const closed = matched.reduce((a, item) => a + item.closedQty, 0);
      const rest = matched.reduce((a, item) => a + item.restQty, 0);
      return Object.assign({}, def, {
        count: matched.length,
        demand,
        delivery,
        closed,
        rest,
        pct: demand > 0 ? Math.round((delivery / demand) * 100) : 0
      });
    });

    const totalDemand = boxRows.reduce((a, item) => a + item.demandQty, 0);
    const totalDelivery = boxRows.reduce((a, item) => a + item.deliveredQty, 0);
    const totalClosed = boxRows.reduce((a, item) => a + item.closedQty, 0);
    const totalRest = boxRows.reduce((a, item) => a + item.restQty, 0);

    return {
      types,
      total: {
        code: "T",
        name: "TOTAL",
        short: "All BOX",
        count: boxRows.length,
        demand: totalDemand,
        delivery: totalDelivery,
        closed: totalClosed,
        rest: totalRest,
        pct: totalDemand > 0 ? Math.round((totalDelivery / totalDemand) * 100) : 0
      },
      records: boxDemands
    };
  }

  function getAllItemsSummary(demands) {
    const itemTypesMaster = DBM.Store.state.masters.itemTypes;
    const categories = [];

    let grandDemand = 0;
    let grandDelivery = 0;
    let grandClosed = 0;
    let grandRest = 0;
    let grandItemCount = 0;
    let activeItemCount = 0;

    for (const [type, names] of Object.entries(itemTypesMaster)) {
      let cDemand = 0;
      let cDelivery = 0;
      let cClosed = 0;
      let cRest = 0;
      const items = [];

      for (const name of names) {
        const matched = demands.flatMap(getDemandItemRows).filter((item) => item.itemType === type && item.itemName === name);
        const demandQty = matched.reduce((a, item) => a + item.demandQty, 0);
        const deliveryQty = matched.reduce((a, item) => a + item.deliveredQty, 0);
        const closedQty = matched.reduce((a, item) => a + item.closedQty, 0);
        const restQty = matched.reduce((a, item) => a + item.restQty, 0);
        let status = "No Demand";
        if (demandQty > 0 && restQty === 0 && matched.some((item) => item.closedQty > 0)) status = "Closed";
        else if (demandQty > 0 && restQty === 0) status = "Completed";
        else if (deliveryQty > 0 && restQty > 0) status = "Partial";
        else if (demandQty > 0) status = "Pending";

        if (demandQty > 0) activeItemCount += 1;

        cDemand += demandQty;
        cDelivery += deliveryQty;
        cClosed += closedQty;
        cRest += restQty;

        items.push({
          itemType: type,
          itemName: name,
          orderCount: matched.length,
          demandQty,
          deliveryQty,
          closedQty,
          restQty,
          status
        });
      }

      grandDemand += cDemand;
      grandDelivery += cDelivery;
      grandClosed += cClosed;
      grandRest += cRest;
      grandItemCount += names.length;

      categories.push({
        itemType: type,
        itemCount: names.length,
        demandQty: cDemand,
        deliveryQty: cDelivery,
        closedQty: cClosed,
        restQty: cRest,
        pct: cDemand > 0 ? Math.round((cDelivery / cDemand) * 100) : 0,
        items
      });
    }

    return {
      categories,
      grandTotal: {
        demandQty: grandDemand,
        deliveryQty: grandDelivery,
        closedQty: grandClosed,
        restQty: grandRest,
        itemCount: grandItemCount,
        activeItemCount,
        pct: grandDemand > 0 ? Math.round((grandDelivery / grandDemand) * 100) : 0
      }
    };
  }

  function getVendorPerformance(demands) {
    const vendorsMaster = DBM.Store.state.masters.vendors || [];
    const seen = new Set();
    const rows = [];

    const allNames = [];
    for (const v of vendorsMaster) {
      allNames.push(v.name);
      seen.add(v.name);
    }
    for (const d of demands) {
      if (d.vendor && !seen.has(d.vendor)) {
        allNames.push(d.vendor);
        seen.add(d.vendor);
      }
    }

    for (const name of allNames) {
      const meta = vendorsMaster.find((v) => v.name === name) || { name, city: "", phone: "", email: "", notes: "" };
      const vDemands = demands.filter((d) => d.vendor === name);
      const demandQty = vDemands.reduce((a, d) => a + d.demandQty, 0);
      const deliveredQty = vDemands.reduce((a, d) => a + d.deliveredQty, 0);
      const closedQty = vDemands.reduce((a, d) => a + d.closeQtyTotal, 0);
      const restQty = vDemands.reduce((a, d) => a + d.restQty, 0);
      const openOrders = vDemands.filter((d) => d.status !== "COMPLETED").length;
      const overdueOrders = vDemands.filter((d) => d.isOverdue).length;
      const turns = vDemands.filter((d) => d.turnaroundDays !== null).map((d) => d.turnaroundDays);
      const avgTurnaround = turns.length ? Math.round(turns.reduce((a, b) => a + b, 0) / turns.length) : null;

      rows.push({
        name,
        city: meta.city,
        phone: meta.phone,
        email: meta.email,
        notes: meta.notes,
        orderCount: vDemands.length,
        openOrders,
        overdueOrders,
        demandQty,
        deliveredQty,
        closedQty,
        restQty,
        pct: demandQty > 0 ? Math.round((deliveredQty / demandQty) * 100) : 0,
        avgTurnaround
      });
    }

    return rows.sort((a, b) => b.demandQty - a.demandQty || a.name.localeCompare(b.name));
  }

  DBM.Analytics = {
    enrichDemand,
    getEnrichedDemands,
    getKPIs,
    getGeoSummaries,
    getMonthlyReport,
    getBoxMatrix,
    getAllItemsSummary,
    getVendorPerformance
  };
})(window.DBM);
