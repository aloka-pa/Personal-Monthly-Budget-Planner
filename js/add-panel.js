// ============================================================
// add-panel.js - the side panel that adds or edits an expense,
// a saving or an income entry, on every signed-in page.
// ============================================================
// window.WalletCheckAdd.open({ kind, date, entry })
//   kind   "expense" (default), "saving" or "income"
//   date   "YYYY-MM-DD" to start on
//   entry  an entry from WalletCheckData.entries() to edit
// window.WalletCheckAdd.copyIncome() reviews and copies last month's income.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const Month = window.WalletCheckMonth;
  const M = window.WalletCheckMath;
  const KINDS = [["expense", "Expense"], ["saving", "Saving"], ["income", "Income"]];

  let panel;
  let state = { kind: "expense", pick: null, entry: null, categories: [], currency: null };
  const el = (name) => panel.querySelector(`[data-add="${name}"]`);

  function build() {
    panel = document.createElement("form");
    panel.className = "panel";
    panel.id = "addPanel";
    panel.noValidate = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "addPanelTitle");
    panel.innerHTML = `
      <div class="head"><h2 id="addPanelTitle"></h2><button type="button" class="pill round" data-close aria-label="Close"><i class="bi bi-x-lg" aria-hidden="true"></i></button></div>
      <div class="panel-body">
        <div data-add="kinds"></div>
        <label class="money"><span data-add="currency"></span><input data-add="amount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount"></label>
        <div data-add="currencyChoice" hidden><label class="lab" for="addCurrency">Your currency (chosen once, it cannot be changed later)</label>
          <select class="field" id="addCurrency" data-add="currencySelect"><option value="">Choose a currency</option>${window.SUPPORTED_CURRENCIES.map((c) => `<option>${c}</option>`).join("")}</select></div>
        <span class="lab" data-add="pickLabel" style="margin-top:16px"></span>
        <div class="cats" data-add="picks"></div>
        <div class="two">
          <div><label class="lab" for="addDate" data-add="dateLabel">Date</label><input class="field" type="date" id="addDate" data-add="date"></div>
          <div data-add="payWrap"><label class="lab" for="addPay">Paid with</label><select class="field" id="addPay" data-add="pay"></select></div>
        </div>
        <label class="lab" for="addMonth">Counts toward</label><select class="field" id="addMonth" data-add="month"></select>
        <label class="lab" for="addNote">Note (optional)</label><input class="field" id="addNote" data-add="note" maxlength="500">
      </div>
      <div class="err" data-add="error" role="alert"></div>
      <div class="panel-foot">
        <label data-add="keepWrap"><input type="checkbox" data-add="keep">Keep open</label>
        <button type="button" class="link out" data-add="remove">Delete</button>
        <button type="submit" class="pill go" data-add="submit"></button>
      </div>`;
    document.body.appendChild(panel);
    panel.addEventListener("click", onClick);
    panel.addEventListener("submit", save);
  }

  // Edits can switch between expense and saving, but income is stored
  // separately, so an entry never changes to or from income.
  function draw() {
    const { kind, pick, entry } = state;
    const income = kind === "income";
    const kinds = !entry ? KINDS : income ? [] : KINDS.slice(0, 2);
    el("kinds").innerHTML = kinds.length ? UI.segment("kind", kinds, kind) : "";
    el("pickLabel").textContent = income ? "Where is it from?" : "Category";
    el("dateLabel").textContent = income ? "Date received" : "Date";
    el("payWrap").hidden = income;
    el("currencyChoice").hidden = !(income && !state.currency);
    el("currency").textContent = state.currency || el("currencySelect").value || "LKR";
    el("submit").textContent = entry ? "Save changes" : `Add ${kind}`;
    const options = income
      ? Data.SOURCES.map((s) => ({ ...s, key: s.name }))
      : state.categories.filter((c) => !c.hidden || String(c.id) === pick).map((c) => ({ ...c, key: String(c.id) }));
    el("picks").innerHTML = options.map((o) =>
      `<button type="button" data-pick="${UI.esc(o.key)}" aria-pressed="${o.key === pick}">${UI.icon(o)}${UI.esc(o.name)}</button>`).join("") +
      (income ? "" : `<button type="button" data-new>${UI.icon({ icon: "plus-lg", color: "#9aa5b8" })}New</button>`);
  }

  function monthOptions(selected) {
    const keys = new Set([selected]);
    for (let i = -3; i <= 3; i += 1) keys.add(M.addMonths(Month.first(), i));
    return [...keys].sort().map((key) => `<option value="${key}" ${key === selected ? "selected" : ""}>${M.monthName(key)}</option>`).join("");
  }

  // Today, or the last day of the viewed month when looking back.
  function startDate() {
    const today = M.dateKey(new Date());
    const month = Month.first();
    if (month >= M.monthKey(new Date())) return today;
    return `${month.slice(0, 8)}${M.daysInMonth(month)}`;
  }

  async function open({ kind = "expense", date, entry = null } = {}) {
    if (!panel) build();
    try {
      const [categories, currency] = await Promise.all([Data.categories(), window.getUserCurrency()]);
      state = { kind: entry ? entry.kind : kind, pick: null, entry, categories, currency };
    } catch (error) {
      UI.showPageAlert(`The panel could not be opened. ${error.message}`);
      return;
    }
    if (entry) state.pick = entry.kind === "income" ? entry.source : String(entry.categoryId);
    const month = entry ? entry.month : Month.first();
    panel.querySelector("#addPanelTitle").textContent = entry ? `Edit ${entry.kind}` : `Add to ${Month.name()}`;
    el("error").textContent = "";
    el("amount").value = entry ? entry.amount : "";
    el("note").value = entry ? entry.note : "";
    el("date").value = entry ? entry.date || "" : date || startDate();
    el("month").innerHTML = monthOptions(month);
    const pay = entry ? entry.pay : localStorage.getItem("wc-last-payment") || Data.PAYMENTS[0];
    el("pay").innerHTML = (entry && !pay ? '<option value="">Not recorded</option>' : "") +
      Data.PAYMENTS.map((p) => `<option ${p === pay ? "selected" : ""}>${p}</option>`).join("");
    el("keepWrap").hidden = Boolean(entry);
    el("remove").hidden = !entry;
    draw();
    UI.openPanel(panel, () => el("amount"));
  }

  function onClick(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if ("close" in button.dataset) UI.closePanel(panel);
    else if (button.dataset.kind) {
      const wasIncome = state.kind === "income";
      state.kind = button.dataset.kind;
      if (wasIncome !== (state.kind === "income")) state.pick = null;
      draw();
    } else if (button.dataset.pick !== undefined) {
      state.pick = button.dataset.pick;
      draw();
      panel.querySelector('[data-pick][aria-pressed="true"]')?.focus();
    } else if ("new" in button.dataset) newCategory();
    else if (button.dataset.add === "remove") askDelete();
  }

  function newCategory() {
    window.WalletCheckCategoryForm.open(null, async (id) => {
      state.categories = await Data.categories();
      state.pick = String(id);
      draw();
    });
  }

  // Returns { error } or { table row }.
  function readForm() {
    const amount = UI.readAmount(el("amount"));
    const date = el("date").value;
    const income = state.kind === "income";
    if (!amount) return { error: "Enter an amount above zero.", focus: "amount" };
    if (income && !state.currency && !el("currencySelect").value) return { error: "Choose your currency.", focus: "currencySelect" };
    if (!state.pick) return { error: income ? "Choose where it is from." : "Choose a category." };
    // Imported income has no date; it can be saved again without one.
    if (!date && !(income && state.entry && !state.entry.date)) return { error: "Pick a date.", focus: "date" };
    const shared = { amount, budget_month: el("month").value, description: el("note").value.trim() || null };
    if (income) return { payload: { ...shared, source: state.pick, received_date: date || null } };
    return {
      payload: {
        ...shared, category_id: Number(state.pick), expense_type: state.kind,
        payment_method: el("pay").value || null, expense_datetime: withTime(date),
      },
    };
  }

  // Keeps the original time when the date is unchanged; otherwise now for
  // today and midday for any other day.
  function withTime(date) {
    if (state.entry && state.entry.date === date) return state.entry.at;
    const now = new Date();
    if (date === M.dateKey(now)) return now.toISOString();
    const day = M.parseDay(date);
    day.setHours(12);
    return day.toISOString();
  }

  async function save(event) {
    event.preventDefault();
    if (el("submit").disabled) return;
    const result = readForm();
    el("error").textContent = result.error || "";
    if (result.error) { if (result.focus) el(result.focus).focus(); return; }
    const { kind, entry } = state;
    el("submit").disabled = true;
    try {
      if (kind === "income" && !state.currency) {
        await Data.setCurrency(el("currencySelect").value);
        state.currency = el("currencySelect").value;
      }
      await Data.saveEntry(kind, result.payload, entry && entry.id);
      if (kind !== "income" && !entry) localStorage.setItem("wc-last-payment", el("pay").value);
      Data.changed();
      UI.toast(entry ? "Changes saved" : `${UI.cap(kind)} added`);
      if (!entry && el("keep").checked) {
        el("amount").value = "";
        el("note").value = "";
        draw();
        el("amount").focus();
      } else UI.closePanel(panel);
    } catch (error) {
      console.error(error);
      el("error").textContent = `Not saved. ${error.message}`;
    } finally {
      el("submit").disabled = false;
    }
  }

  function askDelete() {
    const { entry } = state;
    UI.form({
      title: `Delete this ${entry.kind}?`, submit: `Delete ${entry.kind}`, danger: true,
      note: `${entry.note || entry.look.name}, ${UI.money(entry.amount)}. This cannot be undone.`,
      onSubmit: async () => {
        await Data.deleteEntry(entry.kind, entry.id);
        UI.closePanel(panel);
        Data.changed();
        return `${UI.cap(entry.kind)} deleted`;
      },
    });
  }

  // Lists last month's income with tick boxes; nothing is added until confirmed.
  async function copyIncome() {
    const month = Month.first();
    const from = M.addMonths(month, -1);
    let previous;
    try {
      previous = (await Data.entries(from, from)).filter((e) => e.kind === "income");
    } catch (error) { UI.showPageAlert(error.message); return; }
    if (!previous.length) { UI.toast(`No income recorded in ${M.monthName(from)}`); return; }
    const sameDay = (date) => date && `${month.slice(0, 8)}${String(Math.min(Number(date.slice(8)), M.daysInMonth(month))).padStart(2, "0")}`;
    UI.form({
      title: "Copy last month's income", submit: "Add to this month",
      note: `Untick anything that does not repeat in ${Month.name()}. You can change the amounts afterwards.`,
      fields: previous.map((e, i) => ({
        id: `copy${i}`, type: "check", value: true, label: `${e.source}, ${UI.money(e.amount)}`, hint: e.note,
      })),
      onSubmit: async (values) => {
        const rows = previous.filter((e, i) => values[`copy${i}`]).map((e) => ({
          amount: e.amount, source: e.source, description: e.note || null, budget_month: month, received_date: sameDay(e.date),
        }));
        if (!rows.length) throw new Error("Tick at least one entry.");
        await Data.addIncome(rows);
        Data.changed();
        return `${rows.length} income ${rows.length === 1 ? "entry" : "entries"} added`;
      },
    });
  }

  window.WalletCheckAdd = { open, copyIncome };
})();
