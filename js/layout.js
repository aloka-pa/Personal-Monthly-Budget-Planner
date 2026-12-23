// Sidebar collapse behaviour only. The choice is remembered in this browser;
// narrow windows always use the collapsed rail.
(function () {
  "use strict";

  const STORAGE_KEY = "wc-sidebar-collapsed";
  const wideQuery = window.matchMedia("(min-width: 992px)");

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("sidebarToggle");
    if (!toggle) return;

    const apply = () => {
      const chosen = localStorage.getItem(STORAGE_KEY) === "true";
      document.body.classList.toggle("sidebar-collapsed", chosen || !wideQuery.matches);
      toggle.setAttribute("aria-expanded", String(!chosen));
      toggle.setAttribute("aria-label", chosen ? "Expand sidebar" : "Collapse sidebar");
      toggle.title = chosen ? "Expand sidebar" : "Collapse sidebar";
    };

    toggle.addEventListener("click", () => {
      localStorage.setItem(STORAGE_KEY, String(localStorage.getItem(STORAGE_KEY) !== "true"));
      apply();
    });
    wideQuery.addEventListener("change", apply);
    apply();
  });
})();
