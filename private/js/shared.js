/* =========================================================
   ARQUIVO: fulltime-node/private/js/shared.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const path = require('path');
const { criarShared } = require('../../../fulltime-core/private/js/shared');
module.exports = criarShared(path.resolve(__dirname, '../..'));
