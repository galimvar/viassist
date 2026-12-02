import { describe, it, expect, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as Personne from '../../src/models/PersonneModels.js';
import { inscrire, connecter, profil } from '../../src/services/authServices.js';
import { hacher, erreurUnique, echoueAvec } from './outils.js';

// Le modèle est remplacé par des fonctions vides : aucun SQL, db.js n'est jamais chargé.
// Les tests tournent donc sans base ni .env, sur n'importe quelle branche (cf. vitest.config.js).
vi.mock('../../src/models/PersonneModels.js');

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

	it.each([
		['le mot de passe est faux', SOPHIE, 'PasLeBon1!'],
		['le compte n’a pas de hash en base', { ...SOPHIE, mot_de_passe_hash: null }, MOT_DE_PASSE],
	])('401 si %s', async (_cas, enBase, mot_de_passe) => {
		Personne.trouverParMail.mockResolvedValue(enBase);

		await echoueAvec(connexion(mot_de_passe), 401);
	});

	// ---------- Faille F2 : un mail inconnu se distingue d'un mauvais mot de passe ----------
	// ACTUEL : 404 et réponse immédiate (pas de bcrypt) → on peut savoir quels mails sont inscrits.
	// (trouverParMail mocké renvoie undefined = mail inconnu)
	it('[actuel, faille F2] mail inconnu → 404', async () => {
		await echoueAvec(connexion(MOT_DE_PASSE, 'inconnu@example.com'), 404);
	});

	// ATTENDU après le fix. it.fails : vert tant que la faille existe, ROUGE une fois corrigée
	// → c'est le signal pour remplacer it.fails par it (et supprimer le test « actuel » au-dessus).
	it.fails('[attendu, F2] mail inconnu → 401, comme un mauvais mot de passe', async () => {
		await echoueAvec(connexion(MOT_DE_PASSE, 'unknown@example.com'), 401);
	});

	it.fails('[attendu, F2] bcrypt.compare est appelé même si le mail est inconnu', async () => {
		const compare = vi.spyOn(bcrypt, 'compare');

		await connexion(MOT_DE_PASSE, 'inconnu@example.com').catch(() => {});

		expect(compare).toHaveBeenCalled();
	});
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
