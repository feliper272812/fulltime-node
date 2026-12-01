/* =========================================================
   ARQUIVO: routes/remover-fundo.js
   Rotas do módulo Processador de Imagem - Fundo Transparente (IA)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do Remover Fundo (/remover-fundo)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('remover-fundo/remover-fundo');
});

module.exports = router;
