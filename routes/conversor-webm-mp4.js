/* =========================================================
  ARQUIVO: routes/conversor-webm-mp4.js

  ROTAS DO MÓDULO CONVERSOR DE VÍDEO WEBM PARA MP4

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

// Rota principal do Conversor (/conversor-webm-mp4)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('conversor-webm-mp4/conversorWebm-MP4');
});

module.exports = router;