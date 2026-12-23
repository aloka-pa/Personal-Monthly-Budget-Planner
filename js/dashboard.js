// ============================================================
// dashboard.js - full history in three tabs: Monthly summary,
// Spending and Savings (#summary / #spending / #savings).
// ============================================================
// Everything is read once, then each tab is drawn from it. Each tab
// has its own Year filter, which always starts on All years. Series
// hidden by clicking the legend are remembered per user and chart in
// this browser.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const M = window.WalletCheckMath;
  const TABS = [["summary", "Monthly summary"], ["spending", "Spending"], ["savings", "Savings"]];
  const ALL = "all";
  const LINE_COLOR = "#6e6e73";

  const tabFromHash = () => (TABS.find(([key]) => `#${key}` === window.location.hash) || TABS[0])[0];
  const years = { spending: ALL, savings: ALL, summary: ALL };
  let tab = tabFromHash();
  let userId = "anon";
  let entries = [];
  let goals = [];
  let months = [];
  let chart = null;

  // ---------- Remembered legend choices ----------
  const hiddenKey = (name) => `wc-dashboard-hidden-${name}-${userId}`;
  function readHidden(name) {
    try {
      const saved = JSON.parse(localStorage.getItem(hiddenKey(name)) || "[]");
      return new Set(Array.isArray(saved) ? saved : []);
    } catch (error) { return new Set(); }
  }
  // seriesKey keeps the running-total line's choice when its label changes with the year.
  const seriesKey = (dataset) => dataset.seriesKey || dataset.label;
  const applyHidden = (name, datasets) => {
    const hidden = readHidden(name);
    return datasets.map((dataset) => ({ ...dataset, hidden: hidden.has(seriesKey(dataset)) }));
  };
  function legend(name) {
    return {
      onClick(event, item, box) {
        window.Chart.defaults.plugins.legend.onClick.call(this, event, item, box);
        // Series not drawn right now keep their saved state.
        const hidden = readHidden(name);
        box.chart.data.datasets.forEach((dataset, index) => {
          if (box.chart.isDatasetVisible(index)) hidden.delete(seriesKey(dataset));
          else hidden.add(seriesKey(dataset));
        });
        try { localStorage.setItem(hiddenKey(name), JSON.stringify([...hidden])); } catch (error) { /* Not remembered. */ }
      },
    };
  }

  // ---------- Data for the chosen year ----------
  const shownMonths = (name) => (years[name] === ALL ? months : months.filter((m) => m.startsWith(years[name])));
  const label = (key) => M.monthName(key, "short");
  const periodText = (name) => (years[name] === ALL ? "so far" : `in ${years[name]}`);

  // One series per category that has data in these months: [{ look, values, total }].
  function series(kind, keys) {
    const position = new Map(keys.map((key, index) => [key, index]));
    const map = new Map();
    entries.forEach((e) => {
      if (e.kind !== kind || !position.has(e.month)) return;
      const id = String(e.categoryId);
      if (!map.has(id)) map.set(id, { look: e.look, values: keys.map(() => 0) });
      const values = map.get(id).values;
      values[position.get(e.month)] = M.cents(values[position.get(e.month)] + e.amount);
    });
    return [...map.values()].map((s) => ({ ...s, total: M.total(s.values, (v) => v) }))
      .sort((a, b) => a.look.name.localeCompare(b.look.name));
  }

  // ---------- Charts ----------
  function drawChart(name) {
    if (chart) { chart.destroy(); chart = null; }
    const canvas = document.getElementById("dashChart");
    if (!canvas) return;
    if (typeof window.Chart === "undefined") {
      canvas.replaceWith(Object.assign(document.createElement("p"), { className: "mute", textContent: "The chart could not be loaded. Check your connection and reload." }));
      return;
    }
    window.Chart.defaults.font.family = '"Figtree", "Segoe UI", sans-serif';
    window.Chart.defaults.color = "#626c85";
    const keys = shownMonths(name);
    const list = series(name === "spending" ? "expense" : "saving", keys);
    const shared = {
      responsive: true, animation: false, interaction: { mode: "index", intersect: false },
      plugins: { legend: legend(name), tooltip: { callbacks: { label: (item) => `${item.dataset.label}: ${UI.money(item.parsed.y)}` } } },
    };
    if (name === "spending") {
      chart = new window.Chart(canvas, {
        type: "line",
        data: { labels: keys.map(label), datasets: applyHidden(name, list.map((s) => ({ label: s.look.name, data: s.values, borderColor: s.look.color, backgroundColor: s.look.color, tension: 0.25, fill: false }))) },
        options: { ...shared, scales: { x: { grid: { color: "#e0e3ea" } }, y: { beginAtZero: true, grid: { color: "#e0e3ea" } } } },
      });
      return;
    }
    let running = 0;
    const cumulative = keys.map((_, i) => (running = M.cents(running + M.total(list, (s) => s.values[i]))));
    chart = new window.Chart(canvas, {
      data: {
        labels: keys.map(label),
        datasets: applyHidden(name, [
          ...list.map((s) => ({ type: "bar", label: s.look.name, data: s.values, backgroundColor: s.look.color, borderRadius: 4, stack: "savings", yAxisID: "y", order: 2 })),
          {
            type: "line", label: years.savings === ALL ? "Total saved to date" : `Total saved in ${years.savings}`, seriesKey: "Total saved to date",
            data: cumulative, borderColor: LINE_COLOR, backgroundColor: LINE_COLOR, borderDash: [6, 4], tension: 0.25, fill: false, yAxisID: "total", order: 1,
          },
        ]),
      },
      options: {
        ...shared,
        scales: {
          x: { stacked: true, grid: { color: "#eef1f6" } },
          y: { stacked: true, beginAtZero: true, grid: { color: "#e6eaf2" }, title: { display: true, text: "Saved per month" } },
          total: { position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: "Total saved" } },
        },
      },
    });
  }

  // ---------- Tabs ----------
  function spendingMarkup() {
    const keys = shownMonths("spending");
    const list = series("expense", keys);
    if (!list.length) return `<section class="box">${UI.blank("graph-up", `No spending recorded ${periodText("spending")}`, "Expenses you add will be charted here by category.")}</section>`;
    const total = M.total(list, (s) => s.total);
    const parts = UI.shares(list.map((s) => ({ label: s.look.name, color: s.look.color, value: s.total, look: s.look })));
    return `<div class="grid"><section class="box s12"><div class="head top"><h2>Spending by category</h2><div class="dash-figures"><div><div class="mute small">Total</div><b>${UI.money(total)}</b></div><div><div class="mute small">Monthly average</div><b>${UI.money(Math.round(total / keys.length))}</b></div></div></div>
        <div class="dash-chart"><canvas id="dashChart" height="100" role="img" aria-label="Line chart of monthly spending per category. The same figures are in the table below."></canvas></div></section>
      <section class="box s4"><div class="head"><h2>Where it went</h2></div><div style="display:grid;place-items:center;padding:8px 0">${UI.pie(parts, "lg")}</div></section>
      <section class="box s8"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Category</th><th>Total</th><th>Monthly average</th><th>Share</th></tr></thead><tbody>${parts.map((p) => `<tr><td><span class="nm">${UI.icon(p.look)}${UI.esc(p.label)}</span></td><td><b>${UI.num(p.value)}</b></td><td>${UI.whole(p.value / keys.length)}</td><td>${p.percent || "under 1"}%</td></tr>`).join("")}</tbody></table></div></section></div>`;
  }

  function savingsMarkup() {
    const saved = M.total(goals, (g) => g.saved);
    const target = M.total(goals, (g) => g.target);
    const percent = target ? (saved / target) * 100 : 0;
    const list = series("saving", shownMonths("savings"));
    return `<section class="box" style="margin-bottom:16px"><div class="head"><div><h2>Financial goals</h2><p class="mute small">Overall savings progress, all time</p></div><a class="pill" href="financial-goals.html">View goals</a></div>
        <div class="dash-goals"><div><b>${percent.toFixed(1)}%</b> <span class="mute">complete</span></div><div><div class="track" role="progressbar" aria-label="Overall goal progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(percent))}"><span style="width:${Math.min(100, percent)}%;background:var(--color-green)"></span></div><div class="ends small" style="margin-top:8px"><span>Saved: <b>${UI.money(saved)}</b></span><span>Target: <b>${UI.money(target)}</b></span></div></div></div></section>
      <section class="box"><div class="head top"><div><h2>Savings by category over time</h2><p class="mute small">Bars show each month's savings by category. The line shows your running total.</p></div>${yearMarkup()}</div>
        ${list.length ? '<div class="dash-chart"><canvas id="dashChart" height="100" role="img" aria-label="Bar chart of monthly savings per category with a running total line"></canvas></div>' : UI.blank("piggy-bank", `No savings recorded ${periodText("savings")}`, "Add an entry as Saving and it will be charted here.")}</section>`;
  }

  function monthCard(key) {
    const list = entries.filter((e) => e.month === key);
    const totals = M.monthTotals(list);
    const parts = M.monthSplit(totals);
    const spent = new Map();
    list.filter((e) => e.kind === "expense").forEach((e) => {
      const item = spent.get(e.categoryId) || { look: e.look, value: 0 };
      item.value = M.cents(item.value + e.amount);
      spent.set(e.categoryId, item);
    });
    const top = [...spent.values()].sort((a, b) => b.value - a.value).slice(0, 3);
    const chip = totals.balance < 0 ? UI.tag("rose", "Overspent")
      : totals.saving && totals.income ? UI.tag("mint", `Saved ${Math.round((totals.saving / totals.income) * 100)}% of income`) : "";
    const body = parts.some((p) => p.value > 0)
      ? `<div class="mc">${UI.pie(parts)}<div>${UI.swatch(UI.PIE.expense, "Expenses", totals.expense)}${UI.swatch(UI.PIE.left, "Remaining", totals.balance)}${UI.swatch(UI.PIE.saving, "Savings", totals.saving)}</div>
         <div class="top3" role="group" aria-label="Most spent on">${top.map((t) => `<div>${UI.icon(t.look)}<span>${UI.esc(t.look.name)}</span><b>${UI.num(t.value)}</b></div>`).join("") || '<span class="mute small">No expenses</span>'}</div></div>`
      : '<p class="mute" style="padding:30px 0">Nothing recorded this month.</p>';
    return `<section class="box"><div class="head"><h2>${M.monthName(key, "short")}</h2>${chip}</div>${body}</section>`;
  }

  function summaryMarkup() {
    const keys = shownMonths("summary");
    const bySource = new Map();
    entries.filter((e) => e.kind === "income" && keys.includes(e.month)).forEach((e) => {
      const part = bySource.get(e.source) || { label: e.source, color: e.look.color, value: 0 };
      part.value = M.cents(part.value + e.amount);
      bySource.set(e.source, part);
    });
    const parts = UI.shares([...bySource.values()]);
    return `<div class="months">${[...keys].reverse().map(monthCard).join("")}</div>
      ${parts.length ? `<section class="box" style="margin-top:16px;max-width:560px"><div class="head"><h2>Where income came from ${years.summary === ALL ? "" : `in ${years.summary}`}</h2><b>${UI.money(M.total(parts, (p) => p.value))}</b></div><div class="pie-row">${UI.pie(parts)}<div>${parts.map((p) => UI.swatch(p.color, `${p.label}, ${p.percent || "under 1"}%`, p.value)).join("")}</div></div></section>` : ""}`;
  }

  function yearMarkup() {
    const list = [...new Set(months.map((m) => m.slice(0, 4)))].reverse();
    return `<select class="field auto" id="yearFilter" aria-label="Year"><option value="${ALL}">All years</option>${list.map((y) => `<option ${y === years[tab] ? "selected" : ""}>${y}</option>`).join("")}</select>`;
  }

  function draw() {
    const body = { spending: spendingMarkup, savings: savingsMarkup, summary: summaryMarkup }[tab]();
    document.getElementById("view").innerHTML = `<div class="bar">${UI.segment("tab", TABS, tab)}${tab === "savings" ? "" : yearMarkup()}</div>${body}`;
    drawChart(tab);
  }

  Data.page(async () => {
    const [user, allEntries, allGoals] = await Promise.all([Data.user(), Data.entries(), Data.goals()]);
    return () => {
      userId = user.id;
      entries = allEntries;
      goals = allGoals;
      // From the first recorded month through the current one.
      const now = M.monthKey(new Date());
      const used = [...entries.map((e) => e.month), now].sort();
      months = [];
      for (let key = used[0]; key <= now; key = M.addMonths(key, 1)) months.push(key);
      draw();
    };
  });

  document.getElementById("view").addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (!button) return;
    tab = button.dataset.tab;
    history.replaceState(null, "", `#${tab}`);
    draw();
    document.querySelector(`[data-tab="${tab}"]`).focus();
  });
  document.getElementById("view").addEventListener("change", (event) => {
    if (event.target.id !== "yearFilter") return;
    years[tab] = event.target.value;
    draw();
    document.getElementById("yearFilter").focus();
  });
  window.addEventListener("hashchange", () => { tab = tabFromHash(); if (months.length) draw(); });
})();
