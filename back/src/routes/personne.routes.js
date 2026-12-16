import { Router } from 'express';
import * as personneController from '../controllers/personne.controllers.js';
import { auth } from '../middlewares/auth.js';

export const personneRoute = Router();

// Les anciennes routes admin (lister, lire, modifier, archiver n'importe quelle personne) sont
// supprimées : un admin ne gère plus que les membres de SES bénéficiaires (ADR 006).
// L'inscription passe uniquement par POST /api/auth/inscription.
personneRoute.patch('/modifierMoi', auth, personneController.modifierMoi);
