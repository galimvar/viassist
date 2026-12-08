// En premier : les imports s'exécutent dans l'ordre, et app.js (via db.js) lit déjà process.env
import './env.js';
import { app } from './app.js';

app.listen(process.env.PORT, () => {
	console.log(`Serveur démarré sur http://localhost:${process.env.PORT}`);
});
