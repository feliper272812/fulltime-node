/* =========================================================
   ARQUIVO: routes/conversor-webm-mp4.js
   Rotas do módulo Conversor de Vídeo WebM para MP4
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do Conversor (/conversor-webm-mp4)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('conversor-webm-mp4/conversorWebm-MP4');
});

module.exports = router;
