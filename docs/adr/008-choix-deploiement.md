# ADR 008 - Déploiement

Date : 2026-12-14  
Statut : Proposé

## Contexte
Vi'Assist ne tournait qu'en local. En développement, le proxy de Vite donne la même origine au front et à l'API : le cookie de session suit sans configuration. En production, rien n'était prévu (constat 3.3 de l'audit de sécurité).

## Options considérées

### Communication entre le front et l'API
1. Deux domaines : le front appelle directement l'API. Il faut du CORS et un cookie `SameSite=None`, que certains navigateurs bloquent comme cookie tiers.
2. Une seule origine : le site statique Render réécrit `/api/*` vers l'API. Ni CORS ni cookie tiers, mais chaque appel passe par un intermédiaire.

### Requêtes sans en-tête `Origin`
1. Les refuser : plus strict, mais bloque `curl` (CI) et REST Client.
2. Les accepter : ces outils n'ont pas le cookie d'une victime, et les navigateurs envoient `Origin` sur les requêtes qui modifient des données.

## Décision
- Base PostgreSQL 16 sur Neon, API (Web Service) et front (Static Site) sur Render, région Frankfurt pour la base et l'API
- Deux domaines (option 1), avec :
  - CORS limité à l'origine exacte du front (`CORS_ORIGIN`)
  - cookie `SameSite=None; Secure` en production, `SameSite=Lax` en local
  - `middlewares/origine.js` : une requête qui modifie des données et vient d'une autre origine est refusée (403). Sans en-tête `Origin`, elle est acceptée (option 2)
- Les migrations s'appliquent avec `npm run db:migrate:prod`, avant de déployer le code qui en dépend
- L'API se connecte avec `viassist_app` (droits CRUD), les migrations avec le propriétaire de la base
- Données fictives uniquement

## Conséquences

### Avantages
- Offres gratuites, sans serveur à administrer
- Les migrations de production utilisent le même script que la CI

### Inconvénients
- La connexion peut échouer sur les navigateurs qui bloquent les cookies tiers, dont Safari et donc l'iPhone. Solution de repli sans changer le code : laisser `VITE_API_URL` vide et ajouter sur Render une réécriture `/api/*` vers l'API (option 2)
- `SameSite=None` retire une protection du navigateur contre le CSRF : elle repose maintenant sur `middlewares/origine.js`. Aucune route `GET` ne doit modifier de données
- Sur l'offre gratuite, l'API s'endort après 15 minutes sans trafic : le premier appel peut prendre environ une minute
- De vraies données de santé demandent en principe un hébergeur certifié HDS : l'hébergement serait à revoir avant tout usage réel
