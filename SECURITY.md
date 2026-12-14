# Sécurité des dépendances

Ce document suit l'état des dépendances npm de `back/` et `front/` : les vulnérabilités connues, les risques acceptés et la routine de maintenance. L'audit de sécurité du code lui-même est dans `docs/audit-securite.md`.

## Dernier audit : 2026-12-08

Commandes : `npm audit`, `npm outdated` et `npx depcheck`, lancées dans `back/` et `front/`.

### Vulnérabilités corrigées

| Dossier | Paquet         | Gravité  | Dépendance    | Correction                 |
| ------- | -------------- | -------- | ------------- | -------------------------- |
| back    | `cross-spawn`  | Critique | indirecte     | `npm audit fix` (lockfile) |
| back    | `eslint`       | Modérée  | directe (dev) | `npm audit fix` (lockfile) |
| front   | `react-router` | Haute    | directe       | `npm audit fix` (lockfile) |
| front   | `vite`         | Haute    | directe (dev) | `npm audit fix` (lockfile) |

Sur certains postes, les `node_modules` contenaient déjà des versions corrigées, installées par un `npm install` dont le `package-lock.json` n'avait pas été committé. Mais `npm audit` lit le `package-lock.json`, et `npm ci` (CI, déploiement, nouveau poste) installe exactement ce qu'il contient : tant que le lockfile du dépôt listait des versions vulnérables, toute l'équipe et la CI les installaient. La correction a donc consisté à mettre à jour et committer les lockfiles. Les `package.json` n'ont pas changé, car les versions corrigées restaient dans leurs plages `^`.

### Risques acceptés

| Dossier | Paquet                    | Gravité | Avis                                                                                                                                                 | Statut                                   |
| ------- | ------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| back    | `minimatch` via `nodemon` | Modérée | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Accepté, en attente d'un nodemon corrigé |

Pourquoi ce risque est acceptable :

- **`nodemon` ne tourne qu'en développement.** C'est une `devDependency`, lancée seulement par `npm run dev`. La production démarre avec `npm start` (`node`), et une installation de production (`npm ci --omit=dev`) ne l'installe même pas.
- **Les motifs de fichiers viennent de notre code.** La faille de `minimatch` demande un motif de fichiers (glob) malveillant. Ceux que surveille `nodemon` viennent de sa configuration par défaut et du script `npm run dev`, jamais d'une donnée envoyée par un utilisateur.
- **La correction proposée est pire que le mal.** `npm audit fix --force` reviendrait à `nodemon` 3.1.11, une version plus ancienne qui n'a pas les correctifs des versions suivantes : on échangerait une faille connue et sans impact contre un retour en arrière.

Condition de sortie : dès qu'une version de `nodemon` dépend d'un `minimatch` corrigé, on l'installe (Dependabot ouvrira la PR) et on fait passer cette ligne dans « Vulnérabilités corrigées ». Ce risque doit être réexaminé si `nodemon` sert un jour hors du développement.

### Dépendances supprimées

- `cors` (back) : installée mais montée nulle part. La garder invitait à la brancher au déploiement avec `cors({ origin: true, credentials: true })`, configuration courante des tutoriels qui laisserait n'importe quel site lire les réponses de l'API avec le cookie de la personne connectée (constat 3.3 de `docs/audit-securite.md`). **Réinstallée le 2026-12-14** pour le déploiement sur Render, où le front et l'API sont sur deux domaines. Elle n'autorise que l'origine exacte du front, lue dans `CORS_ORIGIN` : ne jamais la remplacer par `origin: true` ni `*`.
- `morgan` (back) : installée mais montée nulle part. Un logger de requêtes écrit les URL complètes, et dans Vi'Assist elles contiennent des identifiants de bénéficiaires et des paramètres liés à leur santé (`/api/beneficiaires/1/messages?date=…`). Le brancher sans réfléchir à ce qu'il écrit et à qui lit les logs créerait une copie de données de santé hors de la base. Chaque dépendance inutile est aussi du code tiers à surveiller pour rien.

### Faux positifs de `depcheck`

- `tailwindcss` et `daisyui` (front) : chargés depuis `front/src/index.css` (`@import`, `@plugin`), que `depcheck` n'analyse pas. À garder.

## Routine de maintenance

- **Dependabot** (`.github/dependabot.yml`) ouvre chaque semaine des PR de mise à jour pour `back/`, `front/` et les actions GitHub. Elles suivent le circuit habituel : CI verte et relecture par une autre personne de l'équipe avant le merge vers `dev`.
- **Délais de traitement** selon la gravité annoncée :
    - critique ou haute sur une dépendance déployée : dans la journée ;
    - haute sur un outil de développement, ou modérée : dans la semaine ;
    - faible ou simple mise à jour : à la prochaine session de maintenance.
- **La CI lance `npm audit --omit=dev --audit-level=moderate`** sur chaque PR, dans `back/` et `front/` (voir `.github/workflows/ci.yml`). Elle ne vérifie que les dépendances déployées, à partir de la gravité modérée : les risques acceptés sur les outils de développement, comme `nodemon` ci-dessus, ne bloquent donc pas les PR, mais doivent rester listés ici. Si elle échoue sur une PR qui n'a pas touché aux dépendances, c'est qu'une faille vient d'être publiée : on ne contourne pas l'étape, on ouvre une branche `fix/deps-…` depuis `dev` pour corriger, puis on rebase la PR bloquée dessus.
- **Une fois par mois**, ou avant une démonstration ou une mise en production : relancer `npm outdated` et `npx depcheck` dans `back/` et `front/`, puis mettre à jour ce document (date du dernier audit, tableaux).
- **Accepter un risque** se fait uniquement dans ce document, avec sa justification et sa condition de sortie, jamais en désactivant silencieusement l'audit.
