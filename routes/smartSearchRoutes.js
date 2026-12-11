/**
 * ARQUIVO: routes/smartSearchRoutes.js
 * TÍTULO: Rotas REST da Busca Inteligente Autoparametrizável
 * TECNOLOGIAS: Node.js (CommonJS), Express 5, MySQL (mysql2/promise)
 * TEMAS: Light, Dark, Auto
 * AUTOR: Felipe Rodrigues - FullTime Technology
 */

const express = require("express");
const router = express.Router();
const {
  listarMetadadosPublicos,
  obterMetadadosModulo,
  executarBuscaInteligente
} = require("../private/js/smart-search-engine");

function exigirSessaoBusca(req, res, next) {
  if (req.session && (req.session.usuario || req.session.userId || req.session.user)) {
    return next();
  }
  return res.status(401).json({
    ok: false,
    erro: "Sessão expirada ou não autenticada para realizar busca."
  });
}

function obterPoolMysql(req) {
  if (req.app && req.app.locals) {
    if (req.app.locals.pool) return req.app.locals.pool;
    if (req.app.locals.db) return req.app.locals.db;
  }
  if (req.pool) return req.pool;
  try {
    const dbMod = require("../private/js/db");
    if (dbMod && dbMod.pool) return dbMod.pool;
    return dbMod;
  } catch (_) {
    return null;
  }
}

router.get("/meta", exigirSessaoBusca, (req, res) => {
  return res.json({
    ok: true,
    modulos: listarMetadadosPublicos()
  });
});

router.get("/meta/:modulo", exigirSessaoBusca, (req, res) => {
  const meta = obterMetadadosModulo(req.params.modulo);
  if (!meta) {
    return res.status(404).json({
      ok: false,
      erro: "Módulo de busca não encontrado."
    });
  }
  return res.json({ ok: true, ...meta });
});

router.get("/:modulo", exigirSessaoBusca, async (req, res) => {
  try {
    const pool = obterPoolMysql(req);
    if (!pool || typeof pool.query !== "function") {
      return res.status(503).json({
        ok: false,
        erro: "Pool de conexões MySQL indisponível no momento."
      });
    }

    const termo = req.query.q || "";
    const resultado = await executarBuscaInteligente(pool, req.params.modulo, termo);

    return res.json({
      ok: true,
      ...resultado
    });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      ok: false,
      erro: err.message || "Erro interno ao executar busca inteligente."
    });
  }
});

module.exports = router;
