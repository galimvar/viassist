import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { db } from './db.js';
import { personneRoute as personneRouter } from './routes/personne.routes.js';
import { gestionErreurs } from './middlewares/erreurs.js';
import { verifierOrigine } from './middlewares/origine.js';
import { authRouter } from './routes/auth.routes.js';
import { rolesRoute as rolesRouter } from './routes/roles.routes.js';
import { beneficiaireRouter } from './routes/beneficiaire.routes.js';
import { invitationRouter } from './routes/invitation.routes.js';

export const app = express();

// En production, le front et l'API sont sur deux domaines : sans ces en-têtes, le navigateur
// empêche le front de lire nos réponses. Une seule origine autorisée, jamais `true` ni `*`
// (voir SECURITY.md). credentials : autorise le cookie de session.
app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
app.use(verifierOrigine); // après cors : le front peut lire le message d'un éventuel 403
app.use(express.json()); // lit le corps JSON → req.body
app.use(cookieParser()); // lit les cookies → req.cookies

// Vérifie que l'API répond et que la base est joignable (health check de Render)
app.get('/health', async (req, res) => {
	await db.query('SELECT 1');
	res.json({ api: 'ok', database: 'ok' });
});

app.use('/api/personne', personneRouter);
app.use('/api/auth', authRouter);
app.use('/api/roles', rolesRouter);
// Agenda et messages sont imbriqués : /api/beneficiaires/:beneficiaireId/agenda et /messages
app.use('/api/beneficiaires', beneficiaireRouter);
// Invitations reçues par la personne connectée (accepter / refuser)
app.use('/api/invitations', invitationRouter);

app.use(gestionErreurs); // toujours en dernier
