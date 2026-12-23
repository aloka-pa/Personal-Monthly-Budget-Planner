// ============================================================
// profile.js - name, designation and company, shown at the bottom
// of the sidebar and edited in the side panel. The profiles row is
// created by the database at sign-up, so this only ever updates it.
// ============================================================
(function () {
  "use strict";

  const UI = window.WalletCheckUI;
  const Data = window.WalletCheckData;
  let profile = {};

  function show() {
    const name = profile.full_name || "Your profile";
    document.getElementById("profileName").textContent = name;
    document.getElementById("profileInitial").textContent = name.charAt(0).toUpperCase();
    document.getElementById("profileRole").textContent =
      [profile.designation, profile.company].filter(Boolean).join(", ") || "Edit details";
  }

  async function load() {
    const user = await Data.user();
    if (!user) return;
    const { data, error } = await supabaseClient.from("profiles")
      .select("full_name, designation, company").eq("user_id", user.id).maybeSingle();
    if (error) console.error("Failed to load profile:", error.message);
    profile = data || {};
    show();
  }

  function edit() {
    UI.form({
      title: "Your profile", submit: "Save profile",
      fields: [
        { id: "full_name", label: "Full name", type: "text", value: profile.full_name, optional: true },
        { id: "designation", label: "Designation", type: "text", value: profile.designation, optional: true },
        { id: "company", label: "Company", type: "text", value: profile.company, optional: true },
      ],
      onSubmit: async (values) => {
        await Data.write((uid) => supabaseClient.from("profiles").update(values).eq("user_id", uid));
        profile = values;
        show();
        return "Profile saved";
      },
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("profileBtn");
    if (!button) return;
    button.addEventListener("click", edit);
    load();
  });
})();
