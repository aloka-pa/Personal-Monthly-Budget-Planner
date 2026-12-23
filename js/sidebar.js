// Shared application sidebar markup. Page-specific scripts should not duplicate navigation HTML.
(function () {
  "use strict";

  const mount = document.getElementById("sidebarMount");
  if (!mount) return;

  const currentPage = window.location.pathname.split("/").pop() || "app.html";
  const links = [
    { href: "app.html", label: "Home", icon: "house-door" },
    { href: "transactions.html", label: "Transactions", icon: "list-ul" },
    { href: "budgets.html", label: "Budgets", icon: "pie-chart" },
    { href: "dashboard.html", label: "Dashboard", icon: "graph-up" },
    { href: "financial-goals.html", label: "Goals", icon: "bullseye" },
    { href: "financial-planner.html", label: "Planner", icon: "calendar2-check" },
    { href: "categories.html", label: "Categories", icon: "tags" },
  ];

  const linkMarkup = ({ href, label, icon }) => {
    const active = currentPage === href;
    return `<a class="navi${active ? " active" : ""}" href="${href}" title="${label}"${active ? ' aria-current="page"' : ""}><i class="bi bi-${icon}" aria-hidden="true"></i><span>${label}</span></a>`;
  };

  mount.outerHTML = `
    <nav class="app-sidebar" id="appSidebar" aria-label="Primary navigation">
      <div class="brand"><img src="images/wallet-check.png?v=2" alt=""><span>Wallet Check</span></div>
      ${links.map(linkMarkup).join("")}
      <button class="navi" id="sidebarToggle" type="button" aria-controls="appSidebar" aria-expanded="true"><i class="bi bi-layout-sidebar" aria-hidden="true"></i><span>Collapse</span></button>
      <div class="me">
        <button class="me-open" id="profileBtn" type="button" title="Profile" aria-label="Your profile"><i class="ava" id="profileInitial" style="font-style:normal" aria-hidden="true"></i><div class="who"><b id="profileName">Your profile</b><small id="profileRole">Edit details</small></div></button>
        <button class="icon-btn" id="logoutBtn" type="button" title="Log out" aria-label="Log out"><i class="bi bi-box-arrow-right" aria-hidden="true"></i></button>
      </div>
    </nav>`;
})();
