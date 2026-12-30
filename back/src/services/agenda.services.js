import * as AgendaModels from '../models/agenda.models.js';
import { ErreurHttp } from '../erreurs.js';
import { ROLES } from '../constantes/roles.js';

export const dayRequest = async (decalage, beneficiaireId) => {
	const day = await AgendaModels.dayQuery(decalage, beneficiaireId);

	return day;
};

export const weekRequest = async (decalage, beneficiaireId) => {
	const week = AgendaModels.weekQuery(decalage, beneficiaireId);

	return week;
};

export const monthRequest = async (decalage, beneficiaireId) => {
	const month = AgendaModels.monthQuery(decalage, beneficiaireId);

	return month;
};

export const createEvent = async (evenement, beneficiaireId, personneId) => {
	const { date_debut, date_fin, heure_debut, heure_fin, type_evenement_id } = evenement;

	if (date_fin < date_debut) {
		throw new ErreurHttp(422, 'Données invalides', {
			date_fin: 'La date de fin ne peut pas être avant la date de début',
		});
	}
	if (date_fin === date_debut && heure_fin <= heure_debut) {
		throw new ErreurHttp(422, 'Données invalides', {
			heure_fin: "L'heure de fin doit être après l'heure de début",
		});
	}
	if (!(await AgendaModels.typeEventsExist(type_evenement_id))) {
		throw new ErreurHttp(422, 'Données invalides', {
			type_evenement_id: "Ce type d'événement n'existe pas",
		});
	}

	return AgendaModels.createEvents(evenement, beneficiaireId, personneId);
};

export const deleteEvent = async (eventId, beneficiaireId, role, personneId) => {
	const evenement = await AgendaModels.checkEvent(eventId, beneficiaireId);

	if (!evenement) {
		throw new ErreurHttp(404, 'Événement introuvable');
	}

	const estAdmin = role === ROLES.ADMIN;
	const estCreateur = Number(evenement.personne_id) === Number(personneId);

	if (!(estAdmin || estCreateur)) {
		throw new ErreurHttp(403, "Vous n'êtes pas autorisé à supprimer cet événement");
	}

	await AgendaModels.deleteEvent(eventId, beneficiaireId);
};
