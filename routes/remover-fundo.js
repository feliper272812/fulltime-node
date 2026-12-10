/* =========================================================
  ARQUIVO: routes/remover-fundo.js

  ROTAS DO MÓDULO PROCESSADOR DE IMAGEM - FUNDO TRANSPARENTE (IA)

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
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do Remover Fundo (/remover-fundo)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('remover-fundo/remover-fundo');
});

module.exports = router;