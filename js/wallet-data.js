// ============================================================
// wallet-data.js - every Supabase read/write shared by the pages,
// the viewed month, and the money calculations.
// ============================================================
// window.WalletCheckMonth  the month being viewed (kept while moving between pages)
// window.WalletCheckData   queries, saves and page loading
// window.WalletCheckMath   pure calculations, no page or database access
//
// Events on document: "wc:month" (viewed month changed) and
// "wc:changed" (something was saved; pages reload themselves).
// ============================================================
(function () {
  "use strict";

  // ---------- Dates ----------
  const pad = (n) => String(n).padStart(2, "0");
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
  const parseDay = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
  const addMonths = (key, count) => { const d = parseDay(key); return monthKey(new Date(d.getFullYear(), d.getMonth() + count, 1)); };
  const daysInMonth = (key) => { const d = parseDay(key); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
  const monthName = (key, style = "long") => parseDay(key).toLocaleDateString("en-GB", { month: style, year: "numeric" });
  const dayName = (key) => parseDay(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  // ---------- Viewed month ----------
  const MONTH_KEY = "wc-viewed-month";
  const thisMonth = () => monthKey(new Date());
  let viewed = thisMonth();
  try {
    const saved = sessionStorage.getItem(MONTH_KEY);
    if (/^\d{4}-(0[1-9]|1[0-2])-01$/.test(saved || "")) viewed = saved;
  } catch (error) { /* Storage blocked: start on the current month. */ }

  function setMonth(key) {
    if (key === viewed) return;
    viewed = key;
    try { sessionStorage.setItem(MONTH_KEY, key); } catch (error) { /* Not remembered. */ }
    document.dispatchEvent(new CustomEvent("wc:month"));
  }
  const Month = {
    first: () => viewed,
    label: () => monthName(viewed),
    name: () => parseDay(viewed).toLocaleDateString("en-GB", { month: "long" }),
    isCurrent: () => viewed === thisMonth(),
    step: (count) => setMonth(addMonths(viewed, count)),
    reset: () => setMonth(thisMonth()),
  };

  // ---------- Default looks ----------
  const BUILT_IN = {
    Food: ["cup-hot", "#ff9a00"], Family: ["people", "#4a9620"], Bills: ["lightning-charge", "#4a86e0"],
    Clothes: ["bag", "#ff6699"], Friends: ["chat-heart", "#00a3ad"], Pets: ["heart", "#8a5a44"],
    Subscriptions: ["arrow-repeat", "#d58bb0"], Other: ["three-dots", "#e0b000"],
  };
  const SOURCES = [
    ["Salary", "briefcase", "#2f7de1"], ["Freelance", "laptop", "#64d2ff"], ["Interest", "percent", "#00a3ad"],
    ["Business", "shop", "#ff9a00"], ["Bonus", "stars", "#78c841"], ["Gift", "gift", "#ff6699"],
    ["Refund", "arrow-return-left", "#8a5a44"], ["Other income", "three-dots", "#8e8e93"],
  ].map(([name, icon, color]) => ({ name, icon, color }));
  const NO_CATEGORY = { id: null, name: "Uncategorized", icon: "question-lg", color: "#8e8e93", include: true, own: false, hidden: false };
  const PAYMENTS = ["Debit Card", "Credit Card", "Cash", "Bank Transfer", "Koko", "MintPay", "Other"];

  const sourceLook = (name) => SOURCES.find((s) => s.name === name) || { name, icon: "three-dots", color: "#8e8e93" };

  // The first ready colour nobody else is using.
  function freeColor(taken) {
    const all = Object.keys(window.WalletCheckUI.COLORS);
    return all.find((color) => !taken.includes(color)) || all[taken.length % all.length];
  }

  // Joins categories with the user's own choices. Categories without a
  // saved colour get a stable unused one, so none share by accident.
  function dressCategories(rows, prefs) {
    const byId = new Map(prefs.map((p) => [String(p.category_id), p]));
    const list = rows.map((row) => {
      const pref = byId.get(String(row.id)) || {};
      const preset = row.user_id ? [] : BUILT_IN[row.name] || [];
      return {
        id: row.id, name: row.name, own: Boolean(row.user_id), include: row.include_in_budget !== false,
        icon: pref.icon || preset[0] || null, color: (pref.color || preset[1] || "").toLowerCase(), hidden: Boolean(pref.hidden),
      };
    });
    const taken = list.map((c) => c.color).filter(Boolean);
    [...list].sort((a, b) => a.id - b.id).forEach((c) => {
      if (!c.color) { c.color = freeColor(taken); taken.push(c.color); }
    });
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  // ---------- Calculations ----------
  const cents = (value) => Math.round(value * 100) / 100;
  const total = (list, pick = (x) => x.amount) => cents(list.reduce((t, x) => t + Number(pick(x) || 0), 0));

  function monthTotals(entries) {
    const of = (kind) => total(entries.filter((e) => e.kind === kind));
    const income = of("income");
    const expense = of("expense");
    const saving = of("saving");
    return { income, expense, saving, balance: cents(income - expense - saving) };
  }

  function byCategory(entries, kind) {
    const map = new Map();
    entries.forEach((e) => { if (e.kind === kind) map.set(e.categoryId, cents((map.get(e.categoryId) || 0) + e.amount)); });
    return map;
  }

  // Headline figures compare budgeted categories only. Categories marked
  // "not in budget totals" are listed but left out of the headline.
  function budgetSummary({ categories, budgets, entries, month, today = new Date() }) {
    const spentBy = byCategory(entries, "expense");
    const rows = categories.filter((c) => budgets.has(c.id))
      .map((c) => ({ category: c, budget: budgets.get(c.id), spent: spentBy.get(c.id) || 0 }));
    const counted = rows.filter((r) => r.category.include);
    const budget = total(counted, (r) => r.budget);
    const spent = total(counted, (r) => r.spent);
    const left = cents(budget - spent);
    const now = monthKey(today);
    const all = daysInMonth(month);
    const days = month < now ? 0 : month > now ? all : all - today.getDate() + 1;
    const unbudgeted = categories.filter((c) => !budgets.has(c.id) && spentBy.get(c.id))
      .map((c) => ({ category: c, spent: spentBy.get(c.id) }));
    return { rows, counted, budget, spent, left, days, perDay: days ? cents(Math.max(0, left) / days) : 0, unbudgeted, hasBudget: rows.length > 0 };
  }

  // Over budget is decided by the money left, not by the rounded percentage.
  function budgetStatus(spent, budget) {
    const percent = budget > 0 ? (spent / budget) * 100 : spent > 0 ? 100 : 0;
    if (cents(budget - spent) < 0) return { tone: "rose", text: "Over budget", percent };
    if (percent >= 90) return { tone: "rose", text: "Almost used up", percent };
    if (percent >= 70) return { tone: "butter", text: "Getting close", percent };
    return { tone: "mint", text: "On track", percent };
  }

  // The three complete months a suggestion is based on.
  function suggestionMonths(month, today = new Date()) {
    const from = month < monthKey(today) ? month : monthKey(today);
    return [-3, -2, -1].map((n) => addMonths(from, n));
  }

  // Average expense per category. Months with no expenses at all are not
  // counted, so someone in their first months still gets a fair figure.
  function suggestions(entries, months) {
    const expenses = entries.filter((e) => e.kind === "expense" && months.includes(e.month));
    const used = new Set(expenses.map((e) => e.month)).size || 1;
    return new Map([...byCategory(expenses, "expense")].map(([id, value]) => [id, Math.round(value / used)]));
  }

  // Shares of income: Expenses, Remaining, Savings. An overspent month has
  // no remaining slice; percentages always add up to 100.
  function monthSplit({ income, expense, saving }) {
    const left = Math.max(0, cents(income - expense - saving));
    const all = expense + saving + left || 1;
    const pe = Math.round((expense / all) * 100);
    const ps = Math.round((saving / all) * 100);
    const pie = window.WalletCheckUI.PIE;
    const parts = [
      { label: "Expenses", value: expense, percent: pe, color: pie.expense },
      { label: "Remaining", value: left, percent: left ? 100 - pe - ps : 0, color: pie.left },
      { label: "Savings", value: saving, percent: left || !saving ? ps : 100 - pe, color: pie.saving },
    ];
    return parts;
  }

  function goalStatus(saved, target, targetDate, today = dateKey(new Date())) {
    if (saved >= target) return "Completed";
    if (targetDate && targetDate < today) return "Overdue";
    return saved > 0 ? "In progress" : "Not started";
  }

  // ---------- Reading ----------
  let userPromise;
  let categoryPromise;

  function user() {
    userPromise = userPromise || supabaseClient.auth.getUser().then(({ data }) => data.user);
    return userPromise;
  }

  function check({ data, error }, missingScript) {
    if (!error) return data;
    if (missingScript && ["42P01", "PGRST205"].includes(error.code)) {
      throw new Error(`The database is missing a table. Run "${missingScript}" in the Supabase SQL editor, then reload.`);
    }
    throw new Error(error.message);
  }

  // Supabase returns at most 1000 rows per request, so read page by page.
  async function readAll(build, missingScript) {
    const size = 1000;
    const rows = [];
    for (let from = 0; ; from += size) {
      const part = check(await build().range(from, from + size - 1), missingScript) || [];
      rows.push(...part);
      if (part.length < size) return rows;
    }
  }

  async function loadCategories() {
    const { id } = await user();
    const [rows, prefs] = await Promise.all([
      supabaseClient.from("categories").select("id, name, user_id, include_in_budget").or(`user_id.is.null,user_id.eq.${id}`),
      supabaseClient.from("category_preferences").select("category_id, icon, color, hidden").eq("user_id", id),
    ]);
    // Without script 13 the default looks still work; only saving a look needs it.
    if (prefs.error) console.warn("Category preferences not loaded:", prefs.error.message);
    return dressCategories(check(rows) || [], prefs.data || []);
  }
  function categories() {
    categoryPromise = categoryPromise || loadCategories().catch((error) => { categoryPromise = null; throw error; });
    return categoryPromise;
  }
  async function categoryFinder() {
    const map = new Map((await categories()).map((c) => [String(c.id), c]));
    return (id) => map.get(String(id)) || NO_CATEGORY;
  }

  // Every income, expense and saving in one shape, newest first.
  // from/to are first-of-month keys, both included.
  async function entries(from, to) {
    const { id } = await user();
    const within = (query) => {
      if (from) query = query.gte("budget_month", from);
      if (to) query = query.lte("budget_month", to);
      return query.order("id");
    };
    const [out, incoming, look] = await Promise.all([
      readAll(() => within(supabaseClient.from("expenses")
        .select("id, amount, payment_method, expense_datetime, description, category_id, expense_type, budget_month").eq("user_id", id))),
      readAll(() => within(supabaseClient.from("income_entries")
        .select("id, amount, source, received_date, description, budget_month, created_at").eq("user_id", id)), "12 - income entries.sql"),
      categoryFinder(),
    ]);
    return [
      ...out.map((row) => ({
        id: row.id, kind: row.expense_type === "saving" ? "saving" : "expense", amount: Number(row.amount),
        date: dateKey(new Date(row.expense_datetime)), at: row.expense_datetime, month: row.budget_month,
        categoryId: row.category_id, look: look(row.category_id), note: row.description || "", pay: row.payment_method || "",
      })),
      ...incoming.map((row) => ({
        id: row.id, kind: "income", amount: Number(row.amount), date: row.received_date, at: row.created_at,
        month: row.budget_month, source: row.source, look: sourceLook(row.source), note: row.description || "", pay: "",
      })),
    ].sort((a, b) => (b.date || "").localeCompare(a.date || "") || String(b.at).localeCompare(String(a.at)));
  }

  // Map of category id -> amount. Older databases may call the column "amount".
  async function budgets(month) {
    const { id } = await user();
    const rows = check(await supabaseClient.from("category_budgets").select("*").eq("user_id", id).eq("month", month)) || [];
    return new Map(rows.map((row) => [row.category_id, Number(row.budget_amount ?? row.amount)]));
  }

  async function lastBudgetMonth(before) {
    const { id } = await user();
    const rows = check(await supabaseClient.from("category_budgets").select("month").eq("user_id", id)
      .lt("month", before).order("month", { ascending: false }).limit(1));
    return rows && rows[0] ? rows[0].month : null;
  }

  async function goals() {
    const { id } = await user();
    const [list, contributions] = await Promise.all([
      readAll(() => supabaseClient.from("financial_goals").select("*").eq("user_id", id).order("id")),
      readAll(() => supabaseClient.from("goal_contributions").select("*").eq("user_id", id)
        .order("contribution_date", { ascending: false }).order("created_at", { ascending: false }).order("id")),
    ]);
    return list.map((goal) => {
      const history = contributions.filter((c) => c.goal_id === goal.id);
      const saved = total(history);
      const target = Number(goal.target_amount);
      return {
        ...goal, name: goal.goal_name, icon: goal.icon || "bullseye", color: goal.color || "#00a3ad", history, saved, target,
        left: Math.max(0, cents(target - saved)), percent: target > 0 ? (saved / target) * 100 : 0,
        status: goalStatus(saved, target, goal.target_date),
      };
    });
  }

  async function plans(month) {
    const { id } = await user();
    const [rows, look] = await Promise.all([
      supabaseClient.from("planned_expenses").select("id, month, title, planned_amount, actual_amount, category_id, status, notes, created_at")
        .eq("user_id", id).eq("month", month).order("created_at", { ascending: false }),
      categoryFinder(),
    ]);
    return (check(rows) || []).map((row) => ({
      ...row, planned: Number(row.planned_amount), actual: row.actual_amount == null ? null : Number(row.actual_amount), look: look(row.category_id),
    }));
  }

  // ---------- Saving ----------
  async function write(build, missingScript) {
    const { id } = await user();
    return check(await build(id), missingScript);
  }
  function changed() {
    categoryPromise = null;
    document.dispatchEvent(new CustomEvent("wc:changed"));
  }

  // ---------- Starting values for a new entry ----------
  // Today, or the last day of the viewed month when looking back.
  function startDate() {
    return viewed >= thisMonth() ? dateKey(new Date()) : `${viewed.slice(0, 8)}${daysInMonth(viewed)}`;
  }
  // The time saved for a chosen day: now for today, midday for any other day.
  function timeOn(date) {
    const now = new Date();
    if (date === dateKey(now)) return now.toISOString();
    const day = parseDay(date);
    day.setHours(12);
    return day.toISOString();
  }
  // Reads the payment method used last, or remembers a new one.
  function lastPayment(method) {
    if (method) localStorage.setItem("wc-last-payment", method);
    const saved = localStorage.getItem("wc-last-payment");
    return PAYMENTS.includes(saved) ? saved : PAYMENTS[0];
  }

  const tableFor = (kind) => (kind === "income" ? "income_entries" : "expenses");
  const scriptFor = (kind) => (kind === "income" ? "12 - income entries.sql" : undefined);

  async function saveEntry(kind, row, id) {
    await write((uid) => (id
      ? supabaseClient.from(tableFor(kind)).update(row).eq("id", id).eq("user_id", uid)
      : supabaseClient.from(tableFor(kind)).insert({ ...row, user_id: uid })), scriptFor(kind));
  }
  async function addIncome(rows) {
    await write((uid) => supabaseClient.from("income_entries").insert(rows.map((row) => ({ ...row, user_id: uid }))), scriptFor("income"));
  }
  const deleteEntry = (kind, id) => write((uid) => supabaseClient.from(tableFor(kind)).delete().eq("id", id).eq("user_id", uid));

  // set: [[categoryId, amount]]; clear: [categoryId]. Other categories are left alone.
  async function saveBudgets(month, set, clear = []) {
    if (set.length) {
      await write((uid) => supabaseClient.from("category_budgets").upsert(
        set.map(([category_id, budget_amount]) => ({ user_id: uid, category_id, month, budget_amount })),
        { onConflict: "user_id,category_id,month" }));
    }
    if (clear.length) {
      await write((uid) => supabaseClient.from("category_budgets").delete().eq("user_id", uid).eq("month", month).in("category_id", clear));
    }
  }

  // Copies the most recent earlier budget into a month that has none.
  async function useLastBudget(month) {
    const from = await lastBudgetMonth(month);
    if (!from) throw new Error("There is no earlier budget to use.");
    const hidden = new Set((await categories()).filter((c) => c.hidden).map((c) => c.id));
    await saveBudgets(month, [...(await budgets(from))].filter(([id]) => !hidden.has(id)));
    return from;
  }

  const saveLook = (categoryId, look) => write((uid) => supabaseClient.from("category_preferences")
    .upsert({ user_id: uid, category_id: categoryId, ...look }, { onConflict: "user_id,category_id" }), "13 - category preferences.sql");

  async function setCurrency(code) {
    await write((uid) => supabaseClient.from("profiles").update({ currency: code }).eq("user_id", uid));
    window.setCachedCurrency(code);
  }

  // ---------- Page loading ----------
  // load() fetches and returns a function that draws. Only the newest
  // request draws, so quick month changes cannot show the wrong month.
  function page(load) {
    const UI = window.WalletCheckUI;
    let latest = 0;
    async function run() {
      const request = ++latest;
      const view = document.getElementById("view");
      view.setAttribute("aria-busy", "true");
      try {
        const draw = await load();
        if (request !== latest) return;
        UI.hidePageAlert();
        draw(view);
      } catch (error) {
        console.error(error);
        if (request !== latest) return;
        UI.showPageAlert(`This page could not be loaded. ${error.message}`);
        view.innerHTML = "";
      } finally {
        if (request === latest) view.removeAttribute("aria-busy");
      }
    }
    document.addEventListener("DOMContentLoaded", async () => {
      if (!(await user())) return; // auth.js sends signed-out visitors to the login page.
      await window.getUserCurrency();
      run();
      document.addEventListener("wc:changed", run);
      if (document.body.hasAttribute("data-month")) document.addEventListener("wc:month", run);
    });
    return run;
  }

  window.WalletCheckMonth = Month;
  window.WalletCheckMath = {
    cents, total, monthTotals, byCategory, budgetSummary, budgetStatus, suggestionMonths, suggestions, monthSplit,
    goalStatus, dressCategories, freeColor, dateKey, monthKey, parseDay, addMonths, daysInMonth, monthName, dayName,
  };
  window.WalletCheckData = {
    SOURCES, PAYMENTS, NO_CATEGORY, user, categories, entries, budgets, lastBudgetMonth, goals, plans, readAll, write, changed,
    startDate, timeOn, lastPayment, saveEntry, addIncome, deleteEntry, saveBudgets, useLastBudget, saveLook, setCurrency, page,
  };
})();
