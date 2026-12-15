/* =========================================================
   ARQUIVO: fulltime-node/test/db-pool.test.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const test = require('node:test');
const assert = require('node:assert');
const mysql = require('mysql2/promise');

// Carrega variáveis do .env caso o Node seja executado sem --env-file
const fs = require('node:fs');
const path = require('node:path');
const envPath = path.join(__dirname, '..', '.env');

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  });
}

test('Conexão e integridade do Pool MySQL', async (t) => {
  let pool;

  t.after(async () => {
    if (pool) {
      await pool.end();
    }
  });

  await t.test('Deve criar o pool e responder com sucesso a uma consulta SELECT 1', async () => {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'fulltime',
      waitForConnections: true,
      connectionLimit: 2,
      queueLimit: 0
    });

    const [rows] = await pool.query('SELECT 1 AS conectado');
    assert.strictEqual(Array.isArray(rows), true);
    assert.strictEqual(rows[0].conectado, 1);
  });
});
