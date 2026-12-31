--009-participer-cascade.sql : Cette migration est pour reparer un bug de suppression d'evenements
--Avant la migration, la suppression d'événements comprenant des participants n'était pas possible.
--On permet donc la suppression de la ligne dans participer qui correspond à l'événement supprimé.

BEGIN;

ALTER TABLE "participer"
DROP CONSTRAINT "participer_evenement_id_fkey";

ALTER TABLE "participer"
ADD CONSTRAINT "participer_evenement_id_fkey"
FOREIGN KEY ("evenement_id") REFERENCES "evenement"("id")
ON DELETE CASCADE;

COMMIT;