// ============================================================
// wallet-ui.js - shared look-ups and building blocks.
// ============================================================
// window.WalletCheckUI holds the icon and colour lists, the small
// markup helpers (tiles, chips, icons, pies) and the side panel used
// by every add/edit form, so each page looks and behaves the same.
// ============================================================
(function () {
  "use strict";

  // Icon name (without "bi-") -> words shown on hover and matched by search.
  const ICON_GROUPS = {
    "Goals": { bullseye: "Goal target", flag: "Milestone", star: "Wish", trophy: "Achievement", umbrella: "Emergency fund rainy day", "piggy-bank": "Savings", safe: "Safe reserve", rocket: "Launch big plan", gem: "Jewellery ring", "balloon-heart": "Wedding anniversary", hearts: "Marriage couple", "house-heart": "Dream home", passport: "Abroad visa", "award": "Reward prize" },
    "Food and drink": { "cup-hot": "Food coffee tea", "egg-fried": "Meals breakfast restaurant", basket: "Groceries", cart: "Supermarket", "cup-straw": "Drinks juice", cup: "Cafe mug", cake: "Birthday cake", cake2: "Treats bakery", cookie: "Snacks biscuits", egg: "Eggs", fire: "Barbecue gas cooking" },
    "Home and bills": { "house-door": "Home rent", house: "House", building: "Apartment", "lightning-charge": "Electricity", droplet: "Water", wifi: "Internet", router: "Broadband", receipt: "Bills", "telephone": "Landline", lightbulb: "Lights", "door-open": "Moving", lamp: "Furniture", "thermometer-half": "Heating cooling", fan: "Air conditioning", plug: "Appliances", key: "Keys deposit", trash: "Waste", tools: "Repairs", hammer: "Building work renovation", "paint-bucket": "Painting decorating", bucket: "Cleaning", "flower1": "Garden flowers", tree: "Land outdoors garden" },
    "Transport and travel": { "car-front": "Car", "fuel-pump": "Fuel petrol", "ev-station": "EV charging", "bus-front": "Bus", "train-front": "Train", "taxi-front": "Taxi ride", bicycle: "Bicycle cycling", scooter: "Scooter bike", truck: "Delivery moving", airplane: "Travel flight", luggage: "Trip luggage", suitcase: "Holiday suitcase", map: "Map tour", compass: "Adventure", "geo-alt": "Places", globe: "World overseas", ticket: "Ticket toll", "p-square": "Parking" },
    "Shopping": { bag: "Shopping clothes", handbag: "Handbag", shop: "Shop", cart3: "Online order", sunglasses: "Accessories", eyeglasses: "Glasses", watch: "Watch", smartwatch: "Smart watch", scissors: "Hair salon", brush: "Beauty makeup", magic: "Cosmetics", gift: "Gifts", "box-seam": "Parcel" },
    "Health and fitness": { "heart-pulse": "Health", hospital: "Hospital", capsule: "Medicine", prescription2: "Prescription pharmacy", bandaid: "First aid", lungs: "Medical tests", activity: "Fitness gym", stopwatch: "Running training", dribbble: "Sports ball", eye: "Eye care", peace: "Yoga wellbeing" },
    "People and pets": { people: "Family", person: "Personal", "person-hearts": "Partner", "chat-heart": "Friends", balloon: "Party celebration", heart: "Pets love charity", "emoji-smile": "Children kids", "backpack": "School kids", "bug": "Pet care", "suit-heart": "Donation", feather: "Birds", "calendar-heart": "Anniversary date" },
    "Learning and work": { mortarboard: "Education university", book: "Books", "journal-text": "Course notes", pencil: "Stationery", briefcase: "Work business", laptop: "Laptop computer", "pc-display": "Desktop computer", keyboard: "Computer parts", printer: "Printing", translate: "Languages", easel: "Workshop training", "patch-check": "Certificate exam", newspaper: "News", calculator: "Accounting" },
    "Fun and devices": { controller: "Games", film: "Movies cinema", tv: "TV streaming", "music-note-beamed": "Music", headphones: "Headphones", speaker: "Speaker audio", mic: "Concert singing", camera: "Camera photos", phone: "Phone mobile", tablet: "Tablet", joystick: "Gaming", "dice-5": "Hobbies board games", palette: "Art craft", puzzle: "Puzzles toys", "ticket-perforated": "Events shows" },
    "Money and other": { bank: "Bank loan", wallet2: "Wallet cash", "cash-stack": "Cash", "cash-coin": "Coins change", coin: "Coin", "credit-card": "Credit card", percent: "Interest tax", "graph-up-arrow": "Investments", "shield-check": "Insurance", "arrow-repeat": "Subscriptions", "file-earmark-text": "Documents fees", cloud: "Cloud storage", "envelope": "Post", tag: "Tag label", box: "Storage", "exclamation-circle": "Fines unexpected", "three-dots": "Other" },
  };

  const COLORS = {
    "#ff9a00": "Orange", "#e0b000": "Gold", "#ffd54f": "Yellow", "#a4c639": "Lime",
    "#4a9620": "Green", "#78c841": "Light green", "#00897b": "Dark teal", "#00a3ad": "Teal",
    "#45bdf0": "Sky blue", "#4a86e0": "Blue", "#c62828": "Red", "#ff8a80": "Coral",
    "#ff6699": "Pink", "#d58bb0": "Rose", "#8a5a44": "Brown", "#8e8e93": "Gray",
  };
  const PIE = { expense: "#c62828", saving: "#78c841", left: "#ffbb29" };

  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const num = (value) => window.formatShort(value, false);
  const money = (value) => window.formatShort(value);
  const whole = (value) => window.formatShort(Math.round(value), false);
  const sum = (list, pick) => list.reduce((total, item) => total + Number(pick(item) || 0), 0);
  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  // ---------- Markup helpers ----------
  const safeColor = (color) => (/^#[0-9a-f]{6}$/i.test(color || "") ? color : "#8e8e93");

  // Accepts "cup-hot", "bi-cup-hot", an emoji, or nothing (first letter).
  function glyph(iconName, name) {
    const plain = String(iconName || "").replace(/^bi-/, "");
    if (/^[a-z0-9-]+$/.test(plain)) return `<i class="bi bi-${plain}" aria-hidden="true"></i>`;
    return `<span aria-hidden="true">${esc(plain || (name || "?").trim().charAt(0).toUpperCase())}</span>`;
  }
  const icon = (look) => `<span class="ic" style="--c:${safeColor(look.color)}">${glyph(look.icon, look.name)}</span>`;
  const tag = (tone, text) => `<span class="tag t-${tone}">${esc(text)}</span>`;
  const chip = (look) => `<span class="ct" style="--c:${safeColor(look.color)}">${esc(look.name)}</span>`;
  const tile = (tone, iconName, label, value) =>
    `<div class="tile t-${tone}"><i class="bi bi-${iconName}" aria-hidden="true"></i><div><span>${esc(label)}</span><b>${esc(value)}</b></div></div>`;
  const swatch = (color, label, value) =>
    `<div class="leg"><span><i class="dot" style="background:${safeColor(color)}"></i>${esc(label)}</span><b>${num(value)}</b></div>`;
  const segment = (attr, options, active) =>
    `<div class="seg">${options.map(([key, label]) => `<button type="button" data-${attr}="${key}" aria-pressed="${key === active}">${esc(label)}</button>`).join("")}</div>`;
  const blank = (iconName, title, text, button = "") =>
    `<div class="blank"><i class="bi bi-${iconName}" aria-hidden="true"></i><b>${esc(title)}</b><span>${esc(text)}</span>${button ? `<div>${button}</div>` : ""}</div>`;

  // Biggest first, zeroes dropped, with whole-number percentages.
  function shares(parts) {
    const total = sum(parts, (part) => part.value) || 1;
    return parts.filter((part) => part.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((part) => ({ ...part, percent: Math.round((part.value / total) * 100) }));
  }

  function textOn(color) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    return r * 0.299 + g * 0.587 + b * 0.114 < 120 ? "#fff" : "#1f2a3f";
  }

  // parts: [{ label, value, color, percent }]
  function pie(parts, size = "") {
    const shown = parts.filter((part) => part.value > 0);
    const total = sum(shown, (part) => part.value);
    let angle = -Math.PI / 2;
    const at = (a, r) => `${60 + r * Math.cos(a)},${60 + r * Math.sin(a)}`;
    const slices = shown.map((part) => {
      const color = safeColor(part.color);
      const size2 = (part.value / total) * Math.PI * 2;
      const end = angle + size2;
      const mid = angle + size2 / 2;
      const title = `<title>${esc(part.label)}: ${num(part.value)} (${part.percent}%)</title>`;
      const shape = shown.length === 1
        ? `<circle cx="60" cy="60" r="58" fill="${color}">${title}</circle>`
        : `<path d="M60,60 L${at(angle, 58)} A58,58 0 ${size2 > Math.PI ? 1 : 0} 1 ${at(end, 58)} Z" fill="${color}">${title}</path>`;
      const radius = shown.length === 1 ? 0 : part.percent < 9 ? 47 : 36;
      const text = part.percent >= 5
        ? `<text x="${60 + radius * Math.cos(mid)}" y="${64 + radius * Math.sin(mid)}" text-anchor="middle" fill="${textOn(color)}">${part.percent}%</text>`
        : "";
      angle = end;
      return shape + text;
    }).join("");
    return `<svg class="pie ${size}" viewBox="0 0 120 120" role="img" aria-label="${esc(shown.map((p) => `${p.label} ${p.percent}%`).join(", "))}">${slices}</svg>`;
  }

  // ---------- Messages ----------
  let snackTimer;
  function toast(message) {
    let box = document.getElementById("snack");
    if (!box) {
      document.body.insertAdjacentHTML("beforeend", '<div class="snack" id="snack" role="status"></div>');
      box = document.getElementById("snack");
    }
    box.textContent = message;
    box.classList.add("on");
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => box.classList.remove("on"), 2600);
  }

  function showPageAlert(message, type = "danger") {
    const alertBox = document.getElementById("pageAlert");
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `alert alert-${type}`;
    if (type === "success") window.autoHideAlert(alertBox, 3500);
  }
  const hidePageAlert = () => document.getElementById("pageAlert")?.classList.add("d-none");

  // Whole numbers and decimals, thousands commas allowed. null when invalid.
  function readAmount(input) {
    const text = String(input.value).replace(/,/g, "").trim();
    if (!/^\d*\.?\d*$/.test(text) || !/\d/.test(text)) return null;
    const value = Math.round(Number(text) * 100) / 100;
    return value <= 9999999999.99 ? value : null;
  }

  // ---------- Side panels ----------
  // Panels stack: "New category" can open over the Add panel and return to it.
  const openPanels = [];
  let veil;

  function closePanel(panel) {
    const index = openPanels.findIndex((entry) => entry.panel === panel);
    if (index < 0) return;
    const [{ returnTo }] = openPanels.splice(index, 1);
    panel.classList.remove("on");
    panel.inert = true;
    veil.classList.toggle("on", openPanels.length > 0);
    const under = openPanels[openPanels.length - 1];
    if (under) under.panel.inert = false;
    if (returnTo && returnTo.isConnected) returnTo.focus();
  }

  function openPanel(panel, focusTarget) {
    if (!veil) {
      veil = document.createElement("div");
      veil.className = "veil";
      document.body.appendChild(veil);
      veil.addEventListener("click", () => closePanel(openPanels[openPanels.length - 1].panel));
      document.addEventListener("keydown", (event) => {
        const top = openPanels[openPanels.length - 1];
        // Keys in an open dropdown list belong to the list, so Escape closes only it.
        if (!top || event.target.tagName === "OPTION") return;
        if (event.key === "Escape") { event.preventDefault(); closePanel(top.panel); return; }
        if (event.key !== "Tab") return;
        const items = Array.from(top.panel.querySelectorAll("button, input, select, textarea, summary"))
          .filter((item) => item.offsetParent && !item.disabled);
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      });
    }
    if (!openPanels.some((entry) => entry.panel === panel)) {
      openPanels.forEach((entry) => { entry.panel.inert = true; });
      openPanels.push({ panel, returnTo: document.activeElement });
    }
    panel.inert = false;
    void panel.offsetWidth; // Start the slide from the closed position.
    veil.classList.add("on");
    panel.classList.add("on");
    setTimeout(() => (focusTarget?.() || panel.querySelector("button")).focus(), 60);
  }

  function iconPicker(selected, goalsFirst) {
    const names = Object.keys(ICON_GROUPS);
    const order = goalsFirst ? names : [...names.slice(1), names[0]];
    const known = names.some((name) => selected in ICON_GROUPS[name]);
    const button = (key, label) =>
      `<button type="button" data-icon="${esc(key)}" data-words="${esc(`${key} ${label}`.toLowerCase())}" aria-pressed="${key === selected}" aria-label="${esc(label)}" title="${esc(label)}">${glyph(key)}</button>`;
    return `<input class="field" type="search" data-icon-search placeholder="Search icons" aria-label="Search icons">
      <div class="icon-list">
        ${selected && !known ? `<div data-icon-group><span class="lab">Current icon</span><div class="icons">${button(selected, "Current icon")}</div></div>` : ""}
        ${order.map((name) => `<div data-icon-group><span class="lab">${name}</span><div class="icons">${Object.entries(ICON_GROUPS[name]).map(([key, label]) => button(key, label)).join("")}</div></div>`).join("")}
        <p class="mute small" data-icon-none hidden style="padding:16px 0">No icons match.</p>
      </div>`;
  }

  // Field: { id, label, type, value, options, optional, max, hint, min, when }
  // Types: text, note, amount, date, select, check, choice, color, icon.
  // when: [id, value] shows the field only while that choice has that value.
  function fieldMarkup(field) {
    const id = `f-${field.id}`;
    const value = field.value == null ? "" : field.value;
    const label = `<label class="lab" for="${id}">${esc(field.label)}</label>`;
    switch (field.type) {
      case "check":
        return `<label class="chk"><input type="checkbox" id="${id}" ${value ? "checked" : ""}><span>${esc(field.label)}${field.hint ? `<br><span class="mute small">${esc(field.hint)}</span>` : ""}</span></label>`;
      case "color":
        return `<span class="lab">${esc(field.label)}</span><input type="hidden" id="${id}" value="${safeColor(value)}">
          <div class="cols">${Object.entries(COLORS).map(([hex, name]) => `<button type="button" data-color="${hex}" style="--sw:${hex}" aria-pressed="${hex === value}" aria-label="${name}" title="${name}"><i class="bi bi-check-lg" aria-hidden="true"></i></button>`).join("")}</div>
          <label class="own"><input type="color" data-own-color value="${safeColor(value)}"><span>Pick any other colour</span></label>`;
      case "icon":
        return `<span class="lab">${esc(field.label)}</span><input type="hidden" id="${id}" value="${esc(value)}">${iconPicker(value, field.goals)}`;
      case "select":
        return `${label}<select class="field" id="${id}">${field.options.map(([key, text]) => `<option value="${esc(key)}" ${String(key) === String(value) ? "selected" : ""}>${esc(text)}</option>`).join("")}</select>`;
      case "choice":
        return `<span class="lab" id="${id}-label">${esc(field.label)}</span><input type="hidden" id="${id}" value="${esc(value)}"><div data-choice-for="${field.id}" role="group" aria-labelledby="${id}-label">${segment("choice", field.options, value)}</div>`;
      case "note":
        return `${label}<textarea class="field" id="${id}" rows="2" maxlength="${field.max || 500}">${esc(value)}</textarea>`;
      default: {
        const extra = field.type === "date" ? 'type="date"' : field.type === "amount" ? 'inputmode="decimal" autocomplete="off"' : `maxlength="${field.max || 150}"`;
        return `${label}<input class="field" id="${id}" value="${esc(value)}" ${extra}>`;
      }
    }
  }

  let formPanel;
  let formConfig;

  function setColor(value) {
    const field = formConfig.fields.find((entry) => entry.type === "color");
    formPanel.querySelector(`#f-${field.id}`).value = value;
    formPanel.style.setProperty("--pc", value);
    formPanel.querySelector("[data-own-color]").value = value;
    formPanel.querySelectorAll("[data-color]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.color === value)));
  }

  const isHidden = (field) => Boolean(field.when) && formPanel.querySelector(`#f-${field.when[0]}`).value !== field.when[1];
  function showFields() {
    formConfig.fields.filter((field) => field.when).forEach((field) => {
      formPanel.querySelector(`[data-when-for="${field.id}"]`).hidden = isHidden(field);
    });
  }

  function choose(button) {
    const group = button.closest("[data-choice-for]");
    const { choice } = button.dataset;
    formPanel.querySelector(`#f-${group.dataset.choiceFor}`).value = choice;
    group.querySelectorAll("[data-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    showFields();
    formConfig.onChoice?.(group.dataset.choiceFor, choice, formPanel);
  }

  function searchIcons(query) {
    const words = query.trim().toLowerCase();
    let found = false;
    formPanel.querySelectorAll("[data-icon-group]").forEach((group) => {
      let any = false;
      group.querySelectorAll("[data-icon]").forEach((button) => {
        const match = button.dataset.words.includes(words);
        button.hidden = !match;
        any = any || match;
      });
      group.hidden = !any;
      found = found || any;
    });
    formPanel.querySelector("[data-icon-none]").hidden = found;
  }

  function buildFormPanel() {
    formPanel = document.createElement("form");
    formPanel.className = "panel";
    formPanel.noValidate = true;
    formPanel.setAttribute("role", "dialog");
    formPanel.setAttribute("aria-modal", "true");
    formPanel.setAttribute("aria-labelledby", "formPanelTitle");
    formPanel.innerHTML = `
      <div class="head"><h2 id="formPanelTitle"></h2><button type="button" class="pill round" data-close aria-label="Close"><i class="bi bi-x-lg" aria-hidden="true"></i></button></div>
      <div class="panel-body" data-body></div>
      <div class="err" data-error role="alert"></div>
      <div class="panel-foot" data-foot><button type="submit" class="pill go" data-submit></button></div>`;
    document.body.appendChild(formPanel);

    formPanel.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if ("close" in button.dataset) closePanel(formPanel);
      else if (button.dataset.choice !== undefined) choose(button);
      else if (button.dataset.color) setColor(button.dataset.color);
      else if (button.dataset.icon !== undefined) {
        formPanel.querySelector(`#f-${formConfig.fields.find((f) => f.type === "icon").id}`).value = button.dataset.icon;
        formPanel.querySelectorAll("[data-icon]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      } else formConfig.onClick?.(button, formPanel);
    });
    formPanel.addEventListener("input", (event) => {
      if ("ownColor" in event.target.dataset) setColor(event.target.value);
      if ("iconSearch" in event.target.dataset) searchIcons(event.target.value);
    });
    formPanel.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && "iconSearch" in event.target.dataset) event.preventDefault();
    });
    formPanel.addEventListener("submit", submitForm);
  }

  async function submitForm(event) {
    event.preventDefault();
    const config = formConfig;
    const error = formPanel.querySelector("[data-error]");
    const submit = formPanel.querySelector("[data-submit]");
    if (submit.disabled) return;
    error.textContent = "";
    const values = {};
    for (const field of config.fields) {
      if (isHidden(field)) continue;
      const input = formPanel.querySelector(`#f-${field.id}`);
      if (field.type === "check") { values[field.id] = input.checked; continue; }
      const text = input.value.trim();
      let problem = "";
      if (field.type === "amount") {
        values[field.id] = text === "" ? null : readAmount(input);
        if (text === "" ? !field.optional : !values[field.id]) problem = "Enter an amount above zero.";
      } else {
        values[field.id] = text;
        if (!text && !field.optional) problem = `Fill in "${field.label}".`;
      }
      if (problem) { error.textContent = problem; input.focus(); return; }
    }
    submit.disabled = true;
    try {
      const message = await config.onSubmit(values);
      if (formConfig === config && !config.keepOpen) closePanel(formPanel);
      if (message) toast(message);
    } catch (problem) {
      console.error(problem);
      if (formConfig === config) error.textContent = problem.message || "Something went wrong. Try again.";
    } finally {
      if (formConfig === config) submit.disabled = false;
    }
  }

  // Opens the shared form panel. onSubmit returns a message to show, or
  // throws an Error whose message is shown inside the panel.
  function form(config) {
    if (!formPanel) buildFormPanel();
    formConfig = { fields: [], ...config };
    formPanel.querySelector("#formPanelTitle").textContent = config.title;
    formPanel.querySelector("[data-error]").textContent = "";
    formPanel.querySelector("[data-foot]").hidden = !config.submit;
    const submit = formPanel.querySelector("[data-submit]");
    submit.textContent = config.submit || "";
    submit.className = `pill ${config.danger ? "bad" : "go"}`;
    submit.disabled = false;
    const colorField = formConfig.fields.find((field) => field.type === "color");
    formPanel.style.setProperty("--pc", colorField ? safeColor(colorField.value) : "var(--color-blue)");
    formPanel.querySelector("[data-body]").innerHTML =
      (config.note ? `<p class="mute">${esc(config.note)}</p>` : "") +
      formConfig.fields.map((field) => (field.when ? `<div data-when-for="${field.id}">${fieldMarkup(field)}</div>` : fieldMarkup(field))).join("") + (config.after || "");
    showFields();
    document.body.appendChild(formPanel); // Keep it above a panel that is already open.
    openPanel(formPanel, () => config.danger
      ? formPanel.querySelector("[data-close]")
      : formPanel.querySelector("[data-body] input:not([type=hidden]), [data-body] select, [data-body] button") || submit);
    return formPanel;
  }

  // An open actions menu closes when anything outside it is clicked.
  document.addEventListener("click", (event) => {
    document.querySelectorAll("details.menu[open]").forEach((menu) => {
      if (!menu.contains(event.target)) menu.removeAttribute("open");
    });
  });

  window.WalletCheckUI = {
    ICON_GROUPS, COLORS, PIE, esc, num, money, whole, sum, cap, icon, glyph, tag, chip, tile, swatch, segment,
    blank, shares, pie, toast, showPageAlert, hidePageAlert, readAmount, openPanel, closePanel, form, safeColor,
    closeForm: () => formPanel && closePanel(formPanel),
  };
})();
