import * as AgendaModels from '../models/AgendaModels.js';
import { ErreurHttp } from '../erreurs.js';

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

export const creerEvenement = async (evenement, beneficiaireId, personneId) => {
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
	if (!(await AgendaModels.typeEvenementExiste(type_evenement_id))) {
		throw new ErreurHttp(422, 'Données invalides', {
			type_evenement_id: "Ce type d'événement n'existe pas",
		});
	}

	return AgendaModels.creerEvenement(evenement, beneficiaireId, personneId);
};
