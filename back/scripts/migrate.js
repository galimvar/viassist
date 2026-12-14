// Applique à la base DATABASE_URL les migrations de bdd/migrations qui n'y sont pas encore.
//   npm run db:migrate:prod   → base de production (back/.env.production)
//   npm run db:migrate        → base de la variable DATABASE_URL déjà définie (CI)
//
// DATABASE_URL doit être celle du PROPRIÉTAIRE de la base : viassist_app ne peut pas créer de table.
// Le seed n'est jamais lancé ici : il commence par un TRUNCATE.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

// Chemin calculé depuis ce fichier, et non depuis le dossier où la commande est lancée
const DOSSIER_MIGRATIONS = path.join(import.meta.dirname, '../../bdd/migrations');

/**
 * Applique, dans l'ordre, les fichiers .sql pas encore appliqués. Lance une erreur au premier échec.
 *
 * @param {pg.Client} client connexion déjà ouverte
 * @param {string} dossier   dossier des migrations
 */
async function appliquerMigrations(client, dossier) {
	// Schéma à part : la migration 007 donne à l'API tous les droits CRUD sur les tables de public,
	// elle pourrait donc effacer ce suivi s'il s'y trouvait.
	await client.query(`
		CREATE SCHEMA IF NOT EXISTS suivi;
		CREATE TABLE IF NOT EXISTS suivi.migration (
			fichier TEXT PRIMARY KEY,
			appliquee_le TIMESTAMPTZ NOT NULL DEFAULT now()
		);`);

	const { rows } = await client.query('SELECT fichier FROM suivi.migration');
	const dejaAppliquees = new Set(rows.map((ligne) => ligne.fichier));

	// Tri par nom : le préfixe 001-, 002-… donne l'ordre d'exécution
	const fichiers = (await readdir(dossier)).filter((nom) => nom.endsWith('.sql')).sort();
	const aAppliquer = fichiers.filter((nom) => !dejaAppliquees.has(nom));

	for (const fichier of aAppliquer) {
		const sql = await readFile(path.join(dossier, fichier), 'utf8');
		try {
			// Tout ou rien par fichier : grâce à son BEGIN … COMMIT, ou, s'il n'en a pas (001, 002),
			// parce que PostgreSQL exécute un envoi de plusieurs requêtes dans une seule transaction
			await client.query(sql);
		} catch (erreur) {
			throw new Error(`${fichier} : ${erreur.message}`, { cause: erreur });
		}
		// Noté APRÈS l'exécution : une migration en échec sera retentée au prochain lancement
		await client.query('INSERT INTO suivi.migration (fichier) VALUES ($1)', [fichier]);
		console.log(`✔ ${fichier}`);
	}

	console.log(
		aAppliquer.length === 0
			? 'Base déjà à jour, rien à appliquer'
			: `${aAppliquer.length} migration(s) appliquée(s)`,
	);
}

if (!process.env.DATABASE_URL) {
	console.error('DATABASE_URL est absente : voir back/.env.exemple');
	process.exit(1);
}

// Un Client et non un Pool : toutes les requêtes doivent passer par la même connexion
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
	await client.connect();
	await appliquerMigrations(client, DOSSIER_MIGRATIONS);
} catch (erreur) {
	console.error(`Migration interrompue : ${erreur.message}`);
	process.exitCode = 1; // code ≠ 0 : la CI s'arrête
} finally {
	await client.end();
}
