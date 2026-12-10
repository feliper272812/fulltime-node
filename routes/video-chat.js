/* =========================================================
  ARQUIVO: routes/video-chat.js

  ROTAS DO MÓDULO VIDEOCHAT P2P & SALA EM GRUPO (WEBRTC)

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

// Rota principal do VideoChat (/video-chat)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('video-chat/webRTCvideoChat');
});

module.exports = router;