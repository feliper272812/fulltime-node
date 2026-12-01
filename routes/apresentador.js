/* =========================================================
   ARQUIVO: routes/apresentador.js
   Rotas do módulo Apresentador (Transmissão P2P e Gravação)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do Apresentador (/apresentador)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('apresentador/apresentador');
});

module.exports = router;
