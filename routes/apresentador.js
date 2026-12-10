/* =========================================================
  ARQUIVO: routes/apresentador.js

  ROTAS DO MÓDULO APRESENTADOR (TRANSMISSÃO P2P E GRAVAÇÃO)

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

// Rota principal do Apresentador (/apresentador)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('apresentador/apresentador');
});

module.exports = router;