// Shared header controls: month switcher (pages with <body data-month>) and the Add button.
// The calculator inserts itself before Add through insertAction().
(function () {
  "use strict";

  const headerActions = document.querySelector(".top-header .app-shell");
  if (!headerActions || document.getElementById("headerAdd")) return;

  if (document.body.hasAttribute("data-month")) {
    const month = document.createElement("div");
    month.className = "pill month";
    month.innerHTML = `
      <button type="button" data-month-step="-1" aria-label="Previous month"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
      <button type="button" class="month-now" data-month-now title="Go to this month" aria-live="polite"></button>
      <button type="button" data-month-step="1" aria-label="Next month"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>`;
    const label = month.querySelector("[data-month-now]");
    const showMonth = () => { label.textContent = window.WalletCheckMonth.label(); };
    month.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.monthStep) window.WalletCheckMonth.step(Number(button.dataset.monthStep));
      else window.WalletCheckMonth.reset();
    });
    document.addEventListener("wc:month", showMonth);
    showMonth();
    headerActions.appendChild(month);
  }

  const add = document.createElement("button");
  add.type = "button";
  add.className = "pill go";
  add.id = "headerAdd";
  add.setAttribute("aria-haspopup", "dialog");
  add.innerHTML = '<i class="bi bi-plus-lg" aria-hidden="true"></i>Add';
  add.addEventListener("click", () => window.WalletCheckAdd.open());
  headerActions.appendChild(add);

  window.WalletCheckHeaderUtilities = {
    insertAction(control) { headerActions.insertBefore(control, add); },
  };
})();
