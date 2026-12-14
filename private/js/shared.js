const path = require('path');
const { criarShared } = require('../../../fulltime-core/private/js/shared');
module.exports = criarShared(path.resolve(__dirname, '../..'));
