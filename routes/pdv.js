/* =========================================================
   ARQUIVO: routes/pdv.js
   Rotas do módulo PDV - Frente de Caixa
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do PDV (/pdv)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('pdv/frenteDeCaixa');
});

module.exports = router;
