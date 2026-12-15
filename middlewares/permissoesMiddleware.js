/* =========================================================
   ARQUIVO: fulltime-node/middlewares/permissoesMiddleware.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const { pool } = require('../private/js/shared');
const { criarPermissoesMiddleware } = require('../../fulltime-core/middlewares/permissoesMiddleware');
module.exports = criarPermissoesMiddleware(pool);
