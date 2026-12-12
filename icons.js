/* =========================================================
   Icônes dessinées pour l'appli (format SVG).
   Chaque icône est un petit dessin de 24 × 24 traits.
   Pour en ajouter une : copie une ligne et change le dessin.
   ========================================================= */

const ICONS = {
  pilates: {
    label: "Pilates",
    svg: `<circle cx="6.5" cy="7" r="2"/><path d="M7.6 9.6 11 17.6 19.5 10"/><path d="M8.8 12 16 9"/><path d="M3 19.5h18"/>`,
  },
  renfo: {
    label: "Renforcement",
    svg: `<path d="M7.5 12h9"/><rect x="4.5" y="7.5" width="3" height="9" rx="1"/><rect x="16.5" y="7.5" width="3" height="9" rx="1"/><path d="M2.5 10v4M21.5 10v4"/>`,
  },
  piscine: {
    label: "Piscine",
    svg: `<circle cx="17" cy="6.5" r="2"/><path d="M4 12c2.5-3.5 6-4.5 9.5-2.5l2 1.5"/><path d="M2 15.5c1.7-1.3 3.3-1.3 5 0s3.3 1.3 5 0 3.3-1.3 5 0 3.3 1.3 5 0"/><path d="M2 19.5c1.7-1.3 3.3-1.3 5 0s3.3 1.3 5 0 3.3-1.3 5 0 3.3 1.3 5 0"/>`,
  },
  posture: {
    label: "Posture",
    svg: `<circle cx="12" cy="4.5" r="2"/><path d="M12 8v13"/><path d="M8 10h8"/><path d="M10.3 13h3.4M10.3 16h3.4"/><path d="M8.5 19h7"/><path d="M4 4v17" stroke-dasharray="1.5 2.5"/>`,
  },
  corde: {
    label: "Corde à sauter",
    svg: `<rect x="3" y="2.5" width="3" height="7.5" rx="1.5"/><rect x="18" y="2.5" width="3" height="7.5" rx="1.5"/><path d="M4.5 10c0 14 15 14 15 0"/>`,
  },
  yoga: {
    label: "Yoga",
    svg: `<path d="M12 18c-3-3-3-9 0-13 3 4 3 10 0 13z"/><path d="M12 18c-4 0-7.5-3-8-7 3 0 6 2 8 7z"/><path d="M12 18c4 0 7.5-3 8-7-3 0-6 2-8 7z"/><path d="M5 21h14"/>`,
  },
  cardio: {
    label: "Cardio",
    svg: `<path d="M12 20c-7-5-9-8-9-11.5a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2C21 12 19 15 12 20z"/><path d="M6 12h3l1.5-2.5 2 4.5 1.5-2h4"/>`,
  },
  course: {
    label: "Course",
    svg: `<path d="M3 17.5V12l5-2.2 2.2 2.6 4 1.1c4 .6 6.8 1.7 6.8 3.6v1.4H3z"/><path d="M3 15.5h18"/><path d="M9.3 11.2l1.4-1.1M11.4 12.6l1.4-1.1"/>`,
  },
  velo: {
    label: "Vélo",
    svg: `<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7H6M15 9l-1-2.5h2.5M8.5 7h3"/>`,
  },
  etirements: {
    label: "Étirements",
    svg: `<circle cx="12" cy="4" r="2"/><path d="M12 7.5V14l-3.5 6.5M12 14l3.5 6.5M12 9.5 6 5M12 9.5 18 5"/>`,
  },
  danse: {
    label: "Danse",
    svg: `<path d="M9 18V5.5l10-2.5v13"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/><path d="M9 9l10-2.5"/>`,
  },
  playlist: {
    label: "Playlist",
    svg: `<path d="M4 6h12M4 11h12M4 16h6"/><path d="M14 14.5l6 3.5-6 3.5z"/>`,
  },
  repos: {
    label: "Repos",
    svg: `<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>`,
  },
};

// Quelques emojis en plus, pour varier
const EXTRA_EMOJIS = ["🧘‍♀️", "🏃‍♀️", "💪", "🤸‍♀️", "🚴‍♀️", "💃", "🥊", "🏊‍♀️", "🍑", "🔥", "🌸", "⭐"];

// Liste de toutes les icônes proposées dans l'appli
const ICON_CHOICES = Object.keys(ICONS)
  .filter(k => k !== "repos")
  .map(k => "svg:" + k)
  .concat(EXTRA_EMOJIS);

// Transforme une icône enregistrée ("svg:pilates" ou un emoji) en HTML affichable
function iconHtml(icon) {
  if (typeof icon === "string" && icon.startsWith("svg:")) {
    const def = ICONS[icon.slice(4)];
    if (def) {
      return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="${def.label}">${def.svg}</svg>`;
    }
  }
  const text = String(icon || "⭐").replace(/[&<>"']/g, "");
  return `<span class="emo">${text}</span>`;
}
