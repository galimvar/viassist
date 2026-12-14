# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

Vi'Assist : application web pour les aidants familiaux (agenda partagé, journal de bord, fiche personne, accès selon le rôle). Les données manipulées sont sensibles (santé). Le besoin et le périmètre MoSCoW sont décrits dans `README.md` et `conception/` (user stories, backlog, MCD/MLD, dictionnaire de données).

## Commandes

Monorepo sans package.json racine : lancer chaque commande dans `back/` ou `front/`.

| Dossier | Commande                                  | Effet                                            |
| ------- | ----------------------------------------- | ------------------------------------------------ |
| back    | `npm run dev`                             | API Express sur le port `PORT` (3000, nodemon)   |
| back    | `npm run lint`                            | ESLint                                           |
| back    | `npm run format` / `npm run format:check` | Prettier (écrit / vérifie)                       |
| back    | `npm test` / `npm run test:watch`         | Vitest (une fois / à chaque modification)        |
| front   | `npm run dev`                             | Vite ; `/api` est proxifié vers `localhost:3000` |
| front   | `npm run build`                           | Build de production                              |
| front   | `npm run lint`                            | ESLint                                           |
| front   | `npm run format` / `npm run format:check` | Prettier (écrit / vérifie)                       |

- **Tests automatisés** (ADR 002 : services du back uniquement) : Vitest, fichiers `back/test/services/*.test.js`. Les modèles sont mockés (`vi.mock`), donc ni base ni `.env` ; `vitest.config.js` fournit un faux `JWT_SECRET` et remet les mocks à zéro avant chaque test ; helpers partagés dans `back/test/services/outils.js`. Une faille connue s'écrit en `it.fails` (le comportement attendu), à passer en `it` une fois corrigée.
- **Tests d'API** (routes, middlewares, contrôleurs et SQL, que Vitest ne couvre pas) : fichiers `back/test/requetes/*.http` (extension REST Client), une requête par cas avec le code attendu en commentaire. Il faut se connecter d'abord (`auth.http`) : le cookie `token` est réutilisé par les autres requêtes.
- **CI** (`.github/workflows/ci.yml`, ADR 007) : à chaque PR, le job back lance lint + format:check, applique les migrations (`npm run db:migrate`) puis le seed (`psql`) dans une base PostgreSQL jetable (service du job), lance `npm test`, puis fait un smoke test (`npm start`, `GET /health`, connexion d'un compte du seed, `GET /api/auth/moi`). La clé JWT vient du secret de dépôt `JWT_SECRET_TEST`, donné au seul smoke test. Le job front lance lint + format:check + build.
- **Base PostgreSQL** : schéma dans `bdd/migrations/NNN-*.sql`, données de test dans `bdd/seed.sql`, remise à zéro avec `bdd/migration_down.sql`. La base tourne via Docker : `bdd/docker-compose.yml` (gitignoré, il contient les identifiants) est copié depuis `bdd/docker-compose.exemple.yml` et rejoue migrations + seed au premier `docker compose up -d` seulement (`down -v` pour repartir de zéro). Une nouvelle migration prend le numéro suivant, s'écrit dans `BEGIN; … COMMIT;` et doit être ajoutée aux `volumes` de `docker-compose.exemple.yml`. En production (Neon), `npm run db:migrate:prod` (`back/scripts/migrate.js`) applique les nouvelles migrations avec le propriétaire de la base (`back/.env.production`, gitignoré) ; le seed n'en fait jamais partie (il commence par un `TRUNCATE`).
- **Environnement** : `back/.env` (gitignoré) d'après `back/.env.exemple` (valeurs bidon volontaires) : `DATABASE_URL` (utilisateur `viassist_app`, rôle limité au CRUD créé par la migration 007 et activé à la main : voir `docker-compose.exemple.yml`), `PORT` (facultatif, 3000 par défaut, cible du proxy Vite), `CORS_ORIGIN` (adresse exacte du front, sans `/` final) et `JWT_SECRET` (requis, voir le commentaire dans l'exemple pour le générer). Au démarrage, `src/env.js` (dotenv-safe) refuse de lancer le serveur si une variable de `.env.exemple` manque ou est vide : toute nouvelle variable doit y être ajoutée. Ne jamais lire ni afficher `back/.env`, `back/.env.production` ni `bdd/docker-compose.yml`.

## Architecture back (`back/src`, Express 5, ES modules)

Couches strictes, une ressource = un fichier par couche :
`routes/` → `controllers/` → `services/` → `models/` → `db.js` (Pool `pg`).

- **routes** : chemin + middlewares `auth` puis `exigerRoleSur(ROLES.X, …)` (`middlewares/auth.js`). `auth` lit le JWT (`{ sub }`) dans le cookie httpOnly `token` et remplit `req.personne = { id }`. `exigerRoleSur` lit `:beneficiaireId` dans l'URL, cherche le rôle de la personne chez ce bénéficiaire (table `accompagner`) et remplit `req.acces = { beneficiaireId, role }` ; 404 si elle ne l'accompagne pas, 403 si le rôle n'est pas autorisé. Montées sous `/api/<ressource>` dans `app.js`.
- **Multi-bénéficiaires (ADR 006)** : le rôle n'est pas global, il est porté par le lien personne ↔ bénéficiaire (`accompagner`). Les ressources d'un bénéficiaire sont imbriquées : `/api/beneficiaires/:beneficiaireId/agenda/…`, `/messages`, `/membres` (sous-routeurs en `Router({ mergeParams: true })`). Toute requête sur `evenement` ou `message` filtre par `beneficiaire_id`.
- **Invitations** : un admin n'ajoute pas un membre, il l'**invite** (`accompagner.statut = 'en_attente'`). Une invitation ne donne aucun accès et n'apparaît pas dans la liste des membres tant que la personne ne l'a pas acceptée (`/api/invitations`, sans `exigerRoleSur` : tout est filtré sur `req.personne.id`). L'invitation répond toujours 202 avec le même message, que le mail existe ou non (pas d'énumération des comptes). Toute requête qui donne un accès filtre donc sur `statut = 'accepte'`, `beneficiaire.est_archive` et `personne.est_archive` (voir `trouverRoleDe`).
- **Deux domaines en production (ADR 008)** : CORS limité à `CORS_ORIGIN`, cookie `SameSite=None` en production (`Lax` en local), et `middlewares/origine.js` refuse (403) toute requête modifiante dont l'en-tête `Origin` n'est pas `CORS_ORIGIN` (protection CSRF). Aucune route `GET` ne doit donc modifier de données.
- **controllers** : validation de la _forme_ des entrées (types, formats, longueurs), normalisation, puis appel du service et réponse HTTP.
- **services** : règles métier (unicité, hash bcrypt, signature JWT).
- **models** : seul endroit où il y a du SQL. Toujours en requêtes paramétrées (`$1`, …). Le JSON est souvent construit directement en SQL (`json_build_object`, `json_agg`) : voir `models/AgendaModels.js`.
- **Erreurs** : lancer `new ErreurHttp(status, message, details)` (`erreurs.js`). Express 5 transmet seul les rejets des handlers `async` au middleware `middlewares/erreurs.js`, qui renvoie `{ message, erreurs }` : pas de try/catch dans les contrôleurs.
- **Rôles** : `constantes/roles.js` (ADMIN 1, INVITE 2, PROCHE 3, INTERVENANT 4, BENEFICIAIRE 5). Ce sont les id de la table `role`, dupliqués dans `front/src/constantes/roles.js` : modifier les trois ensemble. Le rôle BENEFICIAIRE est réservé au compte lié au bénéficiaire (`beneficiaire.personne_id`), et un bénéficiaire garde toujours au moins un admin.
- La suppression d'une personne est un archivage logique (`personne.est_archive`), pas un `DELETE`.

## Architecture front (`front/src`, React 19, react-router 8, Tailwind 4 + DaisyUI 5)

- `api/auth.js` : **tous** les appels réseau passent par `appeler()` (fetch sur `/api…`, préfixé par `VITE_API_URL` en production, lève une erreur portant `status` et `erreurs` par champ). Aucun `fetch` dans les composants d'affichage.
- `context/AuthContext.jsx` : `useAuth()` → `{ utilisatrice, chargement, connexion, deconnexion }`. La session est restaurée via `GET /api/auth/moi`, puisque le token n'est jamais accessible au JS.
- `App.jsx` : routes imbriquées sous `<RouteProtegee><Layout/></RouteProtegee>`. Le filtrage par rôle (`roles={[...]}`) n'est que de l'ergonomie : chaque route API doit aussi avoir son `exigerRoleSur`.
- `pages/` = écrans, `components/` = éléments réutilisables. Mobile-first, HTML sémantique, contraste WCAG AA (CONTRIBUTING §7).

## Conventions (CONTRIBUTING.md)

- Gitflow : branches `feature/…`, `fix/…`, etc. créées depuis `dev`, PR vers `dev` (jamais de push sur `dev` ni `main`).
- Conventional Commits en anglais, à l'impératif, en minuscules, 72 caractères max : `feat(back): add …`.
- Avant une PR : `npm run lint` et `npm run format`. Ne pas modifier la config ESLint/Prettier sans en parler à l'équipe.
- Écart connu : CONTRIBUTING demande du code en anglais et des fichiers `name.layer.js`, mais le code existant utilise des noms français et `agendaControllers.js`. Suivre le style des fichiers voisins.
