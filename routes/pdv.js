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
   ARQUIVO: routes/pdv.js

   ROTAS DO MÓDULO PDV - FRENTE DE CAIXA

   Tecnologias:
- Node.js
- Express.js
- EJS (Embedded JavaScript)

   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const express = require('express');
const { exigirAutenticacao } = _sharedCore;
const { exigirPermissao } = _permCore;

const router = express.Router();

// Rota principal do PDV (/pdv)
router.get('/', exigirAutenticacao, exigirPermissao('produtos', 'visualizar'), (req, res) => {
  res.render('pdv/frenteDeCaixa');
});

module.exports = router;
