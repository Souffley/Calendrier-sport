# 🏃‍♀️ Mon Calendrier Sport

Petite application pour organiser mes séances de sport de la semaine (vidéos internet) et suivre ma régularité.

## Les 3 écrans
- **📅 Planning** : semaine par semaine (‹ ›), avec plusieurs séances possibles par jour, un bouton ▶️ pour la vidéo et un rond à cocher.
  Le bouton **✏️ Organiser** permet d'ajouter / retirer des séances. Le bouton **📋 Copier** recopie la semaine affichée sur la suivante.
- **🗓️ Suivi** : le calendrier du mois (séances faites et prévues) et quelques statistiques. Toucher un jour ouvre sa semaine.
- **🎬 Mes sports** : mes playlists et mes sports (avec ou sans vidéo) + sauvegarde.

## Les fichiers
| Fichier | À quoi il sert |
|---|---|
| `index.html` | La structure des pages (les textes, les boutons) |
| `style.css` | Le style (couleurs, formes). Les couleurs sont en haut du fichier |
| `app.js` | Le fonctionnement (ce qui se passe quand on clique) |
| `icons.js` | Les icônes dessinées (Pilates, renfo, piscine, posture, corde à sauter…) |
| `manifest.json` | Le nom et l'icône de l'appli quand on l'installe sur le téléphone |
| `sw.js` | Permet à l'appli de s'ouvrir sans internet |
| `icons/` | Les icônes de l'appli |

## Mes données
Elles sont enregistrées dans le navigateur du téléphone (rien n'est envoyé sur internet).
Penser à faire **Exporter** de temps en temps dans « Mes sports ».
