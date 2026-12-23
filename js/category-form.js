// ============================================================
// category-form.js - create or edit a category: name, colour, icon
// and whether it counts in budget totals. Used by the Categories
// page and by "New" in the Add panel.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  const M = window.WalletCheckMath;

  // category: null to create. after(id) runs once saved.
  async function open(category, after) {
    let all;
    try { all = await Data.categories(); } catch (error) { UI.showPageAlert(error.message); return; }
    const own = !category || category.own;
    UI.form({
      title: !category ? "New category" : own ? `Edit ${category.name}` : `Change ${category.name}`,
      submit: category ? "Save" : "Create category",
      fields: [
        ...(own ? [{ id: "name", label: "Name", type: "text", max: 50, value: category?.name }] : []),
        { id: "color", label: "Colour", type: "color", value: category?.color || M.freeColor(all.map((c) => c.color)) },
        { id: "icon", label: "Icon", type: "icon", value: category?.icon || (category ? "" : "basket"), optional: true },
        ...(own ? [{
          id: "include", label: "Count in budget totals", type: "check", value: category ? category.include : true,
          hint: "Turn off for things you do not want counted in Budgets or your streak.",
        }] : []),
      ],
      onSubmit: async (values) => {
        if (own && all.some((c) => c.id !== category?.id && c.name.toLowerCase() === values.name.toLowerCase())) {
          throw new Error("You already have a category with that name.");
        }
        let id = category?.id;
        if (own) {
          const row = { name: values.name, include_in_budget: values.include };
          const saved = await Data.write((uid) => (category
            ? supabaseClient.from("categories").update(row).eq("id", id).eq("user_id", uid).select("id")
            : supabaseClient.from("categories").insert({ ...row, user_id: uid }).select("id")));
          if (!saved || !saved.length) throw new Error("The category was not saved.");
          id = saved[0].id;
        }
        let lookError = null;
        try {
          await Data.saveLook(id, { color: values.color, icon: values.icon || null });
        } catch (error) { lookError = error; }
        Data.changed();
        if (after) await after(id);
        if (lookError) {
          // The category itself exists, so never leave the form open to create it twice.
          console.error(lookError);
          if (category) throw new Error(`The icon and colour were not saved. ${lookError.message}`);
          return "Category created, but its icon and colour were not saved";
        }
        return category ? "Category saved" : "Category created";
      },
    });
  }

  window.WalletCheckCategoryForm = { open };
})();
