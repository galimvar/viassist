import * as rolesServices from '../services/roles.services.js';

export async function getRoles(req, res) {
	const roles = await rolesServices.getRoles();
	res.json({ roles });
}
