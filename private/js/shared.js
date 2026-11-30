/* =========================================================
   ARQUIVO: private/js/shared.js
   Configurações de banco, middlewares e helpers compartilhados (Backend)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const dbConfig = {
  host: '127.0.0.1',
  user: 'root',
  password: '',
  port: 3306
};

const DB_NAME = 'fulltime_db';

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
