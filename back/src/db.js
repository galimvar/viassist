import pg from 'pg';
// Variables chargées et vérifiées par env.js, importé en premier par server.js

const { Pool } = pg;

// Le SSL se règle dans l'URL (?sslmode=verify-full en production, rien en local)
export const db = new Pool({
	connectionString: process.env.DATABASE_URL,
});
