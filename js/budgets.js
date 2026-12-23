// ============================================================
// budgets.js - what is left this month, and a one-screen setup.
// ============================================================
// budgets.html        the month's figures
// budgets.html#edit   the setup screen
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const Month = window.WalletCheckMonth;
  const M = window.WalletCheckMath;
  let data;
  let drawnMonth;
  const editing = () => window.location.hash === "#edit";

  const statusTag = (spent, budget) => {
    const status = M.budgetStatus(spent, budget);
    return UI.tag(status.tone, status.text);
  };
  const usedText = (spent, budget) => `${Math.round(M.budgetStatus(spent, budget).percent)}%`;

  function dayTile(summary) {
    if (summary.days) return UI.tile("blue", "calendar-day", `Per day for ${summary.days} ${summary.days === 1 ? "day" : "days"}`, UI.money(Math.floor(summary.perDay)));
    return UI.tile("blue", "calendar-day", "Spent per day", UI.money(Math.round(summary.spent / M.daysInMonth(Month.first()))));
  }

  function emptyMarkup() {
    const last = data.lastMonth;
    return `<section class="box">${UI.blank("pie-chart", `No budget for ${Month.name()} yet`,
      last ? `Start from your ${M.monthName(last)} budget, or set new amounts.` : "Choose an amount for each category. Suggestions come from what you usually spend.",
      `${last ? '<button type="button" class="pill go" data-act="last">Use my last budget</button> ' : ""}<button type="button" class="pill ${last ? "" : "go"}" data-act="edit">Set up a budget</button>`)}</section>`;
  }

  function unbudgetedMarkup(list) {
    if (!list.length) return "";
    return `<div class="head" style="margin:22px 0 4px"><h2>Not budgeted</h2><span class="mute small">Counted in your balance, not in a budget</span></div>
      ${list.map(({ category, spent }) => `<div class="entry">${UI.icon(category)}<div class="t"><b>${UI.esc(category.name)}</b><small>${UI.num(spent)} spent</small></div><button type="button" class="link" data-act="edit" data-focus="${category.id}">Set budget</button></div>`).join("")}`;
  }

  function overviewMarkup() {
    const s = data.summary;
    if (!s.hasBudget) return emptyMarkup() + (s.unbudgeted.length ? `<section class="box" style="margin-top:16px;padding-top:2px">${unbudgetedMarkup(s.unbudgeted)}</section>` : "");
    const rows = [...s.rows].sort((a, b) => M.budgetStatus(b.spent, b.budget).percent - M.budgetStatus(a.spent, a.budget).percent);
    const used = UI.shares([{ label: "Spent", value: s.spent, color: UI.PIE.expense }, { label: "Remaining", value: Math.max(0, s.left), color: UI.PIE.left }]);
    const spentBy = UI.shares(s.rows.map((r) => ({ label: r.category.name, color: r.category.color, value: r.spent })));
    const days = (n) => `${n} ${n === 1 ? "day" : "days"}`;
    return `<div class="tiles">
        ${UI.tile("slate", "clipboard-check", "Budget", UI.money(s.budget))}
        ${UI.tile("rose", "arrow-up-right", "Spent", UI.money(s.spent))}
        ${s.left < 0 ? UI.tile("rose", "exclamation-lg", "Over by", UI.money(-s.left)) : UI.tile("butter", "wallet2", "Remaining", UI.money(s.left))}
        ${dayTile(s)}
      </div>
      <div class="grid"><section class="box s8"><div class="head"><h2>Categories</h2><button type="button" class="link" data-act="edit">Edit budget</button></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Category</th><th>Budget</th><th>Spent</th><th>Remaining</th><th>Used</th><th>Status</th></tr></thead>
        <tbody>${rows.map(({ category, budget, spent }) => `<tr><td><span class="nm">${UI.icon(category)}<span>${UI.esc(category.name)}${category.include ? "" : '<br><span class="mute small" style="font-weight:500">Not in totals</span>'}</span></span></td><td>${UI.num(budget)}</td><td>${UI.num(spent)}</td><td class="${spent > budget ? "out" : ""}"><b>${UI.num(budget - spent)}</b></td><td>${usedText(spent, budget)}</td><td>${statusTag(spent, budget)}</td></tr>`).join("")}</tbody>
        <tfoot><tr><td>Total</td><td>${UI.num(s.budget)}</td><td>${UI.num(s.spent)}</td><td>${UI.num(s.left)}</td><td>${usedText(s.spent, s.budget)}</td><td>${statusTag(s.spent, s.budget)}</td></tr></tfoot></table></div>
        ${unbudgetedMarkup(s.unbudgeted)}</section>
      <div class="s4 stack"><section class="box"><div class="head"><h2>Spent and remaining</h2></div><div class="pie-row">${used.length ? UI.pie(used) : ""}<div>
          ${UI.swatch(UI.PIE.expense, "Spent", s.spent)}${UI.swatch(UI.PIE.left, s.left < 0 ? "Over by" : "Remaining", Math.abs(s.left))}
          <div class="leg" style="border-top:1px solid var(--border);margin-top:6px;padding-top:8px"><span class="mute">Streak</span><button type="button" class="link" id="streakOpen" aria-haspopup="dialog">${days(data.streak)}</button></div></div></div></section>
        ${spentBy.length ? `<section class="box"><div class="head"><h2>Spent by category</h2></div><div class="pie-stack">${UI.pie(spentBy, "md")}<div>${spentBy.map((p) => UI.swatch(p.color, `${p.label}, ${p.percent}%`, p.value)).join("")}</div></div></section>` : ""}</div></div>`;
  }

  // ---------- Setup ----------
  const inputs = () => [...document.querySelectorAll("[data-budget]")];

  function setupMarkup() {
    const list = data.categories.filter((c) => !c.hidden || data.budgets.has(c.id));
    return `<div class="grid"><section class="box s7"><div class="head top"><div><h2>Set your ${UI.esc(Month.name())} budget</h2><p class="mute small">Suggestions are your average over the last three complete months, savings left out.</p></div><button type="button" class="link" data-act="useAll" ${data.suggested.size ? "" : "hidden"}>Use all suggestions</button></div>
      ${list.map((c) => {
        const hint = data.suggested.get(c.id);
        return `<div class="plan-row">${UI.icon(c)}<b>${UI.esc(c.name)}</b><button type="button" class="link small" data-suggest="${c.id}" ${hint ? "" : 'style="visibility:hidden"'}>Suggested ${UI.num(hint || 0)}</button><input class="field" inputmode="decimal" autocomplete="off" data-budget="${c.id}" value="${data.budgets.has(c.id) ? data.budgets.get(c.id) : ""}" placeholder="Not set" aria-label="${UI.esc(c.name)} budget"></div>`;
      }).join("")}</section>
      <section class="box s5 sticky"><h2 class="mute">Left to assign</h2><div class="assign" id="assignLeft"></div>
        <div class="leg"><span class="mute">Income this month</span><b>${UI.num(data.totals.income)}</b></div><div class="leg"><span class="mute">Budgeted</span><b id="assignSum"></b></div>
        <p class="mute small" style="margin:14px 0 6px">Leave some for savings. Anything unassigned stays in your balance.</p><div class="err" id="budgetError" role="alert"></div>
        <div style="display:flex;gap:10px"><button type="button" class="pill go" data-act="save" style="flex:1">Save budget</button><button type="button" class="pill" data-act="cancel">Cancel</button></div></section></div>`;
  }

  function showAssigned() {
    const budgeted = M.total(inputs(), (input) => UI.readAmount(input));
    const left = M.cents(data.totals.income - budgeted);
    const box = document.getElementById("assignLeft");
    box.textContent = UI.money(left);
    box.classList.toggle("out", left < 0);
    document.getElementById("assignSum").textContent = UI.num(budgeted);
  }

  async function save(button) {
    const error = document.getElementById("budgetError");
    error.textContent = "";
    const set = [];
    const clear = [];
    for (const input of inputs()) {
      const category = data.categories.find((c) => String(c.id) === input.dataset.budget);
      if (!input.value.trim()) {
        if (data.budgets.has(category.id)) clear.push(category.id);
        continue;
      }
      const amount = UI.readAmount(input);
      if (amount === null) {
        error.textContent = `Enter a valid amount for ${category.name}.`;
        input.focus();
        return;
      }
      set.push([category.id, amount]);
    }
    button.disabled = true;
    try {
      await Data.saveBudgets(data.month, set, clear);
      history.replaceState(null, "", "budgets.html");
      Data.changed();
      UI.toast("Budget saved");
    } catch (problem) {
      console.error(problem);
      error.textContent = `Not saved. ${problem.message}`;
      button.disabled = false;
    }
  }

  function draw(focusId) {
    const view = document.getElementById("view");
    // Adding a transaction reloads the page data: keep amounts typed so far.
    const typed = data.month === drawnMonth ? inputs().map((input) => [input.dataset.budget, input.value]) : [];
    drawnMonth = data.month;
    view.innerHTML = editing() ? setupMarkup() : overviewMarkup();
    if (!editing()) return;
    typed.forEach(([id, value]) => { const input = document.querySelector(`[data-budget="${id}"]`); if (input) input.value = value; });
    showAssigned();
    if (focusId) document.querySelector(`[data-budget="${focusId}"]`)?.focus();
  }

  // The streak looks back over every month, so it reads its own data.
  const loadStreak = async () => {
    try { return (await window.WalletCheckSpendingStreaks.load()).dailyStreak; }
    catch (error) { console.error("Streak not loaded:", error.message); return 0; }
  };

  Data.page(async () => {
    const month = Month.first();
    const from = M.suggestionMonths(month);
    const [categories, budgets, entries, recent, lastMonth, streak] = await Promise.all([
      Data.categories(), Data.budgets(month), Data.entries(month, month), Data.entries(from[0], from[2]), Data.lastBudgetMonth(month), loadStreak(),
    ]);
    return () => {
      data = {
        month, categories, budgets, lastMonth, streak, totals: M.monthTotals(entries),
        summary: M.budgetSummary({ categories, budgets, entries, month }), suggested: M.suggestions(recent, from),
      };
      draw();
    };
  });

  window.addEventListener("hashchange", () => { if (data) draw(); });
  const view = document.getElementById("view");
  view.addEventListener("input", (event) => { if (event.target.dataset.budget) showAssigned(); });
  view.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { act, suggest, focus } = button.dataset;
    if (button.id === "streakOpen") window.WalletCheckSpendingStreaks.open(button);
    if (suggest) {
      const input = document.querySelector(`[data-budget="${suggest}"]`);
      input.value = data.suggested.get(Number(suggest));
      showAssigned();
    }
    if (act === "edit") { history.pushState(null, "", "#edit"); draw(focus); window.scrollTo(0, 0); }
    if (act === "cancel") { history.pushState(null, "", "budgets.html"); draw(); }
    if (act === "useAll") {
      inputs().forEach((input) => { const hint = data.suggested.get(Number(input.dataset.budget)); if (hint) input.value = hint; });
      showAssigned();
    }
    if (act === "save") save(button);
    if (act === "last") {
      button.disabled = true;
      try {
        const from = await Data.useLastBudget(data.month);
        Data.changed();
        UI.toast(`Copied from ${M.monthName(from)}`);
      } catch (problem) { button.disabled = false; UI.showPageAlert(problem.message); }
    }
  });
})();
