// ============================================================
// home.js - the viewed month at a glance: one card per page.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const Month = window.WalletCheckMonth;
  const M = window.WalletCheckMath;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const cardShell = (tone, icon, title, href, figures, body) =>
    `<section class="box sum t-${tone}"><div class="head"><h2><i class="bi bi-${icon}" aria-hidden="true"></i>${title}</h2><a class="link small" href="${href}" aria-label="Open ${title}">Open</a></div>${figures}${body}</section>`;
  const card = (tone, icon, title, href, figure, caption, body) =>
    cardShell(tone, icon, title, href, `<div class="fig"><b>${figure}</b><span class="small mute">${caption}</span></div>`, body);
  const line = (look, title, sub, value, tone = "") =>
    `<div class="li">${UI.icon(look)}<div class="t"><b>${UI.esc(title)}</b><small>${UI.esc(sub)}</small></div><span class="amt ${tone}">${value}</span></div>`;

  // Straight-line chart of money spent per month, January to `last`.
  function spark(values, year) {
    const W = 340;
    const H = 165;
    const max = Math.max(...values, 1) * 1.05;
    const x = (i) => 8 + (i * (W - 16)) / 11;
    const y = (v) => H - 22 - (v / max) * (H - 34);
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spending each month in ${year}"><line x1="0" x2="${W}" y1="${H - 22}" y2="${H - 22}" stroke="var(--border)"/><polyline points="${values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}" fill="none" stroke="${UI.PIE.expense}" stroke-width="2" stroke-linejoin="round"/>${values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="${UI.PIE.expense}" stroke="#fff" stroke-width="1.5"><title>${MONTHS[i]}: ${UI.num(v)}</title></circle>`).join("")}<text x="4" y="${H - 3}">Jan ${year}</text><text x="${W - 4}" y="${H - 3}" text-anchor="end">Dec ${year}</text></svg>`;
  }

  function transactionsCard(entries) {
    const today = M.dateKey(new Date());
    const out = entries.filter((e) => e.kind !== "income" && (!Month.isCurrent() || e.date === today));
    const body = entries.slice(0, 4).map((e) => line(e.look, e.note || e.look.name, e.look.name,
      `${e.kind === "income" ? "+" : "-"}${UI.num(e.amount)}`, e.kind === "income" ? "in" : "")).join("");
    return card("aqua", "list-ul", "Transactions", "transactions.html", UI.money(M.total(out)), Month.isCurrent() ? "out today" : `out in ${Month.name()}`,
      body || UI.blank("list-ul", "Nothing recorded yet", "Use Add to record your first entry."));
  }

  function budgetCard(s, lastMonth) {
    if (!s.hasBudget) {
      return card("slate", "pie-chart", "Budgets", "budgets.html", "Not set", `for ${Month.name()}`,
        UI.blank("clipboard-check", "No budget this month", lastMonth ? `Your last one was in ${M.monthName(lastMonth)}.` : "Decide what each category can use.",
          lastMonth ? '<button type="button" class="pill slim" data-last-budget>Use my last budget</button>' : '<a class="pill slim" href="budgets.html#edit">Set up a budget</a>'));
    }
    const used = UI.shares([{ label: "Spent", value: s.spent, color: UI.PIE.expense }, { label: "Remaining", value: Math.max(0, s.left), color: UI.PIE.left }]);
    const caption = s.left < 0 ? '<span class="out">over budget</span>' : s.days ? `left, ${UI.whole(Math.floor(s.perDay))} a day` : "left";
    const over = s.rows.filter((r) => r.spent > r.budget).sort((a, b) => (b.spent - b.budget) - (a.spent - a.budget))[0];
    return card("slate", "pie-chart", "Budgets", "budgets.html", UI.money(Math.abs(s.left)), caption,
      `<div class="pie-row mid">${used.length ? UI.pie(used) : ""}<div><div class="leg"><span class="mute">Budget</span><b>${UI.num(s.budget)}</b></div>${UI.swatch(UI.PIE.expense, "Spent", s.spent)}${UI.swatch(UI.PIE.left, "Remaining", s.left)}</div></div>
      ${over ? `<div class="ends small" style="padding-top:10px;border-top:1px solid var(--border)"><b>${UI.esc(over.category.name)}</b><span class="out">${UI.num(over.spent - over.budget)} over</span></div>` : ""}`);
  }

  function dashboardCard(yearEntries, year) {
    const spent = MONTHS.map((_, i) => M.total(yearEntries.filter((e) => e.kind === "expense" && Number(e.month.slice(5, 7)) === i + 1)));
    const first = spent.findIndex((v) => v > 0);
    let last = 11;
    while (last >= 0 && !spent[last]) last -= 1;
    const totals = M.monthTotals(yearEntries);
    const figure = (tone, label, value) => `<div><small>${label}</small><b class="solid t-${tone}">${UI.num(value)}</b></div>`;
    const figures = `<div class="fig three">${figure("blue", "Income", totals.income)}${figure("rose", "Spent", totals.expense)}${figure("mint", "Savings", totals.saving)}</div>`;
    const body = first < 0
      ? UI.blank("graph-up", `No spending in ${year}`, "Your monthly spending will be drawn here.")
      : `<div class="mid">${spark(spent.slice(0, last + 1), year)}</div><div class="small mute">Spending in ${year}, average ${UI.whole(totals.expense / (last - first + 1))} a month</div>`;
    return cardShell("rose", "graph-up", "Dashboard", "dashboard.html#spending", figures, body);
  }

  function goalsCard(goals) {
    const active = goals.filter((g) => g.status !== "Completed").sort((a, b) => b.percent - a.percent);
    const body = active.slice(0, 4).map((g) => line(g, g.name, `${UI.num(g.saved)} of ${UI.num(g.target)}`, `${Math.floor(g.percent)}%`)).join("");
    return card("mint", "bullseye", "Goals", "financial-goals.html", UI.money(M.total(goals, (g) => g.saved)), `saved, ${active.length} active`,
      body || UI.blank("bullseye", goals.length ? "Every goal is complete" : "No goals yet", goals.length ? "Create a new one when you are ready." : "Set a target and track it here."));
  }

  function plannerCard(plans) {
    const open = plans.filter((p) => p.status === "confirmed" || p.status === "tentative").sort((a, b) => a.status.localeCompare(b.status) || b.planned - a.planned);
    return card("butter", "calendar2-check", "Planner", "financial-planner.html", UI.money(M.total(open, (p) => p.planned)), "still to pay",
      open.slice(0, 4).map((p) => line(p.look, p.title, UI.cap(p.status), UI.num(p.planned))).join("") ||
      UI.blank("calendar2-check", "Nothing left to pay", `No open plans for ${Month.name()}.`));
  }

  function summaryCard(totals) {
    const parts = M.monthSplit(totals);
    const any = parts.some((p) => p.value > 0);
    return card("sky", "pie-chart-fill", "Monthly summary", "dashboard.html#summary", UI.money(totals.expense + totals.saving), `out in ${Month.name()}`,
      any ? `<div class="pie-row mid">${UI.pie(parts)}<div>${UI.swatch(UI.PIE.expense, "Expenses", totals.expense)}${UI.swatch(UI.PIE.left, "Remaining", totals.balance)}${UI.swatch(UI.PIE.saving, "Savings", totals.saving)}</div></div>`
        : UI.blank("pie-chart", "Nothing to compare yet", "Add income and expenses to see the split."));
  }

  Data.page(async () => {
    const month = Month.first();
    const year = month.slice(0, 4);
    const [yearEntries, budgets, categories, goals, plans, lastMonth] = await Promise.all([
      Data.entries(`${year}-01-01`, `${year}-12-01`), Data.budgets(month), Data.categories(), Data.goals(), Data.plans(month), Data.lastBudgetMonth(month),
    ]);
    return (view) => {
      const entries = yearEntries.filter((e) => e.month === month);
      const totals = M.monthTotals(entries);
      view.innerHTML = `
        <div class="tiles">
          ${UI.tile("butter", "wallet2", "Balance", UI.money(totals.balance))}
          ${UI.tile("blue", "arrow-down-left", "Income", UI.money(totals.income))}
          ${UI.tile("rose", "arrow-up-right", "Expenses", UI.money(totals.expense))}
          ${UI.tile("mint", "piggy-bank", "Savings", UI.money(totals.saving))}
        </div>
        <div class="grid home">
          ${transactionsCard(entries)}
          ${budgetCard(M.budgetSummary({ categories, budgets, entries, month }), lastMonth)}
          ${dashboardCard(yearEntries, year)}
          ${summaryCard(totals)}
          ${goalsCard(goals)}
          ${plannerCard(plans)}
        </div>`;
    };
  });

  document.getElementById("view").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-last-budget]");
    if (!button) return;
    button.disabled = true;
    try {
      const from = await Data.useLastBudget(Month.first());
      Data.changed();
      UI.toast(`Copied from ${M.monthName(from)}`);
    } catch (error) { button.disabled = false; UI.showPageAlert(error.message); }
  });
})();
