const _pathCore = require('path');
const _fsCore = require('fs');
const _satRoot = _pathCore.resolve(__dirname, '..');
const _coreDir = _pathCore.resolve(_satRoot, '..', 'fulltime-core');
const _sharedMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'private', 'js', 'shared'))
  : require('fulltime-core/utils/shared');
const _sharedCore = typeof _sharedMod.criarShared === 'function' ? _sharedMod.criarShared(_satRoot) : _sharedMod;
const _permMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'middlewares', 'permissoesMiddleware'))
  : require('fulltime-core/middlewares');
const _permCore = typeof _permMod.criarPermissoesMiddleware === 'function'
  ? _permMod.criarPermissoesMiddleware(_sharedCore.pool)
  : _permMod;
/* =========================================================
  ARQUIVO: routes/jsonreader5.js

  ROTAS DO MÓDULO EDITOR JSON HIERÁRQUICO

  Tecnologias:
- Node.js
- Express.js
- EJS (Embedded JavaScript)

  Tema:
- Light
- Dark
- Auto

  Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const express = require('express');
const { exigirAutenticacao } = _sharedCore;

const router = express.Router();

// Rota principal do Editor JSON (/jsonreader5)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('jsonreader5/jsonreader5');
});

module.exports = router;