const state = {
  theme: "light",
  activePanel: "home",
  markers: [],
  layers: {
    availability: true,
    pricing: false,
    reports: false,
  },
  filters: {
    type: "all",
  },
  notifications: [
    {
      title: "Bun venit în ParkSmart",
      time: "Acum",
      description: "Selectează panoul dorit pentru a explora funcționalitățile."
    },
    {
      title: "3 locuri noi în Piața Victoriei",
      time: "acum 5 min",
      description: "Titularii au eliberat locuri între 09:00-18:00."
    }
  ],
  ownerLogs: [
    { title: "Rezervare confirmată", detail: "10:00 - 12:00 · Piața Victoriei", status: "Confirmată" },
    { title: "Raport foto rezolvat", detail: "Str. Buzesti 72", status: "Validat" }
  ]
};

const spotData = [
  {
    id: 1,
    name: "Piața Victoriei 12",
    type: "residential",
    price: 3,
    availability: "09:00 - 18:00",
    ev: true,
    occupancy: 32,
    coords: [44.4545, 26.0861],
    rating: 4.8,
    reports: 1,
  },
  {
    id: 2,
    name: "Str. Ion Campineanu 18",
    type: "public",
    price: 4,
    availability: "08:00 - 22:00",
    ev: false,
    occupancy: 65,
    coords: [44.4358, 26.0982],
    rating: 4.5,
    reports: 0,
  },
  {
    id: 3,
    name: "Bd. Decebal 56",
    type: "public",
    price: 2,
    availability: "24/7",
    ev: false,
    occupancy: 54,
    coords: [44.4261, 26.1325],
    rating: 4.2,
    reports: 2,
  },
  {
    id: 4,
    name: "Str. Constantin Daniel 3",
    type: "residential",
    price: 2.5,
    availability: "17:00 - 08:00",
    ev: false,
    occupancy: 18,
    coords: [44.4509, 26.0947],
    rating: 4.7,
    reports: 0,
  },
  {
    id: 5,
    name: "Calea Victoriei 100",
    type: "public",
    price: 5,
    availability: "07:00 - 23:00",
    ev: true,
    occupancy: 77,
    coords: [44.4373, 26.0940],
    rating: 4.4,
    reports: 3,
  },
  {
    id: 6,
    name: "Splaiul Independenței 22",
    type: "public",
    price: 3.5,
    availability: "08:00 - 20:00",
    ev: false,
    occupancy: 45,
    coords: [44.4326, 26.0934],
    rating: 4.1,
    reports: 1,
  }
];

let map;

const qs = (selector, parent = document) => parent.querySelector(selector);
const qsa = (selector, parent = document) => [...parent.querySelectorAll(selector)];

function setTheme(newTheme) {
  state.theme = newTheme;
  qs(".app").setAttribute("data-theme", newTheme);
  const toggleIcon = qs("#toggleTheme i");
  if (toggleIcon) {
    toggleIcon.className = `fas fa-${newTheme === "light" ? "moon" : "sun"}`;
  }
}

function toggleTheme() {
  setTheme(state.theme === "light" ? "dark" : "light");
}

function setActivePanel(panel) {
  state.activePanel = panel;
  qsa("[data-panel]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.panel === panel);
  });

  qsa("[data-panel-content]").forEach((section) => {
    section.classList.toggle("hidden", section.id !== `panel-${panel}`);
  });
}

function initFlatpickr() {
  if (typeof flatpickr === "undefined") return;

  flatpickr("#datePicker", {
    dateFormat: "d.m.Y",
    defaultDate: new Date(),
  });

  flatpickr("#startPicker", {
    enableTime: true,
    noCalendar: true,
    time_24hr: true,
    defaultDate: "09:00"
  });

  flatpickr("#endPicker", {
    enableTime: true,
    noCalendar: true,
    time_24hr: true,
    defaultDate: "12:00"
  });
}

function mapIcon(color) {
  return L.divIcon({
    html: `<div class="marker marker-${color}"></div>`,
    iconSize: [18, 18],
    className: ""
  });
}

function initMap() {
  if (typeof L === "undefined") return;

  map = L.map("map", { zoomControl: false }).setView([44.439663, 26.096306], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  L.control.zoom({ position: "bottomright" }).addTo(map);

  renderMarkers();
}

function renderMarkers() {
  state.markers.forEach((m) => m.remove());
  state.markers = [];

  const activeLayer = Object.entries(state.layers).find(([, value]) => value)?.[0] || "availability";

  spotData.forEach((spot) => {
    if (!passesFilters(spot)) return;

    let color;
    if (activeLayer === "pricing") {
      color = spot.price <= 3 ? "green" : spot.price <= 4 ? "orange" : "red";
    } else if (activeLayer === "reports") {
      color = spot.reports === 0 ? "green" : spot.reports <= 2 ? "orange" : "red";
    } else {
      color = spot.occupancy < 40 ? "green" : spot.occupancy < 70 ? "orange" : "red";
    }
    const marker = L.marker(spot.coords, { icon: mapIcon(color) });

    marker.addTo(map);
    marker.on("click", () => openMapPanel(spot));
    state.markers.push(marker);
  });

  updateMapMeta();
}

function openMapPanel(spot) {
  const panel = qs("[data-map-panel]");
  const body = qs("[data-map-panel-body]");
  if (!panel || !body) return;

  body.innerHTML = `
    <strong>${spot.name}</strong>
    <span>Tarif: ${spot.price.toFixed(1)} lei / oră</span>
    <span>Disponibil: ${spot.availability}</span>
    <span>Tip: ${spot.type === "public" ? "Public" : "Rezidențial"}</span>
    <span>Grad ocupare: ${spot.occupancy}%</span>
    <span>Sesizări deschise: ${spot.reports}</span>
    <button class="btn ghost" data-book-id="${spot.id}">Rezervă acest loc</button>
  `;

  panel.classList.remove("hidden");

  const action = qs('[data-book-id]');
  if (action) {
    action.addEventListener("click", () => {
      showToast("Rezervarea a fost simulată. Vei primi confirmarea în app.");
      pushNotification({
        title: `Rezervare inițiată pentru ${spot.name}`,
        time: "acum",
        description: "Fluxul de rezervare este disponibil în versiunea beta."
      });
    }, { once: true });
  }
}

function closeMapPanel() {
  const panel = qs("[data-map-panel]");
  if (panel) {
    panel.classList.add("hidden");
  }
}

function passesFilters(spot) {
  const { type } = state.filters;
  if (type === "public" && spot.type !== "public") return false;
  if (type === "residential" && spot.type !== "residential") return false;
  if (type === "evening") return spot.availability.includes("17") || spot.availability.includes("18") || spot.availability.includes("19");
  if (type === "electric") return spot.ev;
  return true;
}

function renderSpotList() {
  const container = qs("[data-spot-list]");
  if (!container) return;

  const filtered = spotData.filter(passesFilters);

  if (!filtered.length) {
    container.innerHTML = `<p style="color: var(--muted); font-size: 14px;">Nu am găsit locuri pentru filtrul ales. Încearcă alt interval.</p>`;
    return;
  }

  container.innerHTML = filtered.map((spot) => `
    <article class="spot-card">
      <header>
        <strong>${spot.name}</strong>
        <span>${spot.price.toFixed(1)} lei/oră</span>
      </header>
      <div class="spot-meta">
        <span><i class="fas fa-clock"></i> ${spot.availability}</span>
        <span><i class="fas fa-signal"></i> ${spot.occupancy}% ocupare</span>
        ${spot.ev ? '<span><i class="fas fa-bolt"></i> Încărcare EV</span>' : ""}
      </div>
      <button class="btn primary" data-reserve="${spot.id}">Rezervă</button>
    </article>
  `).join("");

  qsa("[data-reserve]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const spotId = Number(btn.dataset.reserve);
      const spot = spotData.find((item) => item.id === spotId);
      if (!spot) return;
      showToast(`Rezervare simulată pentru ${spot.name}.`);
      pushNotification({
        title: "Rezervare trimisă",
        time: "acum",
        description: `${spot.name} · ${spot.price.toFixed(1)} lei/oră`
      });
    });
  });
}

function updateStats() {
  const totalSpots = spotData.length;
  const totalBookings = Math.round(totalSpots * 4.7);
  const cityShare = Math.round(totalSpots * 4 * 30 * 0.25);

  const stats = {
    spots: totalSpots,
    bookings: totalBookings,
    "city-income": `${cityShare} lei`
  };

  Object.entries(stats).forEach(([key, value]) => {
    const el = qs(`[data-stat="${key}"]`);
    if (el) el.textContent = value;
  });

  const ownerStats = {
    bookings: 12,
    income: "420 lei",
    hours: 86
  };

  Object.entries(ownerStats).forEach(([key, value]) => {
    const el = qs(`[data-owner="${key}"]`);
    if (el) el.textContent = value;
  });
}

function renderOwnerLogs() {
  const container = qs("[data-owner-log]");
  if (!container) return;

  container.innerHTML = state.ownerLogs.map((log) => `
    <article>
      <strong>${log.title}</strong>
      <span>${log.detail}</span>
      <span>Status: ${log.status}</span>
    </article>
  `).join("");
}

function updateMapMeta() {
  const filtered = spotData.filter(passesFilters);
  const available = filtered.filter((spot) => spot.occupancy < 50).length;
  const busy = filtered.filter((spot) => spot.occupancy >= 50).length;
  const ev = filtered.filter((spot) => spot.ev).length;

  const meta = {
    available,
    busy,
    ev
  };

  Object.entries(meta).forEach(([key, value]) => {
    const el = qs(`[data-meta="${key}"]`);
    if (el) el.textContent = value;
  });
}

function handleFilterClick(event) {
  const button = event.target.closest("[data-filter]");
  if (!button) return;

  state.filters.type = button.dataset.filter;
  qsa("[data-filter]").forEach((chip) => chip.classList.toggle("active", chip === button));
  renderSpotList();
  renderMarkers();
}

function initScenario() {
  const values = {
    standard: { spots: 18, occupancy: 58, revenue: 360 },
    office: { spots: 26, occupancy: 74, revenue: 520 },
    events: { spots: 32, occupancy: 88, revenue: 670 }
  };

  const update = (scenario) => {
    const data = values[scenario];
    if (!data) return;
    qs('[data-scenario="spots"]').textContent = data.spots;
    qs('[data-scenario="occupancy"]').textContent = `${data.occupancy}%`;
    qs('[data-scenario="revenue"]').textContent = `${data.revenue} lei`;
  };

  update("standard");

  qsa("[data-scenario-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      qsa("[data-scenario-option]").forEach((item) => item.classList.toggle("active", item === btn));
      update(btn.dataset.scenarioOption);
    });
  });
}

function pushNotification(notification) {
  state.notifications.unshift(notification);
  updateNotifications();
}

function updateNotifications() {
  const list = qs("[data-notification-list]");
  const badge = qs("[data-badge]");

  if (badge) {
    badge.textContent = state.notifications.length;
  }

  if (!list) return;

  list.innerHTML = state.notifications
    .map((item) => `
      <li>
        <strong>${item.title}</strong>
        <span>${item.time}</span>
        <p>${item.description}</p>
      </li>
    `)
    .join("");
}

function showToast(message) {
  const toast = qs("[data-toast]");
  const span = qs("[data-toast-message]");
  if (!toast || !span) return;
  span.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function openModal() {
  qs("#demoModal")?.classList.remove("hidden");
}

function closeModal() {
  qs("#demoModal")?.classList.add("hidden");
}

function bindEvents() {
  qsa("[data-panel]").forEach((btn) => {
    btn.addEventListener("click", () => setActivePanel(btn.dataset.panel));
  });

  qs("#toggleTheme")?.addEventListener("click", toggleTheme);
  qs("[data-sidebar]")?.addEventListener("click", handleFilterClick);
  qsa("[data-layer]").forEach((btn) => btn.addEventListener("click", () => toggleLayer(btn)));

  qs("[data-close-map-panel]")?.addEventListener("click", closeMapPanel);
  qs("#openNotifications")?.addEventListener("click", () => {
    qs("#notificationDrawer")?.classList.toggle("hidden");
  });
  qs("#closeNotifications")?.addEventListener("click", () => qs("#notificationDrawer")?.classList.add("hidden"));
  qs("#bookDemo")?.addEventListener("click", openModal);
  qs("#ctaButton")?.addEventListener("click", openModal);
  qs("#closeModal")?.addEventListener("click", closeModal);
  qs("#submitDemo")?.addEventListener("click", () => {
    closeModal();
    showToast("Ți-am înregistrat solicitarea. Te contactăm în 24h.");
    pushNotification({
      title: "Solicitare primită",
      time: "acum",
      description: "Echipa ParkSmart va reveni cu detalii pentru demo."
    });
  });

  qsa(".hero-actions .btn").forEach((btn) => {
    btn.addEventListener("click", () => setActivePanel(btn.dataset.panel));
  });

  qs("#saveOwner")?.addEventListener("click", () => {
    const zone = qs("#ownerZone")?.value || "Zonă nouă";
    const price = Number(qs("#ownerPrice")?.value || 3).toFixed(1);
    const schedule = qs("#ownerSchedule")?.value || "09:00 - 18:00";

    state.ownerLogs.unshift({
      title: "Loc publicat",
      detail: `${zone} · ${schedule}`,
      status: `${price} lei/oră`
    });

    renderOwnerLogs();
    showToast("Locul a fost publicat în ecosistemul ParkSmart.");
  });

}

function toggleLayer(btn) {
  if (!btn) return;
  const layer = btn.dataset.layer;
  qsa("[data-layer]").forEach((el) => el.classList.toggle("active", el === btn));
  Object.keys(state.layers).forEach((key) => {
    state.layers[key] = key === layer;
  });
  renderMarkers();
  showToast(`Am schimbat vizualizarea pentru ${btn.textContent.trim()}.`);
}

function initMarkersStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .marker {
      width: 18px;
      height: 18px;
      border-radius: 6px 6px 0 0;
      transform: rotate(45deg) translate(-50%, -50%);
      position: relative;
      border: 3px solid rgba(255, 255, 255, 0.9);
    }
    .marker::after {
      content: '';
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.9);
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
    }
    .marker-green { background: #22c55e; }
    .marker-orange { background: #fb923c; }
    .marker-red { background: #ef4444; }
  `;
  document.head.appendChild(style);
}

function init() {
  setTheme(state.theme);
  setActivePanel(state.activePanel);
  initFlatpickr();
  initMarkersStyles();
  initMap();
  updateStats();
  renderSpotList();
  renderOwnerLogs();
  initScenario();
  updateNotifications();
  bindEvents();
}

document.addEventListener("DOMContentLoaded", init);
