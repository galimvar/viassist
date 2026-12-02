import { expect } from 'vitest';
import bcrypt from 'bcryptjs';

// Coût 4 au lieu de 10 : le hash reste vérifiable par bcrypt.compare, mais le test va vite
export const hacher = (mot_de_passe) => bcrypt.hash(mot_de_passe, 4);

// Erreur renvoyée par PostgreSQL quand une contrainte UNIQUE est violée (mail déjà pris)
export const erreurUnique = () => Object.assign(new Error('duplicate key'), { code: '23505' });

// La promesse doit être rejetée avec une ErreurHttp de ce statut (à utiliser avec await)
export const echoueAvec = (promesse, status) => expect(promesse).rejects.toMatchObject({ status });
