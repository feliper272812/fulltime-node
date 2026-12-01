/* =========================================================
   ARQUIVO: routes/video-chat.js
   Rotas do módulo VideoChat P2P & Sala em Grupo (WebRTC)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

// Rota principal do VideoChat (/video-chat)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('video-chat/webRTCvideoChat');
});

module.exports = router;
