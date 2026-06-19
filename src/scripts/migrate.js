'use strict';

/**
 * Create the database (if needed) and run schema + master-data SQL files.
 * Usage: npm run db:migrate
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

const SQL_DIR = path.join(__dirname, '../../sql');

async function run() {
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  console.log(`Creating database \`${env.db.database}\` if not exists...`);
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
  );
  await conn.query(`USE \`${env.db.database}\``);

  for (const file of ['01_schema.sql', '02_seed.sql']) {
    const sql = fs.readFileSync(path.join(SQL_DIR, file), 'utf8');
    console.log(`Running ${file}...`);
    await conn.query(sql);
  }

  await conn.end();
  console.log('Migration complete.');
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
