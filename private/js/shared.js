/* =========================================================
   ARQUIVO: private/js/shared.js
   Configurações de banco (Pool MySQL), middlewares e helpers compartilhados (Backend)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const mysql = require('mysql2/promise');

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

const pool = mysql.createPool({
  ...dbConfig,
  database: DB_NAME,
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0
});

// Obtém uma conexão do pool mantendo compatibilidade com chamadas legadas de conn.end()
async function obterConexao() {
  const conn = await pool.getConnection();
  conn.end = async () => {
    conn.release();
  };
  return conn;
}

function exigirAutenticacao(req, res, next) {
  if (req.session && req.session.usuario) {
    return next();
  }
  return res.redirect('/');
}

function exigirPerfil(...perfisPermitidos) {
  const permitidos = perfisPermitidos.flat().map(p => String(p).toLowerCase());
  return (req, res, next) => {
    if (!req.session || !req.session.usuario) {
      return res.redirect('/');
    }
    const perfilAtual = String(req.session.usuario.perfil || 'operador').toLowerCase();
    if (permitidos.includes(perfilAtual)) {
      return next();
    }
    if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
      return res.status(403).json({
        sucesso: false,
        mensagem: 'Acesso negado: seu perfil não possui permissão para esta ação.'
      });
    }
    const destinoVolta = JSON.stringify(req.get('Referer') || '/retaguarda');
    return res.status(403).type('html').send(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body><script>alert('Acesso negado: seu perfil não possui permissão para acessar esta área.'); if (window.history.length > 1) { window.history.back(); } else { window.location.href = ${destinoVolta}; }</script></body></html>`);
  };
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
  pool,
  obterConexao,
  exigirAutenticacao,
  exigirPerfil,
  idValido,
  escaparCampoCSV
};

