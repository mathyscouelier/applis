# Quiz France

Un jeu pour apprendre les 101 départements français : numéro, préfecture, région et place sur la carte. Il se joue dans le navigateur, sur téléphone ou ordinateur.

Quatre onglets : Jouer, Carte (progrès), Amis, Moi (rang, flamme, réglages, compte).

## Les modes de jeu

| Mode | Principe |
| --- | --- |
| Apprendre | Fiches à retourner |
| Quiz | Choix multiple, ou réponse écrite en difficile |
| Localiser | Trouver le département sur la carte |
| Relier | Associer des paires |
| Vrai ou faux | Repérer les pièges |
| Tous les citer | Tout taper de tête |

Deux parties se lancent sans réglages depuis l'accueil :

- **Mort subite** : une erreur et c'est fini, de plus en plus dur (3 puis 6 réponses, 15 s puis 6 s par question). Le record est gardé.
- **Défi du jour** : 10 questions tirées de la date, identiques pour tout le monde, un seul essai, score à partager.

Chaque bonne réponse donne de l'XP (rangs, de Hameau à Élysée). 10 bonnes réponses dans la journée entretiennent la flamme ; un joker gagné tous les 7 jours couvre un jour manqué.

Niveau, informations, zones, chrono, longueur et erreurs permises se règlent avant chaque partie, selon le mode.

## Barème

Chaque info d'un département (numéro, préfecture, région, localisation) est acquise à 3 points. Un département est acquis quand toutes ses infos le sont, une région quand tous ses départements le sont.

| Mode | Facile | Moyen | Difficile |
| --- | --- | --- | --- |
| Vrai ou faux, Relier (non cumulables) | 0,5 | 1 | 1,5 |
| Quiz, Localiser | 0,5 | 1 | 1,5 |
| Tous les citer | 2 | 2,5 | 3 |

Vrai ou faux et Relier partagent une même part : pour chaque info, seul le meilleur niveau réussi compte, une seule fois.

Une erreur enlève 1 point. Le dernier demi-point se gagne seulement en Difficile (Quiz ou Localiser) ou dans Tous les citer. Citer un département compte pour sa région (outre-mer : pour son numéro).

## Lancer le jeu

Il n'y a rien à installer. Télécharge le dépôt et ouvre `index.html` dans un navigateur.

Les progrès restent dans le navigateur utilisé (localStorage). Rien n'est envoyé ailleurs.

## Jeu en ligne

`en-ligne.js` ajoute comptes (pseudo et mot de passe), amis, duels, classements et progrès gardés dans le compte. Il s'active si la page définit `window.EN_LIGNE={url,cle}`. Le serveur est une base Supabase décrite dans `serveur/schema.sql` : les tables sont fermées, le site ne peut appeler que les fonctions `ef_*`. Les scores sont calculés par le navigateur, donc un joueur doué en informatique pourrait tricher.

## Fichiers

- `moteur.js`, `style.css` : moteur de jeu et styles
- `sons.js` : tous les sons, fabriqués dans le navigateur
- `jeu.js` : données et affichage
- `carte.js` : tracés des départements

## Crédits

- Carte de France : [MapSVG](https://mapsvg.com/maps/france-departments) via [@svg-maps](https://www.npmjs.com/package/@svg-maps/france.departments), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordonnées arrondies.
