import * as Roles from '../models/roles.models.js';

export async function getRoles() {
	const roles = await Roles.trouverRoles();
	/*   if (!utilisateurs) {
    throw new ErreurHttp(401, 'Session invalide');
  } */
	return roles;
}
