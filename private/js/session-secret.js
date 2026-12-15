/* =========================================================
   ARQUIVO: fulltime-node/private/js/session-secret.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const fs = require('fs');
const path = require('path');
const { randomBytes } = require('crypto');

function validarSegredo(secret) {
  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('SESSION_SECRET deve ter pelo menos 32 bytes.');
  }
  return secret;
}

function lerSegredo(caminho) {
  return validarSegredo(fs.readFileSync(caminho, 'utf8').trim());
}

function carregarSessionSecret(caminho, secretConfigurado) {
  if (arguments.length < 2) {
    secretConfigurado = process.env.SESSION_SECRET;
  }

  if (secretConfigurado !== undefined) {
    return validarSegredo(secretConfigurado);
  }

  fs.mkdirSync(path.dirname(caminho), { recursive: true });

  try {
    return lerSegredo(caminho);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const secret = randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(caminho, secret, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    return secret;
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    return lerSegredo(caminho);
  }
}

module.exports = { carregarSessionSecret };
