const { pool } = require('../private/js/shared');
const { criarPermissoesMiddleware } = require('../../fulltime-core/middlewares/permissoesMiddleware');
module.exports = criarPermissoesMiddleware(pool);
