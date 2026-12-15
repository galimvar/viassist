-- 008-fuseau-horaire.sql : l'API travaille à l'heure de Paris, quel que soit le réglage du serveur
-- L'agenda utilise CURRENT_DATE, qui dépend du fuseau de la session. Sur un serveur en UTC,
-- « aujourd'hui » serait encore la veille entre minuit et 1 h (2 h en été).
--
-- Réglé sur le rôle de l'API : s'applique à chacune de ses nouvelles connexions.

BEGIN;

ALTER ROLE viassist_app SET timezone TO 'Europe/Paris';

COMMIT;
