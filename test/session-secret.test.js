/* =========================================================
   ARQUIVO: fulltime-node/test/session-secret.test.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { carregarSessionSecret } = require('@fulltime/core/private/js/session-secret');

test('persists a generated session secret for future server starts', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fulltime-session-secret-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const secretPath = path.join(directory, 'data', 'session-secret');

  const firstSecret = carregarSessionSecret(secretPath, undefined);
  const nextSecret = carregarSessionSecret(secretPath, undefined);

  assert.match(firstSecret, /^[a-f0-9]{64}$/);
  assert.equal(nextSecret, firstSecret);
});

test('uses a configured secret and rejects secrets shorter than 32 bytes', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fulltime-session-secret-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const previousSecret = process.env.SESSION_SECRET;
  t.after(() => {
    if (previousSecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = previousSecret;
    }
  });
  const secretPath = path.join(directory, 'data', 'session-secret');
  const configuredSecret = 'a'.repeat(32);

  process.env.SESSION_SECRET = configuredSecret;
  assert.equal(carregarSessionSecret(secretPath), configuredSecret);
  assert.equal(fs.existsSync(secretPath), false);
  assert.throws(() => carregarSessionSecret(secretPath, 'short'), /pelo menos 32 bytes/);
});

test('fails instead of replacing a malformed persisted secret', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fulltime-session-secret-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const secretPath = path.join(directory, 'data', 'session-secret');
  fs.mkdirSync(path.dirname(secretPath), { recursive: true });
  fs.writeFileSync(secretPath, 'invalid');

  assert.throws(() => carregarSessionSecret(secretPath, undefined), /pelo menos 32 bytes/);
  assert.equal(fs.readFileSync(secretPath, 'utf8'), 'invalid');
});
