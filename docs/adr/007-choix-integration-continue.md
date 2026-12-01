# ADR 007 - Intégration continue

Date : 2026-11-30  
Statut : Proposé

## Contexte
L'[ADR 002](./002-choix-conventions-equipe.md) fixe une configuration commune ESLint et Prettier, ainsi qu'une définition du « terminé » : le lint ne remonte aucune erreur et les tests passent. Jusqu'ici, rien ne vérifie ces règles automatiquement : elles reposent sur chacun, qui doit penser à lancer les commandes avant d'ouvrir une pull request.

La branche `dev` n'est pas protégée. Une pull request dont le lint échoue, ou dont le front ne compile plus, peut donc être mergée sans que personne ne s'en aperçoive.

Le dépôt n'a pas de `package.json` à la racine : `back/` et `front/` ont chacun leurs dépendances, leur `package-lock.json` et leurs propres outils (ESLint et Prettier pour le back, oxlint et Vite pour le front).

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

## Décision
- Intégration continue avec GitHub Actions, décrite dans le fichier `.github/workflows/ci.yml`
- Le workflow se déclenche à chaque pull request
- Deux jobs s'exécutent en parallèle :
  - `ci-back-end` : `npm ci`, `npm run lint`, `npm run format:check`
  - `ci-front-end` : `npm ci`, `npm run lint`, `npm run build`
- Node 26, avec un cache npm propre à chaque dossier (option `cache-dependency-path`) pour accélérer l'installation des dépendances
- L'étape de tests du back est prévue mais commentée : elle sera activée quand Vitest sera installé

## Conséquences

### Avantages
- La définition du « terminé » de l'ADR 002 est vérifiée automatiquement, et non plus seulement par la discipline de chacun
- Le relecteur voit d'un coup d'œil si la pull request est propre, et peut se concentrer sur le fond
- Le formatage étant vérifié, les pull requests ne mélangent plus changements de fond et différences de mise en forme
- Un front qui ne compile plus est repéré avant le merge
- Aucun outil supplémentaire : tout est dans le dépôt GitHub

### Inconvénients
- Tant que `dev` n'est pas protégée, une CI rouge n'empêche pas le merge : il faut toujours vérifier le résultat avant d'approuver. Rendre la CI obligatoire passe par une règle de protection de branche dans les paramètres GitHub, à décider en équipe
- oxlint ne signale certaines erreurs que comme des avertissements, qui ne font pas échouer la CI : par exemple un composant utilisé sans être importé. Durcir la configuration d'oxlint est à décider en équipe
- Sans tests automatisés, la CI vérifie la forme du code et sa compilation, mais pas son comportement
- Le workflow est à maintenir : versions des actions GitHub (passées en `@v5`, les versions v4 s'exécutant sur Node 20, déprécié) et version de Node
