// ============================================================
// financial-planner.js - planned expenses for the viewed month.
// ============================================================
// Planned and actual amounts are separate: saving one never changes
// the other, and a missing actual amount shows as a dash, never zero.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const Month = window.WalletCheckMonth;
  const M = window.WalletCheckMath;
  const STATUSES = ["confirmed", "tentative", "completed", "cancelled"];
  const ICONS = { confirmed: "check2-circle", tentative: "hourglass-split", completed: "check-circle", cancelled: "x-circle" };
  const DASH = "\u2014";

  let plans = [];
  let categories = [];
  let status = "all";
  let category = "all";

  function rowMarkup(p) {
    const open = p.status === "confirmed" || p.status === "tentative";
    return `<div class="pl" data-plan="${p.id}">${UI.icon(p.look)}<div><b>${UI.esc(p.title)}</b><div class="mute small">${UI.esc(p.look.name)}</div></div><span>${UI.tag(p.status, UI.cap(p.status))}</span><span class="amt">${UI.num(p.planned)}</span><span class="amt ${p.actual === null ? "mute" : ""}">${p.actual === null ? DASH : UI.num(p.actual)}</span>
      <span class="pl-act">${open ? '<button type="button" class="link" data-act="paid">Mark paid</button>' : ""}<details class="menu"><summary aria-label="Actions for ${UI.esc(p.title)}"><i class="bi bi-three-dots" aria-hidden="true"></i></summary><div>${open ? '<button type="button" data-act="paid">Mark paid</button>' : ""}<button type="button" data-act="edit">Edit</button><button type="button" class="out" data-act="delete">Delete</button></div></details></span></div>`;
  }

  function listMarkup() {
    const shown = plans.filter((p) => (status === "all" || p.status === status) && (category === "all" || String(p.category_id) === category))
      .sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
    if (!shown.length) {
      return plans.length ? UI.blank("search", "No matching planned expenses", "Try another status or category.")
        : UI.blank("calendar2-check", `Nothing planned for ${Month.name()}`, "Add a cost you expect, and mark it paid when it happens.", '<button type="button" class="pill go" data-act="new">Plan an expense</button>');
    }
    const paid = shown.filter((p) => p.actual !== null);
    return `<div class="pl th"><span></span><span>Expense</span><span>Status</span><span class="amt">Planned</span><span class="amt">Actual</span><span></span></div>
      ${shown.map(rowMarkup).join("")}
      <div class="pl"><span></span><b>Total shown</b><span></span><b class="amt">${UI.num(M.total(shown, (p) => p.planned))}</b><b class="amt">${paid.length ? UI.num(M.total(paid, (p) => p.actual)) : DASH}</b><span></span></div>`;
  }

  function draw(view) {
    const used = categories.filter((c) => plans.some((p) => p.category_id === c.id));
    if (category !== "all" && !used.some((c) => String(c.id) === category)) category = "all";
    view.innerHTML = `<div class="tiles">${STATUSES.map((s) => UI.tile(s, ICONS[s], UI.cap(s), UI.money(M.total(plans.filter((p) => p.status === s), (p) => p.planned)))).join("")}</div>
      <div class="bar">${UI.segment("status", [["all", "All"], ...STATUSES.map((s) => [s, UI.cap(s)])], status)}
        <select class="field auto" id="planCategory" aria-label="Category"><option value="all">All categories</option>${used.map((c) => `<option value="${c.id}" ${String(c.id) === category ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select>
        <button type="button" class="pill" data-act="new"><i class="bi bi-plus-lg" aria-hidden="true"></i>Plan an expense</button></div>
      <section class="box">${listMarkup()}</section>`;
  }

  function planForm(plan) {
    const choices = categories.filter((c) => !c.hidden || c.id === plan?.category_id).map((c) => [c.id, c.name]);
    UI.form({
      title: plan ? `Edit ${plan.title}` : "Plan an expense", submit: plan ? "Save changes" : "Add to plan",
      note: plan ? "" : `For ${Month.label()}.`,
      fields: [
        { id: "title", label: "What is it?", type: "text", max: 200, value: plan?.title },
        { id: "planned_amount", label: "Planned amount", type: "amount", value: plan?.planned },
        { id: "category_id", label: "Category", type: "select", value: plan?.category_id, options: [["", "Choose a category"], ...choices] },
        { id: "status", label: "Status", type: "select", value: plan?.status || "tentative", options: STATUSES.map((s) => [s, UI.cap(s)]) },
        { id: "actual_amount", label: "Actual amount (needed once completed)", type: "amount", value: plan?.actual, optional: true },
      ],
      onSubmit: async (values) => {
        if (values.status === "completed" && values.actual_amount === null) throw new Error("Enter the actual amount for a completed expense.");
        const row = { ...values, category_id: Number(values.category_id) };
        await Data.write((uid) => (plan
          ? supabaseClient.from("planned_expenses").update(row).eq("id", plan.id).eq("user_id", uid)
          : supabaseClient.from("planned_expenses").insert({ ...row, user_id: uid, month: Month.first() })));
        Data.changed();
        return plan ? "Changes saved" : "Added to your plan";
      },
    });
  }

  function paidForm(plan) {
    UI.form({
      title: `Mark ${plan.title} as paid`, submit: "Mark paid",
      note: `You planned ${UI.money(plan.planned)}. This does not add a transaction.`,
      fields: [{ id: "actual_amount", label: "What did it actually cost?", type: "amount", value: plan.actual }],
      onSubmit: async ({ actual_amount }) => {
        await Data.write((uid) => supabaseClient.from("planned_expenses").update({ actual_amount, status: "completed" }).eq("id", plan.id).eq("user_id", uid));
        Data.changed();
        return "Marked as paid";
      },
    });
  }

  function deletePlan(plan) {
    UI.form({
      title: `Delete ${plan.title}?`, submit: "Delete", danger: true, note: "This cannot be undone.",
      onSubmit: async () => {
        await Data.write((uid) => supabaseClient.from("planned_expenses").delete().eq("id", plan.id).eq("user_id", uid));
        Data.changed();
        return "Planned expense deleted";
      },
    });
  }

  Data.page(async () => {
    const [list, all] = await Promise.all([Data.plans(Month.first()), Data.categories()]);
    return (view) => { plans = list; categories = all; draw(view); };
  });

  const view = document.getElementById("view");
  view.addEventListener("change", (event) => {
    if (event.target.id === "planCategory") { category = event.target.value; draw(view); document.getElementById("planCategory").focus(); }
  });
  view.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.status) { status = button.dataset.status; draw(view); return; }
    button.closest("details")?.removeAttribute("open");
    const plan = plans.find((p) => String(p.id) === button.closest("[data-plan]")?.dataset.plan);
    const { act } = button.dataset;
    if (act === "new") planForm(null);
    if (act === "edit") planForm(plan);
    if (act === "paid") paidForm(plan);
    if (act === "delete") deletePlan(plan);
  });
})();
