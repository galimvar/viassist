# ADR 007 - Intégration continue

Date : 2026-11-30  
Mise à jour : 2026-12-01 (base de test, secret JWT et smoke test)  
Statut : Proposé

## Contexte
L'[ADR 002](./002-choix-conventions-equipe.md) fixe une configuration commune ESLint et Prettier, ainsi qu'une définition du « terminé » : le lint ne remonte aucune erreur et les tests passent. Jusqu'ici, rien ne vérifie ces règles automatiquement : elles reposent sur chacun, qui doit penser à lancer les commandes avant d'ouvrir une pull request.

La branche `dev` n'est pas protégée. Une pull request dont le lint échoue, ou dont le front ne compile plus, peut donc être mergée sans que personne ne s'en aperçoive.

Le dépôt n'a pas de `package.json` à la racine : `back/` et `front/` ont chacun leurs dépendances, leur `package-lock.json` et leurs propres outils (ESLint et Prettier pour le back, oxlint et Vite pour le front).

Pour démarrer, le back a besoin d'une base PostgreSQL (variables `DB_*`) et d'une clé `JWT_SECRET` qui signe les jetons de connexion. En local, ces valeurs sont dans `back/.env`, gitignoré, qui n'existe donc pas sur GitHub. La clé JWT ne doit jamais être écrite dans le dépôt.

## Options considérées

### Outil
1. GitHub Actions : intégré au dépôt, configuré par un fichier versionné, sans compte supplémentaire. Les résultats s'affichent directement dans la pull request.
2. Service externe (CircleCI…) : fonctionnalités équivalentes, mais un compte et un outil de plus, séparés du dépôt.
3. Hooks Git locaux (Husky) : vérification avant chaque commit ou push, mais à installer sur chaque poste et contournable avec `--no-verify`.

### Vérifications du back
1. Lint et vérification du formatage (`npm run lint`, `npm run format:check`).
2. Option 1, et tests automatisés (`npm test`).

### Vérifications du front
1. Lint seul (`npm run lint`).
2. Lint et build de production (`npm run build`) : le build détecte en plus les imports de fichiers manquants et les erreurs de compilation.

### Base de données en CI
1. Service PostgreSQL dans le job (`services:`) : un conteneur créé au début du job et détruit à la fin, vide, injoignable depuis l'extérieur.
2. Base hébergée en ligne : toujours disponible, mais joignable depuis Internet, partagée entre les exécutions, et ses identifiants deviennent de vrais secrets.

### Clé JWT en CI
1. Secret GitHub (`JWT_SECRET_TEST`) : valeur chiffrée dans les paramètres du dépôt, injectée à l'exécution et masquée dans les logs.
2. Clé générée au hasard à chaque exécution : rien à configurer, mais ne montre pas comment gérer un vrai secret.
3. Clé écrite en clair dans le YAML : rejetée, car tout secret écrit dans le dépôt reste dans l'historique Git.

## Décision
- Intégration continue avec GitHub Actions, décrite dans le fichier `.github/workflows/ci.yml`
- Le workflow se déclenche à chaque pull request
- Deux jobs s'exécutent en parallèle :
  - `ci-back-end` : `npm ci`, `npm run lint`, `npm run format:check`
  - `ci-front-end` : `npm ci`, `npm run lint`, `npm run build`
- Node 26, avec un cache npm propre à chaque dossier (option `cache-dependency-path`) pour accélérer l'installation des dépendances
- L'étape de tests du back est prévue mais commentée : elle sera activée quand Vitest sera installé
- Le job back dispose d'une base PostgreSQL 16 de test (service du job, mêmes locale `fr-FR` et fuseau que `bdd/docker-compose.exemple.yml`). Son mot de passe est en clair dans le YAML : la base est jetable et injoignable, ce n'est pas un secret
- Les variables `DB_*` et `PORT` sont définies au niveau du job et remplacent `back/.env`
- Les migrations (`bdd/migrations/*.sql`, par ordre alphabétique) puis `bdd/seed.sql` sont rejouées avec `psql -v ON_ERROR_STOP=1` : une erreur SQL fait échouer la CI
- Un smoke test démarre l'API (`npm start`) et appelle `GET /` (base joignable), `POST /api/auth/connexion` avec un compte du seed, puis `GET /api/auth/moi` (le jeton est relu)
- La clé JWT vient du secret de dépôt `JWT_SECRET_TEST`, transmis sous le nom `JWT_SECRET` à l'étape du smoke test seulement (moindre privilège : `npm ci` et les autres étapes n'y ont pas accès). L'étape échoue avec un message clair si le secret est vide

## Conséquences

### Avantages
- La définition du « terminé » de l'ADR 002 est vérifiée automatiquement, et non plus seulement par la discipline de chacun
- Le relecteur voit d'un coup d'œil si la pull request est propre, et peut se concentrer sur le fond
- Le formatage étant vérifié, les pull requests ne mélangent plus changements de fond et différences de mise en forme
- Un front qui ne compile plus est repéré avant le merge
- Aucun outil supplémentaire : tout est dans le dépôt GitHub
- Une migration ou un seed cassé est repéré avant le merge, avec le nom du fichier fautif dans les logs
- Le démarrage réel de l'API est vérifié : variables d'environnement, connexion à la base, signature et vérification du JWT
- Une nouvelle migration est prise automatiquement par la CI, sans liste à maintenir
- La clé JWT de la CI n'apparaît ni dans le dépôt ni dans les logs

### Inconvénients
- Tant que `dev` n'est pas protégée, une CI rouge n'empêche pas le merge : il faut toujours vérifier le résultat avant d'approuver. Rendre la CI obligatoire passe par une règle de protection de branche dans les paramètres GitHub, à décider en équipe
- oxlint ne signale certaines erreurs que comme des avertissements, qui ne font pas échouer la CI : par exemple un composant utilisé sans être importé. Durcir la configuration d'oxlint est à décider en équipe
- Sans tests automatisés, la CI vérifie la forme du code, sa compilation et le démarrage de l'API (smoke test), mais pas le comportement des fonctionnalités
- Les secrets ne sont pas transmis aux pull requests venant d'un fork ni à Dependabot : le smoke test y échoue. Les branches doivent être poussées sur le dépôt lui-même
- Seul le propriétaire du dépôt peut créer ou remplacer le secret `JWT_SECRET_TEST`. Sa valeur ne peut pas être relue : si elle est perdue, on en génère une nouvelle
- Le workflow est à maintenir : versions des actions GitHub (passées en `@v5`, les versions v4 s'exécutant sur Node 20, déprécié) et version de Node
