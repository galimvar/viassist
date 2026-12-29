import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import * as Personne from '../../src/models/personne.models.js';
import { modifierUser } from '../../src/services/personne.services.js';
import { hacher, erreurUnique, echoueAvec } from './outils.js';

// Modèle mocké : pas de base, pas de .env (cf. vitest.config.js)
vi.mock('../../src/models/personne.models.js');

const ANCIEN = 'Motdepasse1!';
const NOUVEAU = 'NouveauMdp2!';

const PROFIL = {
	id: 2,
	nom: 'Martin',
	prenom: 'Sophie',
	date_naissance: '1968/09/02',
	mail: 'sophie.martin@example.com',
	telephone: '0612345678',
};

const CHANGEMENT_MDP = {
	...PROFIL,
	ancien_mot_de_passe: ANCIEN,
	nouveau_mot_de_passe: NOUVEAU,
	confirmation_mot_de_passe: NOUVEAU,
};

// Compte tel que trouverAvecHashParId le renvoie
const COMPTE = { id: 2, mot_de_passe_hash: await hacher(ANCIEN) };

describe('modifierUser : profil seul', () => {
	it('met à jour SON compte (id du token), sans toucher au mot de passe', async () => {
		Personne.updateUser.mockResolvedValue(PROFIL);

		await modifierUser(PROFIL);

		expect(Personne.trouverAvecHashParId).not.toHaveBeenCalled();
		const [id, donnees] = Personne.updateUser.mock.calls[0];
		expect(id).toBe(PROFIL.id);
		expect(donnees.mot_de_passe_hash).toBeUndefined(); // COALESCE garde l'ancien hash
	});

	it('409 si le nouveau mail appartient à un autre compte (23505)', async () => {
		Personne.updateUser.mockRejectedValue(erreurUnique());

		await echoueAvec(modifierUser(PROFIL), 409);
	});

	it('404 si le compte n’existe plus', async () => {
		await echoueAvec(modifierUser(PROFIL), 404); // updateUser mocké renvoie undefined
	});
});

describe('modifierUser : changement de mot de passe', () => {
	beforeEach(() => {
		Personne.trouverAvecHashParId.mockResolvedValue(COMPTE);
	});

	it('enregistre le hash du NOUVEAU mot de passe', async () => {
		Personne.updateUser.mockResolvedValue(PROFIL);

		await modifierUser(CHANGEMENT_MDP);

		const { mot_de_passe_hash } = Personne.updateUser.mock.calls[0][1];
		expect(await bcrypt.compare(NOUVEAU, mot_de_passe_hash)).toBe(true);
		expect(await bcrypt.compare(ANCIEN, mot_de_passe_hash)).toBe(false);
	});

	it.each([
		['l’ancien mot de passe manque', { ancien_mot_de_passe: undefined }],
		['la confirmation est différente', { confirmation_mot_de_passe: 'AutreChose3!' }],
		['l’ancien mot de passe est faux', { ancien_mot_de_passe: 'PasLeBon9!' }],
	])('400 si %s, et rien n’est modifié', async (_cas, changement) => {
		await echoueAvec(modifierUser({ ...CHANGEMENT_MDP, ...changement }), 400);
		expect(Personne.updateUser).not.toHaveBeenCalled();
	});

	it('404 si le compte est introuvable', async () => {
		Personne.trouverAvecHashParId.mockResolvedValue(null);

		await echoueAvec(modifierUser(CHANGEMENT_MDP), 404);
	});
});
