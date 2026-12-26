# Quiz des pays du monde

Un jeu pour apprendre les 195 pays du monde : drapeau, capitale, continent et place sur un globe 3D. Il se joue dans le navigateur, sur téléphone ou ordinateur.

## Les modes de jeu

| Mode | Principe |
| --- | --- |
| Apprendre | Fiches à retourner |
| Quiz | Choix multiple, ou réponse écrite en difficile |
| Localiser | Trouver le pays sur le globe |
| Relier | Associer des paires |
| Vrai ou faux | Repérer les pièges |
| Tous les citer | Tout taper de tête |

Niveau, informations, zones, chrono, longueur et erreurs permises se règlent avant chaque partie, selon le mode.

## Lancer le jeu

Il n'y a rien à installer. Télécharge le dépôt et ouvre `index.html` dans un navigateur.

Les progrès restent dans le navigateur utilisé (localStorage). Rien n'est envoyé ailleurs.

## Fichiers

- `moteur.js`, `style.css` : moteur de jeu et styles
- `jeu.js` : données et affichage
- `globe.js` : globe 3D
- `traces.js`, `drapeaux.js` : frontières et drapeaux

## Crédits

- Drapeaux : [flag-icons](https://github.com/lipis/flag-icons), licence MIT. Fichiers compressés.
- Frontières : [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas).
- Coordonnées et superficies : [world-countries](https://github.com/mledoze/countries), licence ODbL.
- Projection : [d3-geo](https://github.com/d3/d3-geo), [d3-array](https://github.com/d3/d3-array) et [topojson-client](https://github.com/topojson/topojson-client), licence ISC.

Les textes de licence sont dans `LICENCES-TIERCES.txt`.
