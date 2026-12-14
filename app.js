/* =========================================================
   Mon Calendrier Sport — toute la logique de l'application
   Les données sont enregistrées dans le navigateur (localStorage).
   Les icônes sont dans icons.js.
   ========================================================= */

const STORAGE_KEY = "calendrier-sport-v2";
const OLD_STORAGE_KEY = "calendrier-sport-v1";
const BACKUP_KEY = "calendrier-sport-secours";   // copie de secours automatique
const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

/* =========================================================
   Données
   ---------------------------------------------------------
   {
     version: 2,
     sports:    [{ id, name, url, duration, note, icon }],
     playlists: [{ id, name, icon, items: [idSport, idSport, ...] }],
     days: {
       "2026-12-14": [
         { uid, type: "sport" | "playlist", ref: id, done: true/false,
           snap: { name, icon } }   // copie du nom/icône, au cas où on supprime le sport
       ]
     }
   }
   ========================================================= */

let data = load();

function emptyData() {
  return { version: 2, sports: [], playlists: [], days: {} };
}

function readJson(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

function isEmpty(d) {
  return !d || (d.sports.length === 0 && d.playlists.length === 0 && Object.keys(d.days).length === 0);
}

function load() {
  try {
    const saved = readJson(STORAGE_KEY);
    if (isV2(saved)) return saved;
    // Données abîmées ou absentes : on essaie la copie de secours automatique
    const backup = readJson(BACKUP_KEY);
    if (backup && isV2(backup.data) && !isEmpty(backup.data)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(backup.data));
      return backup.data;
    }
    // Ancienne version de l'appli : on convertit ses données
    const old = readJson(OLD_STORAGE_KEY);
    if (isV1(old)) {
      const converted = migrateV1(old);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(converted));
      return converted;
    }
  } catch (e) { /* données illisibles : on repart de zéro */ }
  return emptyData();
}

function isV2(d) { return d && Array.isArray(d.sports) && Array.isArray(d.playlists) && d.days; }
function isV1(d) { return d && Array.isArray(d.sports) && d.plan && d.done; }

// Convertit les données de la 1re version (une semaine type + jours faits)
function migrateV1(old) {
  const result = emptyData();
  result.sports = old.sports.map(s => ({
    id: s.id, name: s.name, url: s.url || "", duration: s.duration || null,
    note: "", icon: s.emoji || "⭐",
  }));
  const byId = id => result.sports.find(s => s.id === id);

  // La semaine type est recopiée sur cette semaine et les 3 suivantes
  const monday = mondayOf(today());
  for (let w = 0; w < 4; w++) {
    for (let i = 0; i < 7; i++) {
      const sport = byId(old.plan[i]);
      if (sport) result.days[dateKey(addDays(monday, w * 7 + i))] = [newEntry("sport", sport.id, sport)];
    }
  }

  // Les séances déjà faites sont gardées
  for (const [key, done] of Object.entries(old.done)) {
    const list = result.days[key] || (result.days[key] = []);
    const sport = result.sports.find(s => s.name === done.name);
    const planned = list.find(e => !e.done && sport && e.ref === sport.id);
    if (planned) planned.done = true;
    else list.push({ ...newEntry("sport", sport ? sport.id : null, { name: done.name, icon: done.emoji }), done: true });
  }
  return result;
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Copie de secours : au plus une fois par jour, on garde une copie des données (si elles ne sont pas vides)
function autoBackup() {
  if (isEmpty(data)) return;
  const backup = readJson(BACKUP_KEY);
  if (backup && backup.date === dateKey(today())) return;
  localStorage.setItem(BACKUP_KEY, JSON.stringify({ date: dateKey(today()), data }));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function findSport(id) { return data.sports.find(s => s.id === id) || null; }
function findPlaylist(id) { return data.playlists.find(p => p.id === id) || null; }

function newEntry(type, ref, source) {
  return { uid: uid(), type, ref, done: false, snap: { name: source.name, icon: source.icon } };
}

function entriesOf(key) {
  return data.days[key] || [];
}

// Donne toutes les infos à afficher pour une séance du planning
function resolve(entry) {
  if (entry.type === "playlist") {
    const pl = findPlaylist(entry.ref);
    if (pl) {
      const items = pl.items.map(findSport).filter(Boolean);
      const duration = items.reduce((sum, s) => sum + (s.duration || 0), 0);
      return { name: pl.name, icon: pl.icon, items, duration, url: "", note: `${items.length} sport${items.length > 1 ? "s" : ""}` };
    }
  } else {
    const s = findSport(entry.ref);
    if (s) return { ...s, items: null };
  }
  // Sport ou playlist supprimé : on affiche la copie gardée
  return { name: entry.snap.name, icon: entry.snap.icon, items: null, url: "", note: "", duration: null };
}

/* ---------- Outils pour les dates ---------- */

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

// lundi = 0 ... dimanche = 6
function weekdayIndex(d) { return (d.getDay() + 6) % 7; }

function mondayOf(d) {
  const m = new Date(d);
  m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - weekdayIndex(m));
  return m;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function formatShort(d) {
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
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
  if (!url) return "";
  // Si on colle le texte de partage de Bilibili (« 【Titre】 https://b23.tv/... »), on garde seulement le lien
  const found = url.match(/https?:\/\/[^\s]+/i);
  if (found) return found[0];
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  return url;
}

/* ---------- Ouvrir les vidéos directement dans l'application (Android) ---------- */

const SETTINGS_KEY = "calendrier-sport-reglages";
const settings = Object.assign({ openInApp: true }, readJson(SETTINGS_KEY) || {});
function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }

const IS_ANDROID = /android/i.test(navigator.userAgent);

// Applications connues : pour chaque site, le nom du « paquet » Android de l'appli
const VIDEO_APPS = [
  { test: /(^|\.)bilibili\.tv$/i, package: "com.bstar.intl" },                  // Bilibili international
  { test: /(^|\.)(bilibili\.com|b23\.tv)$/i, package: "tv.danmaku.bili" },       // Bilibili
  { test: /(^|\.)(youtube\.com|youtu\.be)$/i, package: "com.google.android.youtube" },
];

// Transforme un lien internet en lien « intent » Android : le téléphone ouvre
// directement l'appli, et si elle n'est pas installée, la page internet (browser_fallback_url).
function appLink(url) {
  if (!IS_ANDROID || !settings.openInApp) return null;
  let u;
  try { u = new URL(url); } catch (e) { return null; }
  const app = VIDEO_APPS.find(a => a.test.test(u.hostname));
  if (!app) return null;
  const fallback = ";S.browser_fallback_url=" + encodeURIComponent(url) + ";end";

  // Bilibili : on vise directement la vidéo dans l'appli (bilibili://video/BV...)
  if (app.package === "tv.danmaku.bili") {
    const m = u.pathname.match(/\/video\/(BV[0-9A-Za-z]{10}|av(\d+))/i);
    if (m) {
      const id = m[2] || m[1];
      return `intent://video/${id}#Intent;scheme=bilibili;package=${app.package}${fallback}`;
    }
  }
  // Sinon (liens courts b23.tv, YouTube…) : on donne le lien internet à l'appli
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=${app.package}${fallback}`;
}

function metaText(info) {
  return [info.duration ? info.duration + " min" : "", info.note || ""].filter(Boolean).join(" · ");
}

function videoButton(url, small) {
  if (!url) return "";
  const intent = appLink(url);
  const target = intent ? "" : ` target="_blank" rel="noopener"`;
  return `<a class="btn ${small ? "tiny" : "small"}" href="${escapeHtml(intent || url)}"${target}>▶️${small ? "" : " Vidéo"}</a>`;
}

const CHEERS = ["Bravo ! 🎉", "Bien joué ! 💙", "Trop fière de toi ! ✨", "Séance validée ! 💪", "Yes ! 🌟"];

/* =========================================================
   Écran « Planning »
   ========================================================= */

let weekStart = mondayOf(today());
let editMode = false;

function renderWeek() {
  const t = today();
  const sunday = addDays(weekStart, 6);
  const isCurrentWeek = dateKey(weekStart) === dateKey(mondayOf(t));

  document.getElementById("week-title").textContent = isCurrentWeek
    ? "Cette semaine"
    : `Du ${formatShort(weekStart)} au ${formatShort(sunday)}`;
  document.getElementById("this-week").classList.toggle("hidden", isCurrentWeek);
  document.getElementById("week-hint").classList.toggle("hidden", !editMode);
  document.getElementById("toggle-edit").textContent = editMode ? "✔️ Terminé" : "✏️ Organiser";

  const list = document.getElementById("week-list");
  list.innerHTML = "";

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const key = dateKey(date);
    const entries = entriesOf(key);
    const isToday = key === dateKey(t);
    const isFuture = date > t;
    const allDone = entries.length > 0 && entries.every(e => e.done);

    const card = document.createElement("div");
    card.id = "day-" + key;
    card.className = "card day" + (isToday ? " today" : "") + (allDone ? " is-done" : "");

    const rows = entries.map(e => entryHtml(e, key, isFuture)).join("");
    const rest = entries.length === 0
      ? `<div class="entry rest"><div class="entry-icon">${iconHtml("svg:repos")}</div><div class="entry-info"><div class="entry-name">Repos</div><div class="entry-meta">Profite bien 🌿</div></div></div>`
      : "";
    const addBtn = editMode ? `<button class="btn small ghost add-to-day" data-add="${key}">＋ Ajouter</button>` : "";

    card.innerHTML = `
      <div class="day-head">
        <span class="day-name">${DAY_NAMES[i]} ${date.getDate()}</span>
        ${isToday ? `<span class="badge">aujourd'hui</span>` : ""}
        ${allDone ? `<span class="badge done">✅ tout fait</span>` : ""}
      </div>
      ${rows}${rest}${addBtn}`;
    list.appendChild(card);
  }
}

function entryHtml(entry, key, isFuture) {
  const info = resolve(entry);
  let actions;
  if (editMode) {
    actions = `<button class="btn tiny ghost" data-remove="${entry.uid}" data-key="${key}" aria-label="Retirer">✕</button>`;
  } else {
    actions = `
      ${videoButton(info.url)}
      <button class="check ${entry.done ? "on" : ""}" data-toggle="${entry.uid}" data-key="${key}"
        ${isFuture ? "disabled" : ""} aria-label="Marquer comme fait">${entry.done ? "✓" : ""}</button>`;
  }

  // Pour une playlist : la liste de ses sports, chacun avec sa vidéo
  let sub = "";
  if (info.items && !editMode) {
    sub = `<ol class="sub">${info.items.map(s => `
      <li>
        <span class="sub-icon">${iconHtml(s.icon)}</span>
        <span class="sub-name">${escapeHtml(s.name)}${s.duration ? ` <small>${s.duration} min</small>` : ""}</span>
        ${videoButton(s.url, true)}
      </li>`).join("")}</ol>`;
  }

  return `
    <div class="entry ${entry.done ? "done" : ""} ${info.items ? "is-playlist" : ""}">
      <div class="entry-icon">${iconHtml(info.icon)}</div>
      <div class="entry-info">
        <div class="entry-name">${escapeHtml(info.name)}</div>
        <div class="entry-meta">${escapeHtml(metaText(info))}</div>
      </div>
      <div class="entry-actions">${actions}</div>
    </div>${sub}`;
}

document.getElementById("week-list").addEventListener("click", e => {
  const toggle = e.target.closest("[data-toggle]");
  const remove = e.target.closest("[data-remove]");
  const add = e.target.closest("[data-add]");

  if (toggle) {
    const entry = entriesOf(toggle.dataset.key).find(x => x.uid === toggle.dataset.toggle);
    if (!entry) return;
    entry.done = !entry.done;
    const info = resolve(entry);
    entry.snap = { name: info.name, icon: info.icon };
    save();
    renderAll();
    toast(entry.done ? CHEERS[Math.floor(Math.random() * CHEERS.length)] : "Séance décochée");
  }

  if (remove) {
    const key = remove.dataset.key;
    data.days[key] = entriesOf(key).filter(x => x.uid !== remove.dataset.remove);
    if (data.days[key].length === 0) delete data.days[key];
    save();
    renderAll();
  }

  if (add) openPicker(add.dataset.add);
});

document.getElementById("toggle-edit").addEventListener("click", () => {
  editMode = !editMode;
  renderWeek();
});

document.getElementById("prev-week").addEventListener("click", () => { weekStart = addDays(weekStart, -7); renderWeek(); });
document.getElementById("next-week").addEventListener("click", () => { weekStart = addDays(weekStart, 7); renderWeek(); });
document.getElementById("this-week").addEventListener("click", () => { weekStart = mondayOf(today()); renderWeek(); });

// Copier toute la semaine affichée sur la semaine suivante
document.getElementById("copy-week").addEventListener("click", () => {
  const hasSomething = [0, 1, 2, 3, 4, 5, 6].some(i => entriesOf(dateKey(addDays(weekStart, i))).length);
  if (!hasSomething) { toast("Cette semaine est vide"); return; }

  const nextStart = addDays(weekStart, 7);
  const nextHasSomething = [7, 8, 9, 10, 11, 12, 13].some(i => entriesOf(dateKey(addDays(weekStart, i))).length);
  const question = `Copier ce planning sur la semaine du ${formatShort(nextStart)} au ${formatShort(addDays(nextStart, 6))} ?`
    + (nextHasSomething ? "\n\n⚠️ Cette semaine-là a déjà des séances : elles seront remplacées." : "");
  if (!confirm(question)) return;

  for (let i = 0; i < 7; i++) {
    const src = entriesOf(dateKey(addDays(weekStart, i)));
    const dstKey = dateKey(addDays(weekStart, i + 7));
    if (src.length) {
      data.days[dstKey] = src.map(e => ({ ...e, uid: uid(), done: false, snap: { ...e.snap } }));
    } else {
      delete data.days[dstKey];
    }
  }
  save();
  weekStart = addDays(weekStart, 7);
  renderAll();
  toast("Semaine copiée 📋");
});

/* ---------- Fenêtre « Ajouter à un jour » ---------- */

const pickDialog = document.getElementById("pick-dialog");
let pickKey = null;

function openPicker(key) {
  pickKey = key;
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  document.getElementById("pick-title").textContent =
    "Ajouter au " + date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  const list = document.getElementById("pick-list");
  if (data.sports.length === 0 && data.playlists.length === 0) {
    list.innerHTML = `<p class="hint">Ta bibliothèque est vide : ajoute d'abord des sports dans l'onglet <b>Mes sports</b>.</p>`;
  } else {
    const choice = (type, item, meta) => `
      <button class="choice" data-type="${type}" data-id="${item.id}">
        <span class="entry-icon">${iconHtml(item.icon)}</span>
        <span class="choice-text"><b>${escapeHtml(item.name)}</b><small>${escapeHtml(meta)}</small></span>
      </button>`;
    list.innerHTML =
      (data.playlists.length ? `<p class="group-label">Playlists</p>` : "") +
      data.playlists.map(p => choice("playlist", p, resolve({ type: "playlist", ref: p.id, snap: p }).note)).join("") +
      (data.sports.length ? `<p class="group-label">Sports</p>` : "") +
      data.sports.map(s => choice("sport", s, metaText(s) || (s.url ? "vidéo" : ""))).join("");
  }
  pickDialog.showModal();
}

document.getElementById("pick-list").addEventListener("click", e => {
  const btn = e.target.closest(".choice");
  if (!btn) return;
  const source = btn.dataset.type === "playlist" ? findPlaylist(btn.dataset.id) : findSport(btn.dataset.id);
  if (!source) return;
  (data.days[pickKey] || (data.days[pickKey] = [])).push(newEntry(btn.dataset.type, source.id, source));
  save();
  pickDialog.close();
  renderAll();
  toast(`${source.name} ajouté ✔️`);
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
    const entries = entriesOf(key);
    const done = entries.filter(e => e.done);
    const planned = entries.length - done.length;

    const icons = done.slice(0, 2).map(e => `<span class="mini">${iconHtml(resolve(e).icon)}</span>`).join("")
      + (done.length > 2 ? `<span class="more">+${done.length - 2}</span>` : "");

    const cell = document.createElement("button");
    cell.className = "cal-day"
      + (done.length ? " done" : "")
      + (key === dateKey(t) ? " today" : "")
      + (date > t ? " future" : "");
    cell.innerHTML = `
      <span class="num">${d}</span>
      <span class="minis">${icons}</span>
      ${planned ? `<i class="dot planned"></i>` : ""}`;
    cell.addEventListener("click", () => goToDay(date));
    grid.appendChild(cell);
  }

  renderStats();
}

function renderStats() {
  const monday = mondayOf(today());
  let weekDone = 0, weekTotal = 0;
  for (let i = 0; i < 7; i++) {
    const entries = entriesOf(dateKey(addDays(monday, i)));
    weekTotal += entries.length;
    weekDone += entries.filter(e => e.done).length;
  }

  const prefix = dateKey(shownMonth).slice(0, 7);
  let monthDone = 0, total = 0;
  for (const [key, entries] of Object.entries(data.days)) {
    const n = entries.filter(e => e.done).length;
    total += n;
    if (key.startsWith(prefix)) monthDone += n;
  }

  document.getElementById("stats").innerHTML = `
    <div class="stat"><b>${weekDone}/${weekTotal}</b><span>cette semaine</span></div>
    <div class="stat"><b>${monthDone}</b><span>${shownMonth.toLocaleDateString("fr-FR", { month: "long" })}</span></div>
    <div class="stat"><b>${total}</b><span>au total</span></div>`;
}

// Ouvre le planning sur la semaine du jour touché dans le calendrier
function goToDay(date) {
  weekStart = mondayOf(date);
  showView("week");
  renderWeek();
  const card = document.getElementById("day-" + dateKey(date));
  if (card) {
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("flash");
    setTimeout(() => card.classList.remove("flash"), 1200);
  }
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
   Écran « Mes sports » : playlists + sports
   ========================================================= */

function renderLibrary() {
  // --- Playlists ---
  const plList = document.getElementById("playlist-list");
  if (data.playlists.length === 0) {
    plList.innerHTML = `<div class="card empty small-empty">Regroupe plusieurs sports dans une playlist (ex : « Échauffement + Pilates + Étirements »).</div>`;
  } else {
    plList.innerHTML = data.playlists.map(p => {
      const info = resolve({ type: "playlist", ref: p.id, snap: p });
      return `
        <div class="card lib-item">
          <div class="entry-icon">${iconHtml(p.icon)}</div>
          <div class="entry-info">
            <div class="entry-name">${escapeHtml(p.name)}</div>
            <div class="entry-meta">${escapeHtml(metaText(info))}</div>
            <div class="entry-meta">${info.items.map(s => escapeHtml(s.name)).join(" → ")}</div>
          </div>
          <div class="entry-actions col">
            <button class="btn tiny ghost" data-edit-playlist="${p.id}">Modifier</button>
            <button class="btn tiny ghost" data-delete-playlist="${p.id}">Supprimer</button>
          </div>
        </div>`;
    }).join("");
  }

  // --- Sports ---
  const list = document.getElementById("library-list");
  if (data.sports.length === 0) {
    list.innerHTML = `
      <div class="card empty">
        <span class="big">🎬</span>
        Aucun sport pour l'instant.<br>
        Touche <b>＋ Sport</b> pour ajouter une vidéo, ou un sport sans vidéo (natation, course…).
      </div>`;
    return;
  }
  list.innerHTML = data.sports.map(s => `
    <div class="card lib-item">
      <div class="entry-icon">${iconHtml(s.icon)}</div>
      <div class="entry-info">
        <div class="entry-name">${escapeHtml(s.name)}</div>
        <div class="entry-meta">
          ${escapeHtml(metaText(s))}${metaText(s) ? " · " : ""}${s.url
            ? (appLink(s.url)
              ? `<a href="${escapeHtml(appLink(s.url))}">voir la vidéo</a>`
              : `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">voir la vidéo</a>`)
            : "sans vidéo"}
        </div>
      </div>
      <div class="entry-actions col">
        <button class="btn tiny ghost" data-edit-sport="${s.id}">Modifier</button>
        <button class="btn tiny ghost" data-delete-sport="${s.id}">Supprimer</button>
      </div>
    </div>`).join("");
}

// Retire des séances futures (non faites) un sport ou une playlist supprimé
function removeFromPlanning(type, id) {
  for (const key of Object.keys(data.days)) {
    data.days[key] = data.days[key].filter(e => e.done || !(e.type === type && e.ref === id));
    if (data.days[key].length === 0) delete data.days[key];
  }
}

document.getElementById("view-library").addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;

  if (t.dataset.editSport) openSportDialog(findSport(t.dataset.editSport));
  if (t.dataset.editPlaylist) openPlaylistDialog(findPlaylist(t.dataset.editPlaylist));

  if (t.dataset.deleteSport) {
    const sport = findSport(t.dataset.deleteSport);
    if (sport && confirm(`Supprimer « ${sport.name} » ?\nIl sera aussi retiré des playlists et des séances prévues (les séances déjà faites restent).`)) {
      data.sports = data.sports.filter(s => s.id !== sport.id);
      data.playlists.forEach(p => { p.items = p.items.filter(id => id !== sport.id); });
      removeFromPlanning("sport", sport.id);
      save();
      renderAll();
      toast("Sport supprimé");
    }
  }

  if (t.dataset.deletePlaylist) {
    const pl = findPlaylist(t.dataset.deletePlaylist);
    if (pl && confirm(`Supprimer la playlist « ${pl.name} » ?\nLes sports qu'elle contient sont gardés.`)) {
      data.playlists = data.playlists.filter(p => p.id !== pl.id);
      removeFromPlanning("playlist", pl.id);
      save();
      renderAll();
      toast("Playlist supprimée");
    }
  }
});

/* ---------- Sélecteur d'icônes (utilisé dans les 2 fenêtres) ---------- */

function setupIconPicker(form) {
  const picker = form.querySelector(".icon-picker");
  const input = form.elements["icon"];
  picker.innerHTML = ICON_CHOICES.map(ic => `<button type="button" data-icon="${ic}">${iconHtml(ic)}</button>`).join("");
  picker.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) selectIcon(form, b.dataset.icon);
  });
  return input;
}

function selectIcon(form, icon) {
  form.elements["icon"].value = icon;
  form.querySelectorAll(".icon-picker button").forEach(b =>
    b.classList.toggle("selected", b.dataset.icon === icon));
}

/* ---------- Fenêtre sport ---------- */

const sportDialog = document.getElementById("sport-dialog");
const sportForm = document.getElementById("sport-form");
const sf = name => sportForm.elements[name];
let editingSportId = null;
setupIconPicker(sportForm);

function openSportDialog(sport) {
  editingSportId = sport ? sport.id : null;
  document.getElementById("sport-dialog-title").textContent = sport ? "Modifier le sport" : "Nouveau sport";
  sf("name").value = sport ? sport.name : "";
  sf("url").value = sport ? sport.url : "";
  sf("duration").value = sport && sport.duration ? sport.duration : "";
  sf("note").value = sport ? sport.note || "" : "";
  selectIcon(sportForm, sport ? sport.icon : "svg:pilates");
  sportDialog.showModal();
}

document.getElementById("add-sport").addEventListener("click", () => openSportDialog(null));

sportForm.addEventListener("submit", e => {
  e.preventDefault();
  const values = {
    name: sf("name").value.trim(),
    url: normalizeUrl(sf("url").value),
    duration: sf("duration").value ? Number(sf("duration").value) : null,
    note: sf("note").value.trim(),
    icon: sf("icon").value || "svg:pilates",
  };
  if (!values.name) return;

  if (editingSportId) {
    Object.assign(findSport(editingSportId), values);
    toast("Sport modifié ✔️");
  } else {
    data.sports.push({ id: uid(), ...values });
    toast("Sport ajouté 🎉");
  }
  save();
  sportDialog.close();
  renderAll();
});

/* ---------- Fenêtre playlist ---------- */

const playlistDialog = document.getElementById("playlist-dialog");
const playlistForm = document.getElementById("playlist-form");
let editingPlaylistId = null;
let draftItems = [];   // la liste des sports en cours de modification
setupIconPicker(playlistForm);

function renderDraftItems() {
  const box = document.getElementById("playlist-items");
  if (draftItems.length === 0) {
    box.innerHTML = `<p class="hint">Vide pour l'instant.</p>`;
  } else {
    box.innerHTML = draftItems.map((id, i) => {
      const s = findSport(id);
      return `
        <div class="pl-row">
          <span class="pl-num">${i + 1}</span>
          <span class="sub-icon">${iconHtml(s.icon)}</span>
          <span class="pl-name">${escapeHtml(s.name)}</span>
          <button type="button" class="btn tiny ghost" data-move="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
          <button type="button" class="btn tiny ghost" data-move="${i}" data-dir="1" ${i === draftItems.length - 1 ? "disabled" : ""} aria-label="Descendre">↓</button>
          <button type="button" class="btn tiny ghost" data-drop="${i}" aria-label="Retirer">✕</button>
        </div>`;
    }).join("");
  }
}

function openPlaylistDialog(pl) {
  editingPlaylistId = pl ? pl.id : null;
  document.getElementById("playlist-dialog-title").textContent = pl ? "Modifier la playlist" : "Nouvelle playlist";
  playlistForm.elements["name"].value = pl ? pl.name : "";
  selectIcon(playlistForm, pl ? pl.icon : "svg:playlist");
  draftItems = pl ? pl.items.filter(findSport) : [];

  document.getElementById("playlist-choices").innerHTML = data.sports.length
    ? data.sports.map(s => `
        <button type="button" class="chip" data-pick="${s.id}">
          <span class="sub-icon">${iconHtml(s.icon)}</span>${escapeHtml(s.name)}
        </button>`).join("")
    : `<p class="hint">Ajoute d'abord des sports dans « Mes sports ».</p>`;

  renderDraftItems();
  playlistDialog.showModal();
}

document.getElementById("add-playlist").addEventListener("click", () => openPlaylistDialog(null));

document.getElementById("playlist-choices").addEventListener("click", e => {
  const b = e.target.closest("[data-pick]");
  if (!b) return;
  draftItems.push(b.dataset.pick);
  renderDraftItems();
});

document.getElementById("playlist-items").addEventListener("click", e => {
  const move = e.target.closest("[data-move]");
  const drop = e.target.closest("[data-drop]");
  if (move) {
    const i = Number(move.dataset.move), j = i + Number(move.dataset.dir);
    [draftItems[i], draftItems[j]] = [draftItems[j], draftItems[i]];
  }
  if (drop) draftItems.splice(Number(drop.dataset.drop), 1);
  renderDraftItems();
});

playlistForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = playlistForm.elements["name"].value.trim();
  if (!name) return;
  if (draftItems.length === 0) { toast("Ajoute au moins un sport"); return; }
  const values = { name, icon: playlistForm.elements["icon"].value || "svg:playlist", items: [...draftItems] };

  if (editingPlaylistId) {
    Object.assign(findPlaylist(editingPlaylistId), values);
    toast("Playlist modifiée ✔️");
  } else {
    data.playlists.push({ id: uid(), ...values });
    toast("Playlist créée 🎶");
  }
  save();
  playlistDialog.close();
  renderAll();
});

/* ---------- Fermeture des fenêtres ---------- */

document.querySelectorAll("dialog").forEach(dlg => {
  dlg.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => dlg.close()));
  // Toucher en dehors de la fenêtre la ferme aussi
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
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
    let imported = JSON.parse(await file.text());
    if (isV1(imported)) imported = migrateV1(imported);
    if (!isV2(imported)) throw new Error();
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

function showView(name) {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === name));
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
  window.scrollTo(0, 0);
}

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => showView(tab.dataset.view));
});

/* =========================================================
   Démarrage
   ========================================================= */

// Chaque écran est dessiné séparément : si l'un a un problème, les autres s'affichent quand même
function renderAll() {
  safeRender(renderWeek, "week-list");
  safeRender(renderCalendar, "cal-grid");
  safeRender(renderLibrary, "library-list");
  safeRender(renderBackupInfo, "auto-info");
}

function safeRender(fn, containerId) {
  try {
    fn();
  } catch (err) {
    console.error(err);
    const box = document.getElementById(containerId);
    if (box) {
      box.innerHTML = `<div class="card empty">😕 Petit souci d'affichage.<br>
        Tes données sont gardées. Ferme complètement l'appli et rouvre-la.<br><small>${escapeHtml(err.message)}</small></div>`;
    }
  }
}

const openInAppBox = document.getElementById("open-in-app");
openInAppBox.checked = settings.openInApp;
openInAppBox.addEventListener("change", () => {
  settings.openInApp = openInAppBox.checked;
  saveSettings();
  renderAll();
  toast(settings.openInApp ? "Les vidéos s'ouvriront dans l'appli" : "Les vidéos s'ouvriront dans le navigateur");
});

function renderBackupInfo() {
  const backup = readJson(BACKUP_KEY);
  const info = document.getElementById("auto-info");
  const btn = document.getElementById("restore-auto");
  if (backup && backup.data) {
    const [y, m, d] = backup.date.split("-").map(Number);
    info.textContent = `Copie de secours automatique du ${new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} : `
      + `${backup.data.sports.length} sport(s), ${backup.data.playlists.length} playlist(s).`;
    btn.classList.remove("hidden");
  } else {
    info.textContent = "";
    btn.classList.add("hidden");
  }
}

document.getElementById("restore-auto").addEventListener("click", () => {
  const backup = readJson(BACKUP_KEY);
  if (!backup || !isV2(backup.data)) return;
  if (confirm("Remplacer tes données actuelles par la copie de secours automatique ?")) {
    data = backup.data;
    save();
    renderAll();
    toast("Copie de secours restaurée ✔️");
  }
});

function updateTodayLabel() {
  document.getElementById("today-label").textContent =
    new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

// Si on revient sur l'appli un autre jour, on rafraîchit l'affichage
let lastDay = dateKey(today());
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && dateKey(today()) !== lastDay) {
    lastDay = dateKey(today());
    weekStart = mondayOf(today());
    updateTodayLabel();
    renderAll();
  }
});

updateTodayLabel();
autoBackup();
renderAll();

// Permet à l'appli de s'installer et de marcher hors connexion
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
