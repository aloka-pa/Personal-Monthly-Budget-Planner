// ============================================================
// transactions.js - every income, expense and saving counted in
// the viewed month: search, filter, edit, list and calendar.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const Month = window.WalletCheckMonth;
  const M = window.WalletCheckMath;
  const FILTERS = [["all", "All"], ["expense", "Expenses"], ["saving", "Savings"], ["income", "Income"]];
  const PAY_ICONS = { "Debit Card": "credit-card", "Credit Card": "credit-card-2-front", Cash: "cash", "Bank Transfer": "bank" };
  const VIEW_KEY = "expenseViewPreference";
  // A day's money out as a share of the month's budget.
  const DAY_LEVELS = { low: 2, moderate: 5 };

  let entries = [];
  let budgetTotal = 0;
  let previousIncome = false;
  let filter = "all";
  let query = "";
  let layout = localStorage.getItem(VIEW_KEY) === "calendar" ? "calendar" : "list";

  const sign = (entry) => (entry.kind === "income" ? "+" : "-");
  const signed = (value) => (value === 0 ? "0" : `${value > 0 ? "+" : "-"}${UI.num(Math.abs(value))}`);

  function rowMarkup(entry) {
    const income = entry.kind === "income";
    const name = entry.note || entry.look.name;
    const paid = income
      ? '<i class="bi bi-arrow-down-left" aria-hidden="true"></i>Received'
      : entry.pay ? `<i class="bi bi-${PAY_ICONS[entry.pay] || "wallet2"}" aria-hidden="true"></i>${UI.esc(entry.pay)}` : "";
    return `<button type="button" class="tx-row" data-edit="${entry.kind}:${UI.esc(entry.id)}" title="Edit">
      ${UI.icon(entry.look)}<b>${UI.esc(name)}</b>
      <span>${UI.chip(entry.look)}${entry.kind === "saving" ? ` ${UI.tag("mint", "Saving")}` : ""}</span>
      <span class="tx-pay">${paid}</span>
      <span class="amt ${income ? "in" : ""}">${sign(entry)}${UI.num(entry.amount)}</span></button>`;
  }

  function dayTitle(key) {
    if (!key) return "Date not recorded";
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    if (key === M.dateKey(today)) return "Today";
    if (key === M.dateKey(yesterday)) return "Yesterday";
    return M.parseDay(key).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" });
  }

  function listMarkup(shown) {
    if (!shown.length) {
      return entries.length
        ? UI.blank("search", "No transactions match", "Try another word or filter.")
        : UI.blank("list-ul", `Nothing recorded in ${Month.name()}`, "Add an expense, a saving or an income to get started.", '<button type="button" class="pill go" data-add-new>Add the first one</button>');
    }
    const days = [...new Set(shown.map((e) => e.date))];
    return days.map((day) => {
      const group = shown.filter((e) => e.date === day);
      const net = M.total(group, (e) => (e.kind === "income" ? e.amount : -e.amount));
      return `<div class="tx-day"><span>${dayTitle(day)}</span><span>${signed(net)}</span></div>${group.map(rowMarkup).join("")}`;
    }).join("");
  }

  function dayTone(amount) {
    if (!(budgetTotal > 0) || amount <= 0) return "";
    const percent = (amount / budgetTotal) * 100;
    return percent <= DAY_LEVELS.low ? "t-mint" : percent <= DAY_LEVELS.moderate ? "t-butter" : "t-rose";
  }

  // Money out per real date. An entry dated outside the month but counted
  // toward it still gets a cell, so whole weeks are added to reach it.
  function calendarMarkup(shown) {
    const out = shown.filter((e) => e.kind !== "income" && e.date);
    const month = Month.first();
    const dates = [month, `${month.slice(0, 8)}${M.daysInMonth(month)}`, ...out.map((e) => e.date)].sort();
    const start = M.parseDay(dates[0]);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = M.parseDay(dates[dates.length - 1]);
    end.setDate(end.getDate() + ((7 - end.getDay()) % 7));
    const today = M.dateKey(new Date());
    let cells = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="cal-name">${d}</div>`).join("");
    for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
      const key = M.dateKey(day);
      const inside = key.slice(0, 7) === month.slice(0, 7);
      const amount = M.total(out.filter((e) => e.date === key));
      if (!inside && !amount) { cells += '<div class="cal-cell outside" aria-hidden="true"></div>'; continue; }
      const label = inside ? day.getDate() : day.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      cells += `<button type="button" class="cal-cell ${inside ? "" : "outside"} ${key === today ? "today" : ""} ${dayTone(amount)}" data-day="${key}" aria-label="${M.dayName(key)}, ${UI.num(amount)} out"><span>${label}</span><b>${amount ? UI.num(amount) : ""}</b></button>`;
    }
    const key = budgetTotal > 0
      ? `<div class="cal-key small mute"><span>Share of the month's budget spent in a day:</span>${UI.tag("mint", "Up to 2%")}${UI.tag("butter", "Up to 5%")}${UI.tag("rose", "Over 5%")}</div>`
      : '<p class="small mute" style="margin-top:14px">Set a budget to see each day coloured by how much of it was used.</p>';
    return `<div class="cal">${cells}</div>${key}`;
  }

  function sideMarkup(shown) {
    const totals = M.monthTotals(shown);
    const lines = [["income", "Income", "blue", "+"], ["expense", "Expenses", "rose", "-"], ["saving", "Savings", "mint", "-"]]
      .filter(([kind]) => filter === "all" || filter === kind)
      .map(([kind, label, tone, mark]) => `<div class="leg"><span class="mute">${label}</span><b class="solid t-${tone}">${totals[kind] ? mark : ""}${UI.num(totals[kind])}</b></div>`).join("");
    const groups = new Map();
    shown.filter((e) => (filter === "income" ? e.kind === "income" : e.kind !== "income")).forEach((e) => {
      const part = groups.get(e.look.name) || { label: e.look.name, color: e.look.color, value: 0 };
      part.value = M.cents(part.value + e.amount);
      groups.set(e.look.name, part);
    });
    const parts = UI.shares([...groups.values()]);
    return `<section class="box"><div class="head" style="margin-bottom:8px"><h2>Shown here</h2><span class="mute small">${shown.length} ${shown.length === 1 ? "entry" : "entries"}</span></div>${lines}</section>
      ${parts.length ? `<section class="box"><div class="head"><h2>${filter === "income" ? "By source" : "Money out by category"}</h2></div><div class="pie-stack">${UI.pie(parts, "md")}<div>${parts.map((p) => UI.swatch(p.color, `${p.label}, ${p.percent}%`, p.value)).join("")}</div></div></section>` : ""}`;
  }

  function visible() {
    const words = query.trim().toLowerCase();
    return entries.filter((e) => (filter === "all" || e.kind === filter) &&
      `${e.note} ${e.look.name} ${e.pay} ${e.amount}`.toLowerCase().includes(words));
  }

  // Search redraws only the results, so typing never loses focus.
  function drawResults() {
    const shown = visible();
    document.getElementById("txMain").innerHTML = layout === "calendar" ? calendarMarkup(shown) : listMarkup(shown);
    document.getElementById("txSide").innerHTML = sideMarkup(shown);
  }

  function draw(view) {
    const offerCopy = previousIncome && !entries.some((e) => e.kind === "income");
    view.innerHTML = `
      ${offerCopy ? `<div class="notice"><i class="bi bi-arrow-repeat" aria-hidden="true"></i><span>No income recorded for ${UI.esc(Month.label())} yet.</span><button type="button" class="link" data-copy-income>Copy last month's income</button></div>` : ""}
      <div class="grid"><section class="box s8">
        <div class="head" style="flex-wrap:wrap">${UI.segment("filter", FILTERS, filter)}
          <div class="tx-tools"><input class="field" id="txSearch" type="search" placeholder="Search transactions" aria-label="Search transactions" value="${UI.esc(query)}">
          ${UI.segment("layout", [["list", "List"], ["calendar", "Calendar"]], layout)}</div></div>
        <div id="txMain"></div></section>
      <div class="s4 stack sticky" id="txSide"></div></div>`;
    drawResults();
  }

  // A calendar day: its entries, each opening for edit, and an add button.
  function openDay(key) {
    const list = visible().filter((e) => e.date === key && e.kind !== "income");
    UI.form({
      title: M.dayName(key),
      after: `${list.map((e) => `<button type="button" class="entry" style="width:calc(100% + 20px);text-align:left" data-edit="${e.kind}:${e.id}">${UI.icon(e.look)}<span class="t"><b>${UI.esc(e.note || e.look.name)}</b><small>${UI.esc([e.look.name, e.kind === "saving" ? "Saving" : "", e.pay].filter(Boolean).join(", "))}</small></span><span class="amt">${UI.num(e.amount)}</span></button>`).join("") || '<p class="mute">Nothing recorded on this day.</p>'}
        ${list.length ? `<div class="leg" style="margin-top:8px;padding-top:10px;border-top:1px solid var(--border)"><b>Total out</b><b>${UI.money(M.total(list))}</b></div>` : ""}
        <button type="button" class="pill" data-add-day="${key}" style="margin-top:16px;width:100%"><i class="bi bi-plus-lg" aria-hidden="true"></i>Add on this day</button>`,
      onClick(button) {
        UI.closeForm();
        if (button.dataset.addDay) window.WalletCheckAdd.open({ date: button.dataset.addDay });
        else edit(button.dataset.edit);
      },
    });
  }

  function edit(ref) {
    const entry = entries.find((e) => `${e.kind}:${e.id}` === ref);
    if (entry) window.WalletCheckAdd.open({ entry });
  }

  Data.page(async () => {
    const month = Month.first();
    const before = M.addMonths(month, -1);
    const [list, budgets, categories] = await Promise.all([Data.entries(before, month), Data.budgets(month), Data.categories()]);
    return (view) => {
      entries = list.filter((e) => e.month === month);
      previousIncome = list.some((e) => e.month === before && e.kind === "income");
      budgetTotal = M.total(categories.filter((c) => c.include), (c) => budgets.get(c.id));
      draw(view);
    };
  });

  const view = document.getElementById("view");
  view.addEventListener("input", (event) => {
    if (event.target.id !== "txSearch") return;
    query = event.target.value;
    drawResults();
  });
  view.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { filter: nextFilter, layout: nextLayout, edit: ref, day } = button.dataset;
    if (nextFilter) { filter = nextFilter; draw(view); }
    else if (nextLayout) { layout = nextLayout; localStorage.setItem(VIEW_KEY, layout); draw(view); }
    else if (ref) edit(ref);
    else if (day) openDay(day);
    else if ("copyIncome" in button.dataset) window.WalletCheckAdd.copyIncome();
    else if ("addNew" in button.dataset) window.WalletCheckAdd.open();
  });
})();
