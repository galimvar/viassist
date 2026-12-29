import { describe, it, expect, vi } from 'vitest';
import * as AgendaModels from '../../src/models/agenda.models.js';
import { deleteEvent } from '../../src/services/agenda.services.js';
import { ROLES } from '../../src/constantes/roles.js';
import { echoueAvec } from './outils.js';

vi.mock('../../src/models/agenda.models.js');

describe('deleteEvent', () => {
	it("404 si l'événement n'existe pas", async () => {
		AgendaModels.checkEvent.mockResolvedValue(null);
		await echoueAvec(deleteEvent(99, 1, ROLES.ADMIN, 2), 404);
		expect(AgendaModels.deleteEvent).not.toHaveBeenCalled();
	});

	it("403 si l'événement ne peut pas être supprimé", async () => {
		AgendaModels.checkEvent.mockResolvedValue({ id: 99, personne_id: 4 });
		await echoueAvec(deleteEvent(99, 1, ROLES.PROCHE, 3), 403);
		expect(AgendaModels.deleteEvent).not.toHaveBeenCalled();
	});

	it("supprime l'événement si la personne en est la créatrice", async () => {
		AgendaModels.checkEvent.mockResolvedValue({ id: 99, personne_id: 3 });
		await deleteEvent(99, 1, ROLES.PROCHE, 3);
		expect(AgendaModels.deleteEvent).toHaveBeenCalledWith(99, 1);
	});

	it("supprime l'événement si la personne est admin", async () => {
		AgendaModels.checkEvent.mockResolvedValue({ id: 99, personne_id: 3 });
		await deleteEvent(99, 1, ROLES.ADMIN, 1);
		expect(AgendaModels.deleteEvent).toHaveBeenCalledWith(99, 1);
	});
});
