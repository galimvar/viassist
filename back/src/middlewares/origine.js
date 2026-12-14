import { ErreurHttp } from '../erreurs.js';

// Elles ne modifient rien : OPTIONS est la question que pose le navigateur avant une requête (CORS)
const METHODES_SANS_EFFET = ['GET', 'HEAD', 'OPTIONS'];

// Protection CSRF : un site malveillant ne doit pas pouvoir agir au nom d'une personne connectée.
//
// CORS ne suffit pas : il empêche un autre site de LIRE nos réponses, pas d'ENVOYER certaines
// requêtes (un POST sans corps, par exemple). Avec un cookie SameSite=None, le navigateur y joint
// la session. On compare donc l'en-tête Origin, que le JavaScript d'une page ne peut pas falsifier.
export function verifierOrigine(req, res, next) {
	const origine = req.get('Origin');

	// Sans en-tête Origin : curl, REST Client… Accepté, car ces outils n'ont pas le cookie d'une
	// victime. Les navigateurs, eux, l'envoient toujours sur un POST, PATCH, PUT ou DELETE.
	if (
		origine !== undefined &&
		origine !== process.env.CORS_ORIGIN &&
		!METHODES_SANS_EFFET.includes(req.method)
	) {
		throw new ErreurHttp(403, 'Origine non autorisée');
	}
	next();
}
