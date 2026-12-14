// En premier : les imports s'exécutent dans l'ordre, et app.js (via db.js) lit déjà process.env
import './env.js';
import { app } from './app.js';

// Render impose son port via PORT ; 3000 en local (cible du proxy Vite)
const port = process.env.PORT ?? 3000;

app.listen(port, () => {
	console.log(`API listening on port ${port}`);
});
