// ============================================================
// financial-goals.js - goals and their contributions: create, edit,
// delete, search and sort. Progress always comes from contributions.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const M = window.WalletCheckMath;
  const PRIORITY_TONES = { high: "rose", medium: "butter", low: "confirmed" };
  const STATUS_TONES = { Completed: "completed", "In progress": "sky", "Not started": "gray", Overdue: "rose" };
  const RANK = { high: 0, medium: 1, low: 2 };
  const SORTS = {
    date: ["Target date", (a, b) => (a.target_date || "9999").localeCompare(b.target_date || "9999")],
    progress: ["Progress", (a, b) => b.percent - a.percent],
    priority: ["Priority", (a, b) => RANK[a.priority] - RANK[b.priority]],
    amount: ["Target amount", (a, b) => b.target - a.target],
    newest: ["Newest", (a, b) => b.created_at.localeCompare(a.created_at)],
    oldest: ["Oldest", (a, b) => a.created_at.localeCompare(b.created_at)],
  };

  let goals = [];
  let query = "";
  let sort = "date";

  function goalMarkup(g) {
    const name = UI.esc(g.name);
    return `<section class="box goal" data-goal="${g.id}">
      <div class="goal-top">${UI.icon(g)}<div><h2>${name}</h2>${UI.tag(PRIORITY_TONES[g.priority], `${UI.cap(g.priority)} priority`)} ${UI.tag(STATUS_TONES[g.status], g.status)}</div>
        <details class="menu"><summary aria-label="Actions for ${name}"><i class="bi bi-three-dots" aria-hidden="true"></i></summary><div><button type="button" data-act="edit">Edit goal</button><button type="button" data-act="money">Contributions</button><button type="button" class="out" data-act="delete">Delete goal</button></div></details></div>
      <div class="ends"><span class="mute">Saved</span><span><b>${UI.num(g.saved)}</b> <span class="mute">of ${UI.num(g.target)}</span></span></div>
      <div class="track" role="progressbar" aria-label="${name} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(g.percent))}"><span style="width:${Math.min(100, g.percent)}%;background:${UI.safeColor(g.color)}"></span></div>
      <div class="ends small"><b>${g.percent.toFixed(1)}%</b><span class="mute">${UI.num(g.left)} remaining</span></div>
      <p class="mute small goal-notes">${UI.esc(g.notes || "")}</p>
      <div class="goal-base"><span class="small mute"><i class="bi bi-calendar3" aria-hidden="true"></i>&nbsp; ${g.target_date ? M.dayName(g.target_date) : "No target date"}</span><button type="button" class="pill slim" data-act="money"><i class="bi bi-plus-lg" aria-hidden="true"></i>Contribution</button></div></section>`;
  }

  function drawList() {
    const words = query.trim().toLowerCase();
    // Completed goals always sit last.
    const list = goals.filter((g) => g.name.toLowerCase().includes(words))
      .sort((a, b) => (a.status === "Completed") - (b.status === "Completed") || SORTS[sort][1](a, b));
    document.getElementById("goalList").innerHTML = list.map(goalMarkup).join("") ||
      `<section class="box" style="grid-column:1/-1">${UI.blank("search", "No matching goals", "Try a different goal name.")}</section>`;
  }

  function draw(view) {
    view.innerHTML = `<div class="tiles">
        ${UI.tile("butter", "bullseye", "Total goals", goals.length)}
        ${UI.tile("rose", "flag", "Total target", UI.money(M.total(goals, (g) => g.target)))}
        ${UI.tile("mint", "piggy-bank", "Total saved", UI.money(M.total(goals, (g) => g.saved)))}
        ${UI.tile("blue", "trophy", "Completed goals", goals.filter((g) => g.status === "Completed").length)}
      </div>
      ${goals.length ? `<div class="bar"><input class="field" id="goalSearch" type="search" placeholder="Search goals by name" aria-label="Search goals by name" value="${UI.esc(query)}" style="max-width:320px"><select class="field auto" id="goalSort" aria-label="Sort goals">${Object.entries(SORTS).map(([key, [label]]) => `<option value="${key}" ${key === sort ? "selected" : ""}>${label}</option>`).join("")}</select><button type="button" class="pill" data-act="new"><i class="bi bi-plus-lg" aria-hidden="true"></i>Create goal</button></div><div class="goals" id="goalList"></div>`
        : `<section class="box">${UI.blank("bullseye", "Start your first goal", "Set a target and record contributions as your savings grow.", '<button type="button" class="pill go" data-act="new">Create goal</button>')}</section>`}`;
    if (goals.length) drawList();
  }

  function goalForm(goal) {
    UI.form({
      title: goal ? `Edit ${goal.name}` : "Create goal", submit: goal ? "Save goal" : "Create goal",
      fields: [
        { id: "goal_name", label: "Goal name", type: "text", max: 150, value: goal?.name },
        { id: "target_amount", label: "Target amount", type: "amount", value: goal?.target },
        { id: "target_date", label: "Target date (optional)", type: "date", value: goal?.target_date, optional: true },
        { id: "priority", label: "Priority", type: "select", value: goal?.priority || "medium", options: [["high", "High"], ["medium", "Medium"], ["low", "Low"]] },
        { id: "color", label: "Colour", type: "color", value: (goal?.color || M.freeColor(goals.map((g) => g.color.toLowerCase()))).toLowerCase() },
        { id: "icon", label: "Icon", type: "icon", goals: true, value: (goal?.icon || "bullseye").replace(/^bi-/, "") },
        { id: "notes", label: "Notes (optional)", type: "note", max: 2000, value: goal?.notes, optional: true },
      ],
      onSubmit: async (values) => {
        // Icons are stored as "bi-name"; an emoji typed in the old version is kept as it is.
        const icon = /^[a-z0-9-]+$/.test(values.icon) ? `bi-${values.icon}` : values.icon;
        const row = { ...values, icon, target_date: values.target_date || null, notes: values.notes || null };
        await Data.write((uid) => (goal
          ? supabaseClient.from("financial_goals").update(row).eq("id", goal.id).eq("user_id", uid)
          : supabaseClient.from("financial_goals").insert({ ...row, user_id: uid })));
        Data.changed();
        return goal ? "Goal saved" : "Goal created";
      },
    });
  }

  function deleteGoal(goal) {
    UI.form({
      title: `Delete ${goal.name}?`, submit: "Delete goal", danger: true, note: "Its contributions will be deleted too. This cannot be undone.",
      onSubmit: async () => {
        await Data.write((uid) => supabaseClient.from("financial_goals").delete().eq("id", goal.id).eq("user_id", uid));
        Data.changed();
        return "Goal deleted";
      },
    });
  }

  // Adds or edits one contribution, with the full history underneath.
  function moneyForm(goal, item = null) {
    const history = goal.history.map((c) => `<div class="entry"><div class="t"><b>${UI.num(c.amount)}</b><small>${UI.esc([M.dayName(c.contribution_date), c.note].filter(Boolean).join(", "))}</small></div>
      <button type="button" class="icon-btn" data-item="edit" data-id="${c.id}" aria-label="Edit contribution of ${UI.num(c.amount)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>
      <button type="button" class="icon-btn" data-item="delete" data-id="${c.id}" aria-label="Delete contribution of ${UI.num(c.amount)}"><i class="bi bi-trash" aria-hidden="true"></i></button></div>`).join("");
    UI.form({
      title: item ? "Edit contribution" : `Add to ${goal.name}`, submit: item ? "Save contribution" : "Add money",
      fields: [
        { id: "amount", label: "Amount", type: "amount", value: item?.amount },
        { id: "contribution_date", label: "Date", type: "date", value: item?.contribution_date || M.dateKey(new Date()) },
        { id: "note", label: "Note (optional)", type: "text", max: 1000, value: item?.note, optional: true },
      ],
      after: `<h2 style="font-size:14.5px;margin:22px 0 4px">Contributions</h2>${history || '<p class="mute small">None yet.</p>'}`,
      onSubmit: async (values) => {
        const row = { ...values, note: values.note || null };
        await Data.write((uid) => (item
          ? supabaseClient.from("goal_contributions").update(row).eq("id", item.id).eq("user_id", uid)
          : supabaseClient.from("goal_contributions").insert({ ...row, goal_id: goal.id, user_id: uid })));
        Data.changed();
        return item ? "Contribution saved" : `Added to ${goal.name}`;
      },
      onClick(button) {
        const chosen = goal.history.find((c) => String(c.id) === button.dataset.id);
        if (!chosen) return;
        if (button.dataset.item === "edit") { moneyForm(goal, chosen); return; }
        UI.form({
          title: "Delete this contribution?", submit: "Delete contribution", danger: true,
          note: `${UI.money(chosen.amount)} on ${M.dayName(chosen.contribution_date)}. This cannot be undone.`,
          onSubmit: async () => {
            await Data.write((uid) => supabaseClient.from("goal_contributions").delete().eq("id", chosen.id).eq("user_id", uid));
            Data.changed();
            return "Contribution deleted";
          },
        });
      },
    });
  }

  Data.page(async () => {
    const list = await Data.goals();
    return (view) => { goals = list; draw(view); };
  });

  const view = document.getElementById("view");
  view.addEventListener("input", (event) => {
    if (event.target.id === "goalSearch") { query = event.target.value; drawList(); }
  });
  view.addEventListener("change", (event) => {
    if (event.target.id === "goalSort") { sort = event.target.value; drawList(); }
  });
  view.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    button.closest("details")?.removeAttribute("open");
    const goal = goals.find((g) => String(g.id) === button.closest("[data-goal]")?.dataset.goal);
    if (button.dataset.act === "new") goalForm(null);
    if (button.dataset.act === "edit") goalForm(goal);
    if (button.dataset.act === "money") moneyForm(goal);
    if (button.dataset.act === "delete") deleteGoal(goal);
  });
})();
