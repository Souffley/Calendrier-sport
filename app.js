/* =========================================================
   Mon Calendrier Sport — toute la logique de l'application
   Les données sont enregistrées dans le navigateur (localStorage).
   ========================================================= */

const STORAGE_KEY = "calendrier-sport-v1";
const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const EMOJIS = ["🧘‍♀️", "🏃‍♀️", "💪", "🤸‍♀️", "🚴‍♀️", "💃", "🥊", "🏋️‍♀️", "🦵", "🍑", "🔥", "🌸", "🐰", "⭐"];

/* ---------- Données ---------- */

// Structure : { sports: [{id, name, url, duration, emoji}],
//               plan: { "0": idSport ou null, ... "6": ... }   (0 = lundi)
//               done: { "2026-12-11": {name, emoji} } }
let data = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.sports && saved.plan && saved.done) return saved;
  } catch (e) { /* données illisibles : on repart de zéro */ }
  return { sports: [], plan: {}, done: {} };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function findSport(id) {
  return data.sports.find(s => s.id === id) || null;
}

/* ---------- Outils pour les dates ---------- */

// Clé de date au format AAAA-MM-JJ (heure locale)
function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// Index du jour avec lundi = 0 ... dimanche = 6
function weekdayIndex(d) {
  return (d.getDay() + 6) % 7;
}

function mondayOf(d) {
  const m = new Date(d);
  m.setDate(m.getDate() - weekdayIndex(m));
  return m;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/* ---------- Petites aides ---------- */

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2000);
}

function normalizeUrl(url) {
  url = url.trim();
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  return url;
}

/* ---------- Cocher / décocher une séance ---------- */

function toggleDone(date) {
  const key = dateKey(date);
  if (data.done[key]) {
    delete data.done[key];
    toast("Séance décochée");
  } else {
    const sport = findSport(data.plan[weekdayIndex(date)]);
    data.done[key] = sport
      ? { name: sport.name, emoji: sport.emoji }
      : { name: "Sport", emoji: "✅" };
    const cheers = ["Bravo ! 🎉", "Bien joué ! 💙", "Trop fière de toi ! ✨", "Séance validée ! 💪"];
    toast(cheers[Math.floor(Math.random() * cheers.length)]);
  }
  save();
  renderAll();
}

/* =========================================================
   Écran « Semaine »
   ========================================================= */

let editMode = false;

function renderWeek() {
  const list = document.getElementById("week-list");
  const t = today();
  const monday = mondayOf(t);
  const sunday = addDays(monday, 6);
  const fmt = { day: "numeric", month: "short" };

  document.getElementById("week-title").textContent =
    `Semaine du ${monday.toLocaleDateString("fr-FR", fmt)} au ${sunday.toLocaleDateString("fr-FR", fmt)}`;
  document.getElementById("week-hint").classList.toggle("hidden", !editMode);
  document.getElementById("toggle-edit").textContent = editMode ? "✔️ Terminé" : "✏️ Organiser";

  if (editMode && data.sports.length === 0) {
    list.innerHTML = `
      <div class="card empty">
        <span class="big">🎬</span>
        Ajoute d'abord tes vidéos dans l'onglet <b>Mes sports</b>.
      </div>`;
    return;
  }

  list.innerHTML = "";
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const key = dateKey(date);
    const sport = findSport(data.plan[i]);
    const isToday = key === dateKey(t);
    const isFuture = date > t;
    const isDone = Boolean(data.done[key]);

    const card = document.createElement("div");
    card.className = "card day" + (isToday ? " today" : "") + (isDone ? " is-done" : "");

    const dayLabel = `${DAY_NAMES[i]} ${date.getDate()}${isToday ? " · aujourd'hui" : ""}`;
    const emoji = isDone ? "✅" : (sport ? sport.emoji : "😴");

    let middle;
    if (editMode) {
      const options = [`<option value="">😴 Repos</option>`]
        .concat(data.sports.map(s =>
          `<option value="${s.id}" ${s.id === data.plan[i] ? "selected" : ""}>${escapeHtml(s.emoji)} ${escapeHtml(s.name)}</option>`
        )).join("");
      middle = `<select data-day="${i}">${options}</select>`;
    } else if (sport) {
      middle = `
        <div class="day-sport">${escapeHtml(sport.name)}</div>
        <div class="day-meta">${sport.duration ? sport.duration + " min" : ""}</div>`;
    } else {
      middle = `<div class="day-sport">Repos</div><div class="day-meta">Profite bien 🌿</div>`;
    }

    let actions = "";
    if (!editMode && sport) {
      actions = `
        <div class="day-actions">
          <a class="btn small" href="${escapeHtml(sport.url)}" target="_blank" rel="noopener">▶️ Vidéo</a>
          <button class="btn small ${isDone ? "done" : "ghost"}" data-done="${i}" ${isFuture ? "disabled" : ""}>
            ${isDone ? "✅ Fait" : "Fait ?"}
          </button>
        </div>`;
    }

    card.innerHTML = `
      <div class="day-emoji">${escapeHtml(emoji)}</div>
      <div class="day-info">
        <div class="day-name">${dayLabel}</div>
        ${middle}
      </div>
      ${actions}`;
    list.appendChild(card);
  }
}

document.getElementById("week-list").addEventListener("change", e => {
  if (e.target.matches("select[data-day]")) {
    data.plan[e.target.dataset.day] = e.target.value || null;
    save();
    renderAll();
    toast("Enregistré ✔️");
  }
});

document.getElementById("week-list").addEventListener("click", e => {
  const btn = e.target.closest("button[data-done]");
  if (!btn) return;
  const date = addDays(mondayOf(today()), Number(btn.dataset.done));
  toggleDone(date);
});

document.getElementById("toggle-edit").addEventListener("click", () => {
  editMode = !editMode;
  renderWeek();
});

/* =========================================================
   Écran « Suivi » (calendrier)
   ========================================================= */

let shownMonth = new Date(today().getFullYear(), today().getMonth(), 1);

function renderCalendar() {
  const t = today();
  const year = shownMonth.getFullYear();
  const month = shownMonth.getMonth();

  document.getElementById("month-title").textContent =
    shownMonth.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  const grid = document.getElementById("cal-grid");
  grid.innerHTML = "";

  // Cases vides avant le 1er du mois
  const first = new Date(year, month, 1);
  for (let i = 0; i < weekdayIndex(first); i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day empty-cell";
    grid.appendChild(empty);
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const key = dateKey(date);
    const done = data.done[key];
    const isFuture = date > t;

    const cell = document.createElement("button");
    cell.className = "cal-day"
      + (done ? " done" : "")
      + (key === dateKey(t) ? " today" : "")
      + (isFuture ? " future" : "");
    cell.innerHTML = `<span>${d}</span>${done ? `<span class="em">${escapeHtml(done.emoji)}</span>` : ""}`;
    if (done) cell.title = done.name;
    if (!isFuture) cell.addEventListener("click", () => toggleDone(date));
    else cell.disabled = true;
    grid.appendChild(cell);
  }

  renderStats();
}

function renderStats() {
  const t = today();
  const keys = Object.keys(data.done);

  // Séances du mois affiché
  const prefix = dateKey(shownMonth).slice(0, 7);
  const monthCount = keys.filter(k => k.startsWith(prefix)).length;

  // Cette semaine : faites / prévues
  const monday = mondayOf(t);
  let weekDone = 0, weekPlanned = 0;
  for (let i = 0; i < 7; i++) {
    if (data.plan[i] && findSport(data.plan[i])) weekPlanned++;
    if (data.done[dateKey(addDays(monday, i))]) weekDone++;
  }

  document.getElementById("stats").innerHTML = `
    <div class="stat"><b>${weekDone}/${weekPlanned}</b><span>cette semaine</span></div>
    <div class="stat"><b>${monthCount}</b><span>ce mois-ci</span></div>
    <div class="stat"><b>${keys.length}</b><span>au total</span></div>`;
}

document.getElementById("prev-month").addEventListener("click", () => {
  shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() - 1, 1);
  renderCalendar();
});
document.getElementById("next-month").addEventListener("click", () => {
  shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1);
  renderCalendar();
});

/* =========================================================
   Écran « Mes sports » (bibliothèque)
   ========================================================= */

function renderLibrary() {
  const list = document.getElementById("library-list");

  if (data.sports.length === 0) {
    list.innerHTML = `
      <div class="card empty">
        <span class="big">🎬</span>
        Aucun sport pour l'instant.<br>
        Touche <b>＋ Ajouter</b> et colle le lien d'une vidéo que tu aimes !
      </div>`;
    return;
  }

  list.innerHTML = data.sports.map(s => `
    <div class="card sport">
      <div class="day-emoji">${escapeHtml(s.emoji)}</div>
      <div class="day-info">
        <div class="day-sport">${escapeHtml(s.name)}</div>
        <div class="day-meta">${s.duration ? s.duration + " min · " : ""}<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">voir la vidéo</a></div>
      </div>
      <div class="day-actions">
        <button class="btn small ghost" data-edit="${s.id}">Modifier</button>
        <button class="btn small ghost" data-delete="${s.id}">Supprimer</button>
      </div>
    </div>`).join("");
}

document.getElementById("library-list").addEventListener("click", e => {
  const editBtn = e.target.closest("[data-edit]");
  const delBtn = e.target.closest("[data-delete]");
  if (editBtn) openDialog(findSport(editBtn.dataset.edit));
  if (delBtn) {
    const sport = findSport(delBtn.dataset.delete);
    if (sport && confirm(`Supprimer « ${sport.name} » ?`)) {
      data.sports = data.sports.filter(s => s.id !== sport.id);
      // On retire aussi ce sport du planning de la semaine
      for (const day in data.plan) if (data.plan[day] === sport.id) data.plan[day] = null;
      save();
      renderAll();
      toast("Sport supprimé");
    }
  }
});

/* ---------- Fenêtre ajout / modification ---------- */

const dialog = document.getElementById("sport-dialog");
const form = document.getElementById("sport-form");
const picker = document.getElementById("emoji-picker");
let editingId = null;

// Accès aux champs du formulaire par leur nom
const field = name => form.elements[name];

function selectEmoji(emoji) {
  field("emoji").value = emoji;
  picker.querySelectorAll("button").forEach(b =>
    b.classList.toggle("selected", b.dataset.emoji === emoji));
}

picker.innerHTML = EMOJIS.map(e => `<button type="button" data-emoji="${e}">${e}</button>`).join("");
picker.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) selectEmoji(b.dataset.emoji);
});

function openDialog(sport) {
  editingId = sport ? sport.id : null;
  document.getElementById("dialog-title").textContent = sport ? "Modifier le sport" : "Nouveau sport";
  field("name").value = sport ? sport.name : "";
  field("url").value = sport ? sport.url : "";
  field("duration").value = sport && sport.duration ? sport.duration : "";
  selectEmoji(sport ? sport.emoji : EMOJIS[0]);
  dialog.showModal();
}

document.getElementById("add-sport").addEventListener("click", () => openDialog(null));
document.getElementById("cancel-dialog").addEventListener("click", () => dialog.close());

form.addEventListener("submit", e => {
  e.preventDefault();
  const values = {
    name: field("name").value.trim(),
    url: normalizeUrl(field("url").value),
    duration: field("duration").value ? Number(field("duration").value) : null,
    emoji: field("emoji").value || EMOJIS[0],
  };
  if (!values.name) return;

  if (editingId) {
    Object.assign(findSport(editingId), values);
    toast("Sport modifié ✔️");
  } else {
    data.sports.push({ id: Date.now().toString(36), ...values });
    toast("Sport ajouté 🎉");
  }
  save();
  dialog.close();
  renderAll();
});

/* ---------- Sauvegarde : exporter / importer ---------- */

document.getElementById("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `sauvegarde-sport-${dateKey(today())}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  toast("Sauvegarde téléchargée 💾");
});

document.getElementById("import-input").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!imported.sports || !imported.plan || !imported.done) throw new Error();
    if (confirm("Remplacer tes données actuelles par cette sauvegarde ?")) {
      data = imported;
      save();
      renderAll();
      toast("Sauvegarde restaurée ✔️");
    }
  } catch {
    alert("Ce fichier n'est pas une sauvegarde valide.");
  }
  e.target.value = "";
});

/* =========================================================
   Navigation entre les onglets
   ========================================================= */

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".view").forEach(v =>
      v.classList.toggle("active", v.id === "view-" + tab.dataset.view));
    window.scrollTo(0, 0);
  });
});

/* =========================================================
   Démarrage
   ========================================================= */

function renderAll() {
  renderWeek();
  renderCalendar();
  renderLibrary();
}

document.getElementById("today-label").textContent =
  new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// Si on revient sur l'appli un autre jour, on rafraîchit l'affichage
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    document.getElementById("today-label").textContent =
      new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    renderAll();
  }
});

renderAll();

// Permet à l'appli de s'installer et de marcher hors connexion
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
