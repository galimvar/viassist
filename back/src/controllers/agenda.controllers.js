import * as AgendaService from '../services/agenda.services.js';
import { ErreurHttp } from '../erreurs.js';

const FORMAT_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FORMAT_HEURE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const LIEUX = ['à domicile', "à l'extérieur"];

function validateDate(date) {
	if (typeof date !== 'string' || !FORMAT_DATE.test(date)) return false;
	const newDate = new Date(date);
	return !Number.isNaN(newDate.getTime()) && newDate.toISOString().slice(0, 10) === date;
}

function validateEvent(body) {
	const erreurs = {};
	const {
		intitule,
		date_debut,
		date_fin,
		heure_debut,
		heure_fin,
		lieu,
		description,
		type_evenement_id,
	} = body;

	if (typeof intitule !== 'string' || intitule.trim() === '') {
		erreurs.intitule = "L'intitulé est obligatoire";
	} else if (intitule.trim().length > 50) {
		erreurs.intitule = "L'intitulé fait au maximum 50 caractères";
	}

	if (!validateDate(date_debut)) {
		erreurs.date_debut = 'Date de début invalide (format AAAA-MM-JJ)';
	}

	// Facultative : si absente, l'événement dure une journée
	if (date_fin !== undefined && date_fin !== null && date_fin !== '' && !validateDate(date_fin)) {
		erreurs.date_fin = 'Date de fin invalide (format AAAA-MM-JJ)';
	}

	if (typeof heure_debut !== 'string' || !FORMAT_HEURE.test(heure_debut)) {
		erreurs.heure_debut = 'Heure de début invalide (format HH:MM)';
	}

	if (typeof heure_fin !== 'string' || !FORMAT_HEURE.test(heure_fin)) {
		erreurs.heure_fin = 'Heure de fin invalide (format HH:MM)';
	}

	if (!LIEUX.includes(lieu)) {
		erreurs.lieu = `Le lieu doit être ${LIEUX.join(' ou ')}`;
	}

	if (description !== undefined && description !== null && description !== '') {
		if (typeof description !== 'string' || description.trim().length > 255) {
			erreurs.description = 'La description fait au maximum 255 caractères';
		}
	}

	if (!Number.isInteger(type_evenement_id)) {
		erreurs.type_evenement_id = 'Le type est obligatoire (identifiant entier)';
	}

	return erreurs;
}

// req.acces.beneficiaireId est rempli par le middleware exigerRoleSur

export const getDay = async (req, res) => {
	const decalage = Number(req.query.decalage ?? 0);
	if (!Number.isInteger(decalage)) {
		return res.status(400).json({ error: 'decalage doit être un entier' });
	}
	const day = await AgendaService.dayRequest(decalage, req.acces.beneficiaireId);
	res.json(day);
};

export const getWeek = async (req, res) => {
	const decalage = Number(req.query.decalage ?? 0);
	if (!Number.isInteger(decalage)) {
		return res.status(400).json({ error: 'decalage doit être un entier' });
	}
	const week = await AgendaService.weekRequest(decalage, req.acces.beneficiaireId);
	res.json(week);
};

export const getMonth = async (req, res) => {
	const decalage = Number(req.query.decalage ?? 0);
	if (!Number.isInteger(decalage)) {
		return res.status(400).json({ error: 'decalage doit être un entier' });
	}
	const month = await AgendaService.monthRequest(decalage, req.acces.beneficiaireId);
	res.json(month);
};

export const createEvent = async (req, res) => {
	const body = req.body ?? {};
	const erreurs = validateEvent(body);
	if (Object.keys(erreurs).length > 0) {
		throw new ErreurHttp(422, 'Données invalides', erreurs);
	}

	const evenement = await AgendaService.createEvent(
		{
			intitule: body.intitule.trim(),
			date_debut: body.date_debut,
			date_fin: body.date_fin || body.date_debut,

			// "10:00:00" → "10:00"
			heure_debut: body.heure_debut.slice(0, 5),
			heure_fin: body.heure_fin.slice(0, 5),
			lieu: body.lieu,
			description: body.description?.trim() || null,
			type_evenement_id: body.type_evenement_id,
		},
		req.acces.beneficiaireId,
		req.personne.id,
	);
	res.status(201).json({ evenement });
};

export const deleteEvent = async (req, res) => {
	const eventId = Number(req.params.eventId);
	if (!Number.isInteger(eventId) || eventId <= 0) {
		throw new ErreurHttp(404, 'Événement introuvable');
	}

	const { beneficiaireId, role } = req.acces;
	const personneId = req.personne.id;

	await AgendaService.deleteEvent(eventId, beneficiaireId, role, personneId);

	res.status(204).end();
};
