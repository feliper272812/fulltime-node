/* =========================================================
   ARQUIVO: private/js/shared.js
   Configurações de banco, middlewares e helpers compartilhados (Backend)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  port: Number(process.env.DB_PORT || 3306)
};

const DB_NAME = process.env.DB_NAME || 'fulltime_db';

if (!Number.isInteger(dbConfig.port) || dbConfig.port < 1 || dbConfig.port > 65535) {
  throw new Error(`DB_PORT inválida: ${process.env.DB_PORT}`);
}

if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) {
  throw new Error('DB_NAME deve conter apenas letras, números e sublinhados.');
}

function exigirAutenticacao(req, res, next) {
  if (req.session && req.session.usuario) {
    return next();
  }
  return res.redirect('/');
}

function idValido(valor) {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function escaparCampoCSV(valor) {
  let texto = valor == null ? '' : String(valor);
  if (/^[\t\r\n ]*[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

module.exports = {
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  idValido,
  escaparCampoCSV
};
