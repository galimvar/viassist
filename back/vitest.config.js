import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		// Faux secret, propre aux tests : .env n'est jamais lu
		env: { JWT_SECRET: 'secret-de-test' },
		// Avant chaque test : mocks remis à zéro et espions (vi.spyOn) retirés
		mockReset: true,
		restoreMocks: true,
	},
});
