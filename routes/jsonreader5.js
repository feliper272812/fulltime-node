/* =========================================================
   ARQUIVO: routes/jsonreader5.js
   Rotas do módulo Editor JSON Hierárquico
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do Editor JSON (/jsonreader5)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('jsonreader5/jsonreader5');
});

module.exports = router;
