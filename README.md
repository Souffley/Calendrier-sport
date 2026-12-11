# 🏃‍♀️ Mon Calendrier Sport

Petite application pour organiser mes séances de sport de la semaine (vidéos internet) et suivre ma régularité.

## Les 3 écrans
- **📅 Semaine** : les 7 jours avec le sport prévu, un bouton pour lancer la vidéo et un bouton « Fait ».
  Le bouton **✏️ Organiser** permet de choisir le sport de chaque jour.
- **🗓️ Suivi** : le calendrier du mois avec les séances faites, et quelques statistiques.
- **🎬 Mes sports** : la liste de mes vidéos (ajouter, modifier, supprimer) + sauvegarde.

## Les fichiers
| Fichier | À quoi il sert |
|---|---|
| `index.html` | La structure des pages (les textes, les boutons) |
| `style.css` | Le style (couleurs, formes). Les couleurs sont en haut du fichier |
| `app.js` | Le fonctionnement (ce qui se passe quand on clique) |
| `manifest.json` | Le nom et l'icône de l'appli quand on l'installe sur le téléphone |
| `sw.js` | Permet à l'appli de s'ouvrir sans internet |
| `icons/` | Les icônes de l'appli |

## Mes données
Elles sont enregistrées dans le navigateur du téléphone (rien n'est envoyé sur internet).
Penser à faire **Exporter** de temps en temps dans « Mes sports ».
