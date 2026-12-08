-- 007-role-applicatif.sql : utilisateur PostgreSQL dédié à l'API (principe du moindre privilège)
-- L'API ne se connecte plus avec le propriétaire de la base : elle peut lire et écrire des
-- lignes, mais ni créer, ni modifier, ni supprimer de table.
--
-- Pas de mot de passe ici (le fichier est dans le dépôt) : le rôle est créé sans connexion,
-- puis activé à la main une fois la base lancée (voir bdd/docker-compose.exemple.yml).

BEGIN;

CREATE ROLE viassist_app NOLOGIN;

-- Le CRUD sur les tables existantes, rien d'autre (pas de DROP, ALTER, TRUNCATE…)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO viassist_app;

-- Mêmes droits, automatiquement, sur les tables créées par les prochaines migrations :
-- sans cette ligne, l'API recevrait « permission denied » sur toute nouvelle table.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
	GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO viassist_app;

COMMIT;
