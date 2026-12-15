import { describe, it, expect, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as Personne from '../../src/models/personne.models.js';
import { inscrire, connecter, profil } from '../../src/services/auth.services.js';
import { hacher, erreurUnique, echoueAvec } from './outils.js';

// Le modèle est remplacé par des fonctions vides : aucun SQL, db.js n'est jamais chargé.
// Les tests tournent donc sans base ni .env, sur n'importe quelle branche (cf. vitest.config.js).
vi.mock('../../src/models/personne.models.js');

const MOT_DE_PASSE = 'Motdepasse1!';

// Sophie telle que trouverParMail la renvoie (avec le hash)
const SOPHIE = {
	id: 2,
	nom: 'Martin',
	prenom: 'Sophie',
	date_naissance: '1968-09-02',
	mail: 'sophie.martin@example.com',
	telephone: null,
	mot_de_passe_hash: await hacher(MOT_DE_PASSE),
};

const NOUVELLE = {
	nom: 'Lagarre',
	prenom: 'Rémy',
	date_naissance: '1989/04/10',
	mail: 'remy.lagarre@example.com',
	mot_de_passe: 'Prout!1234',
};

const connexion = (mot_de_passe = MOT_DE_PASSE, mail = SOPHIE.mail) =>
	connecter({ mail, mot_de_passe });

describe('inscrire', () => {
	it('crée le compte avec un hash bcrypt, jamais le mot de passe en clair', async () => {
		Personne.creer.mockImplementation(async ({ mot_de_passe_hash, ...reste }) => ({
			id: 15,
			...reste,
		}));

		const personne = await inscrire(NOUVELLE);

		const { mot_de_passe_hash } = Personne.creer.mock.calls[0][0];
		expect(await bcrypt.compare(NOUVELLE.mot_de_passe, mot_de_passe_hash)).toBe(true);
		expect(personne).toMatchObject({ id: 15 });
		expect(personne).not.toHaveProperty('mot_de_passe_hash');
	});

	it('409 si le mail est déjà pris, sans rien créer', async () => {
		Personne.trouverParMail.mockResolvedValue(SOPHIE);

		await echoueAvec(inscrire(NOUVELLE), 409);
		expect(Personne.creer).not.toHaveBeenCalled();
	});

	it.each([
		['trop court', 'court'],
		['absent', undefined],
		['pas une chaîne', 12345678],
	])('422 si le mot de passe est %s', async (_cas, mot_de_passe) => {
		await expect(inscrire({ ...NOUVELLE, mot_de_passe })).rejects.toMatchObject({
			status: 422,
			details: { mot_de_passe: expect.any(String) },
		});
		expect(Personne.creer).not.toHaveBeenCalled();
	});

	it('409 si deux inscriptions arrivent en même temps (UNIQUE, code PG 23505)', async () => {
		Personne.creer.mockRejectedValue(erreurUnique());

		await echoueAvec(inscrire(NOUVELLE), 409);
	});

	it('relaie les autres erreurs de base telles quelles (→ 500 par le middleware)', async () => {
		const panne = new Error('connexion perdue');
		Personne.creer.mockRejectedValue(panne);

		await expect(inscrire(NOUVELLE)).rejects.toBe(panne);
	});
});

describe('connecter', () => {
	it('renvoie un JWT valable 2 h avec sub = id, et la personne sans son hash', async () => {
		Personne.trouverParMail.mockResolvedValue(SOPHIE);

		const { personne, token } = await connexion();

		const contenu = jwt.verify(token, process.env.JWT_SECRET);
		expect(contenu.sub).toBe(SOPHIE.id);
		expect(contenu.exp - contenu.iat).toBe(2 * 60 * 60);
		expect(contenu).not.toHaveProperty('role'); // le rôle dépend du bénéficiaire (ADR 006)
		expect(personne).toMatchObject({ mail: SOPHIE.mail });
		expect(personne).not.toHaveProperty('mot_de_passe_hash');
	});

	// ---------- F2 : rien ne distingue un compte inexistant d'un mauvais mot de passe ----------
	// Même code, même message, et bcrypt tourne dans tous les cas (donc même temps de réponse).
	// (trouverParMail mocké renvoie undefined par défaut = mail inconnu)
	it.each([
		['le mot de passe est faux', SOPHIE, 'PasLeBon1!'],
		['le mail est inconnu', undefined, MOT_DE_PASSE],
		['le compte n’a pas de hash en base', { ...SOPHIE, mot_de_passe_hash: null }, MOT_DE_PASSE],
	])(
		'401 « mail ou mot de passe incorrect » si %s, après un bcrypt.compare',
		async (_cas, enBase, mot_de_passe) => {
			Personne.trouverParMail.mockResolvedValue(enBase);
			const compare = vi.spyOn(bcrypt, 'compare');

			await expect(connexion(mot_de_passe)).rejects.toMatchObject({
				status: 401,
				message: 'mail ou mot de passe incorrect',
			});
			expect(compare).toHaveBeenCalledOnce();
		},
	);
});

describe('profil', () => {
	it('renvoie la personne', async () => {
		Personne.trouverParId.mockResolvedValue(SOPHIE);

		await expect(profil(SOPHIE.id)).resolves.toBe(SOPHIE);
	});

	it('401 si le compte n’existe plus (token d’un compte supprimé)', async () => {
		await echoueAvec(profil(999), 401);
	});
});
