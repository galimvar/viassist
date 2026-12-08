import pg from 'pg';
// Variables chargées et vérifiées par env.js, importé en premier par server.js

const { Pool } = pg;

export const db = new Pool({
	host: process.env.DB_HOST,
	port: process.env.DB_PORT,
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
});
