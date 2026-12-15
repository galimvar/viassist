// Tous les appels à l'API d'authentification, au même endroit.
// Chaque fonction renvoie les données, ou lance une erreur qui porte le status et les erreurs par champ.

// Adresse de l'API en production (autre domaine), écrite dans le code au moment du build.
// Absente en local : l'adresse reste /api…, transmise à Express par le proxy de Vite.
const URL_API = import.meta.env.VITE_API_URL ?? '';

export async function appeler(chemin, options = {}) {
	const res = await fetch(`${URL_API}/api${chemin}`, {
		credentials: 'include', // envoie le cookie de session même vers un autre domaine
		headers: { 'Content-Type': 'application/json' },
		...options,
	});
	if (res.status === 204) return null;
	const donnees = await res.json().catch(() => ({}));
	if (!res.ok) {
		const erreur = new Error(donnees.message ?? 'Erreur inattendue');
		erreur.status = res.status;
		erreur.erreurs = donnees.erreurs ?? {};
		throw erreur;
	}
	return donnees;
}

export const inscrire = (infos) =>
	appeler('/auth/inscription', { method: 'POST', body: JSON.stringify(infos) });

export const connecter = (identifiants) =>
	appeler('/auth/connexion', { method: 'POST', body: JSON.stringify(identifiants) });

export const deconnecter = () => appeler('/auth/deconnexion', { method: 'POST' });

export const recupererMoi = () => appeler('/auth/moi');

export const recupererRoles = () => appeler('/roles');

// infos = { nom, prenom, mail, date_naissance, telephone, ancien_mot_de_passe, nouveau_mot_de_passe, confirmation_mot_de_passe }
export const modifierProfil = (infos) =>
	appeler('/personne/modifierMoi', { method: 'PATCH', body: JSON.stringify(infos) });

// Agenda, journal et membres dépendent d'un bénéficiaire : voir api/beneficiaires.js
