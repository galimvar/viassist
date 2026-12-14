import dotenvSafe from 'dotenv-safe';

// Charge back/.env puis vérifie que TOUTES les variables listées dans .env.exemple sont définies
// et non vides. Sinon, le serveur refuse de démarrer avec la liste des noms manquants (jamais
// leurs valeurs), au lieu de planter plus tard (ex. : JWT_SECRET absent → 500 à la connexion).
//
// Les variables déjà présentes dans l'environnement comptent aussi : en CI, il n'y a pas de
// fichier .env, tout vient de ci.yml.
//
// Les chemins sont relatifs au dossier courant, comme pour dotenv : lancer depuis back/
// (c'est ce que font `npm run dev` et `npm start`).
dotenvSafe.config({ example: '.env.exemple' });
