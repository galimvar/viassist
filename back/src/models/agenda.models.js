import { db } from '../db.js';

// Sous-requête des événements d'UN bénéficiaire : $2 = beneficiaire_id dans chaque requête
const EVENEMENTS = `(
  SELECT ev.id, ev.intitule, ev.date_debut, ev.date_fin, ev.heure_debut, ev.heure_fin,
         ev.lieu, ev.description,
         CASE WHEN p.id IS NULL THEN NULL
              ELSE json_build_object('id', p.id, 'prenom', p.prenom, 'nom', p.nom) END AS personne,
         CASE WHEN t.id IS NULL THEN NULL
              ELSE json_build_object('id', t.id, 'intitule', t.intitule) END AS type_evenement,
              (SELECT COALESCE(
                        json_agg(
                                json_build_object('id',part.id,'nom',part.nom, 'prenom',part.prenom) ORDER BY part.id),
                                '[]'::json)
                                FROM participer pa
                                JOIN personne part ON part.id = pa.personne_id
                                JOIN beneficiaire b ON b.id = ev.beneficiaire_id
                                WHERE pa.evenement_id = ev.id
                                AND part.id IS DISTINCT FROM b.personne_id) AS participants
  FROM evenement ev
  LEFT JOIN personne p ON p.id = ev.personne_id
  LEFT JOIN type_evenement t ON t.id = ev.type_evenement_id
  WHERE ev.beneficiaire_id = $2
)`;

export const dayQuery = async (decalage, beneficiaireId) => {
	const { rows } = await db.query(
		`
        SELECT json_build_object((CURRENT_DATE + $1::int)::text,
                COALESCE((SELECT json_agg(e ORDER BY e.heure_debut)
        FROM ${EVENEMENTS} e
        WHERE e.date_debut <= CURRENT_DATE + $1::int
          AND COALESCE(e.date_fin, e.date_debut) >= CURRENT_DATE + $1::int),
        '[]'::json)) AS resultat`,
		[decalage, beneficiaireId],
	);
	return rows[0].resultat;
};

export const weekQuery = async (decalage, beneficiaireId) => {
	const { rows } = await db.query(
		`
        SELECT json_object_agg(jour, evenements ORDER BY jour) AS resultat
        FROM (
        SELECT d::date AS jour,
                COALESCE(json_agg(e ORDER BY e.heure_debut) FILTER (WHERE e.id IS NOT NULL), '[]'::json) AS evenements
        FROM generate_series(
                date_trunc('week', CURRENT_DATE) + $1::int * INTERVAL '1 week',
                date_trunc('week', CURRENT_DATE) + $1::int * INTERVAL '1 week' + INTERVAL '6 days',
                INTERVAL '1 day'
            ) AS d
        LEFT JOIN ${EVENEMENTS} e
          ON e.date_debut <= d::date AND COALESCE(e.date_fin, e.date_debut) >= d::date
        GROUP BY d
        ) AS jours`,
		[decalage, beneficiaireId],
	);
	return rows[0].resultat;
};

export const monthQuery = async (decalage, beneficiaireId) => {
	const { rows } = await db.query(
		`
        WITH bornes AS (
        SELECT m::date AS premier_jour,
                date_trunc('week', m) AS debut,
                date_trunc('week', m + INTERVAL '1 month' - INTERVAL '1 day') + INTERVAL '6 days' AS fin
        FROM (SELECT date_trunc('month', CURRENT_DATE) + $1::int * INTERVAL '1 month' AS m) AS x
        ),
        jours AS (
        SELECT d::date AS jour,
                date_trunc('week', d)::date AS lundi,
                COALESCE(json_agg(e ORDER BY e.heure_debut) FILTER (WHERE e.id IS NOT NULL), '[]'::json) AS evenements
        FROM generate_series((SELECT debut FROM bornes), (SELECT fin FROM bornes), INTERVAL '1 day') AS d
        LEFT JOIN ${EVENEMENTS} e
          ON e.date_debut <= d::date AND COALESCE(e.date_fin, e.date_debut) >= d::date
        GROUP BY d
        ),
        semaines AS (
        SELECT lundi, json_object_agg(jour, evenements ORDER BY jour) AS semaine
        FROM jours
        GROUP BY lundi
        )
        SELECT json_build_object(
        'premier_jour', (SELECT premier_jour FROM bornes),
        'mois', json_agg(semaine ORDER BY lundi)
        ) AS resultat
        FROM semaines`,
		[decalage, beneficiaireId],
	);
	return rows[0].resultat;
};

export const typeEventsExist = async (id) => {
	const { rows } = await db.query(
		'SELECT EXISTS (SELECT 1 FROM type_evenement WHERE id = $1) AS exist',
		[id],
	);
	return rows[0].exist;
};

export const createEvents = async (evenement, beneficiaireId, personneId) => {
	const { rows } = await db.query(
		`INSERT INTO evenement (intitule, date_debut, date_fin, heure_debut, heure_fin, lieu,
		                        description, type_evenement_id, beneficiaire_id, personne_id)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		 RETURNING id, intitule,
		           TO_CHAR(date_debut, 'YYYY-MM-DD') AS date_debut,
		           TO_CHAR(date_fin, 'YYYY-MM-DD') AS date_fin,
		           heure_debut, heure_fin, lieu, description, type_evenement_id`,
		[
			evenement.intitule,
			evenement.date_debut,
			evenement.date_fin,
			evenement.heure_debut,
			evenement.heure_fin,
			evenement.lieu,
			evenement.description,
			evenement.type_evenement_id,
			beneficiaireId,
			personneId,
		],
	);
	return rows[0];
};

export const checkEvent = async (eventId, beneficiaireId) => {
	const { rows } = await db.query(
		`SELECT evenement.id, personne_id FROM evenement WHERE evenement.id = $1 AND evenement.beneficiaire_id = $2`,
		[eventId, beneficiaireId],
	);
	return rows[0] ?? null;
};

export const deleteEvent = async (eventId, beneficiaireId) => {
	await db.query('DELETE FROM evenement WHERE id = $1 AND beneficiaire_id = $2', [
		eventId,
		beneficiaireId,
	]);
};
