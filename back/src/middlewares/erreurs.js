import pg from 'pg';
import { ErreurHttp } from '../erreurs.js';

// Résumé d'une erreur inattendue, sans aucune donnée envoyée ou stockée (données de santé).
// - Erreur PostgreSQL : son message et son champ detail peuvent recopier des valeurs
//   (« Failing row contains (…) », « Key (mail)=(…) already exists », « invalid input syntax : "…" »).
//   On garde seulement les noms : code SQLSTATE, table, colonne, contrainte.
// - Autre erreur (bug du code) : la pile d'appels, indispensable pour corriger, ne contient que
//   des noms de fonctions et de fichiers.
// La requête est décrite par sa méthode et son chemin, sans la query string (?date=…) ni le corps.
// Le chemin garde les id techniques (/beneficiaires/1/…) : utiles pour enquêter, ils ne disent
// rien de la santé de la personne sans accès à la base.
function resumerErreur(err, req) {
	const route = `${req.method} ${req.baseUrl}${req.route?.path ?? ''}`;
	if (err instanceof pg.DatabaseError) {
		const { code, table, column, constraint } = err;
		return { route, type: 'postgres', code, table, column, constraint };
	}
	return { route, type: err?.name, pile: err?.stack };
}

// Un seul endroit transforme toutes les erreurs en réponses HTTP.
// Express le reconnaît à ses 4 paramètres.
export function gestionErreurs(err, req, res, _next) {
	if (err instanceof ErreurHttp) {
		return res.status(err.status).json({ message: err.message, erreurs: err.details });
	}
	// JSON mal formé envoyé par le client
	if (err.type === 'entity.parse.failed') {
		return res.status(400).json({ message: 'Le corps de la requête doit être du JSON valide' });
	}
	console.error('Erreur interne', resumerErreur(err, req));
	res.status(500).json({ message: 'Erreur interne du serveur' });
}
