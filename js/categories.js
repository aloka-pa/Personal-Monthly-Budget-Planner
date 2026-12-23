// ============================================================
// categories.js - add, rename, restyle, hide and delete categories.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  let categories = [];
  let counts = new Map();

  function rowMarkup(c) {
    const buttons = c.hidden
      ? `<button type="button" class="link" data-act="show" data-id="${c.id}">Show again</button>`
      : `<button type="button" class="link" data-act="edit" data-id="${c.id}">${c.own ? "Edit" : "Change look"}</button>
         <button type="button" class="link" data-act="hide" data-id="${c.id}">Hide</button>`;
    const remove = c.own ? `<button type="button" class="link out" data-act="delete" data-id="${c.id}">Delete</button>` : "";
    return `<tr><td><span class="nm">${UI.icon(c)}${UI.esc(c.name)}</span></td><td>${UI.num(counts.get(c.id) || 0)}</td><td>${c.include ? "Yes" : "No"}</td><td><div class="acts">${buttons}${remove}</div></td></tr>`;
  }

  function section(title, hint, list, empty, button = "") {
    const table = list.length
      ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:40%">Category</th><th>Entries</th><th>In budget totals</th><th><span class="visually-hidden">Actions</span></th></tr></thead><tbody>${list.map(rowMarkup).join("")}</tbody></table></div>`
      : `<p class="mute" style="padding:12px 0">${empty}</p>`;
    return `<section class="box s12"><div class="head top"><div><h2>${title}</h2><p class="mute small">${hint}</p></div>${button}</div>${table}</section>`;
  }

  function draw(view) {
    const hidden = categories.filter((c) => c.hidden);
    const shown = categories.filter((c) => !c.hidden);
    view.innerHTML = `<div class="grid">
      ${section("Your categories", "Only you can see these.", shown.filter((c) => c.own), "You have not added any categories yet.", '<button type="button" class="pill go" data-act="new"><i class="bi bi-plus-lg" aria-hidden="true"></i>New category</button>')}
      ${section("Built-in categories", "Every account starts with these. Hide the ones you do not use.", shown.filter((c) => !c.own), "All built-in categories are hidden.")}
      ${hidden.length ? section("Hidden categories", "Not offered when you add something. Past entries still count.", hidden, "") : ""}
    </div>`;
  }

  async function setHidden(category, hidden) {
    // Saves the current look too, so an unsaved default does not change later.
    await Data.saveLook(category.id, { icon: category.icon, color: category.color, hidden });
    Data.changed();
  }

  function askHide(category) {
    UI.form({
      title: `Hide ${category.name}?`, submit: "Hide category",
      note: "It will no longer be offered when you add something. Past entries stay as they are, and you can show it again at any time.",
      onSubmit: async () => { await setHidden(category, true); return `${category.name} hidden`; },
    });
  }

  // Entries must move first: the database refuses to delete a category in use.
  // If a step fails part way, nothing is lost and it can simply be tried again.
  function askDelete(category) {
    const count = counts.get(category.id) || 0;
    const others = categories.filter((c) => c.id !== category.id && !c.hidden);
    UI.form({
      title: `Delete ${category.name}?`, submit: "Delete category", danger: true,
      note: `${count ? "Its entries are kept and counted under the category you pick. " : "Nothing uses this category. "}Any budgets set for it are removed. This cannot be undone.`,
      fields: count ? [{
        id: "to", label: `Move its ${count} ${count === 1 ? "entry" : "entries"} to`, type: "select",
        options: others.map((c) => [c.id, c.name]), value: (others.find((c) => c.name === "Other") || others[0] || {}).id,
      }] : [],
      onSubmit: async ({ to }) => {
        if (count) {
          const move = { category_id: Number(to) };
          await Data.write((uid) => supabaseClient.from("expenses").update(move).eq("user_id", uid).eq("category_id", category.id));
          await Data.write((uid) => supabaseClient.from("planned_expenses").update(move).eq("user_id", uid).eq("category_id", category.id));
        }
        await Data.write((uid) => supabaseClient.from("categories").delete().eq("id", category.id).eq("user_id", uid));
        Data.changed();
        return `${category.name} deleted`;
      },
    });
  }

  Data.page(async () => {
    const { id } = await Data.user();
    const using = (table) => Data.readAll(() => supabaseClient.from(table).select("id, category_id").eq("user_id", id).order("id"));
    const [list, expenses, planned] = await Promise.all([Data.categories(), using("expenses"), using("planned_expenses")]);
    return (view) => {
      categories = list;
      counts = new Map();
      [...expenses, ...planned].forEach((row) => counts.set(row.category_id, (counts.get(row.category_id) || 0) + 1));
      draw(view);
    };
  });

  document.getElementById("view").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const category = categories.find((c) => String(c.id) === button.dataset.id);
    const { act } = button.dataset;
    if (act === "new") window.WalletCheckCategoryForm.open(null);
    if (act === "edit") window.WalletCheckCategoryForm.open(category);
    if (act === "hide") askHide(category);
    if (act === "delete") askDelete(category);
    if (act === "show") {
      button.disabled = true;
      try { await setHidden(category, false); UI.toast(`${category.name} is back`); }
      catch (error) { button.disabled = false; UI.showPageAlert(error.message); }
    }
  });
})();
