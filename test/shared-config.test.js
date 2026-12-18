/* =========================================================
   ARQUIVO: fulltime-node/test/shared-config.test.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const projectDir = path.join(__dirname, '..');
const configScript = `
  const { dbConfig, DB_NAME } = require('@fulltime/core/private/js/shared');
  process.stdout.write(JSON.stringify({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    database: DB_NAME
  }));
`;

function carregarConfig(envOverrides = {}) {
  const env = { ...process.env };
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
    delete env[key];
  }
  Object.assign(env, envOverrides);

  return spawnSync(process.execPath, ['-e', configScript], {
    cwd: projectDir,
    env,
    encoding: 'utf8'
  });
}

test('keeps the portable MySQL defaults and allows shared database environment settings', () => {
  const defaults = carregarConfig();
  assert.equal(defaults.status, 0, defaults.stderr);
  assert.deepEqual(JSON.parse(defaults.stdout), {
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    database: 'fulltime_db'
  });

  const shared = carregarConfig({
    DB_HOST: 'mysql.internal',
    DB_PORT: '3307',
    DB_USER: 'fulltime_app',
    DB_PASSWORD: 'not-output',
    DB_NAME: 'fulltime_shared'
  });
  assert.equal(shared.status, 0, shared.stderr);
  assert.deepEqual(JSON.parse(shared.stdout), {
    host: 'mysql.internal',
    port: 3307,
    user: 'fulltime_app',
    database: 'fulltime_shared'
  });
});

test('rejects invalid database ports and identifiers', () => {
  const invalidPort = carregarConfig({ DB_PORT: '70000' });
  assert.notEqual(invalidPort.status, 0);
  assert.match(invalidPort.stderr, /DB_PORT inválida/);

  const invalidName = carregarConfig({ DB_NAME: 'fulltime; DROP DATABASE test' });
  assert.notEqual(invalidName.status, 0);
  assert.match(invalidName.stderr, /DB_NAME deve conter/);
});
