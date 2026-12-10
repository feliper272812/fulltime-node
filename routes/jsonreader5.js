/* =========================================================
  ARQUIVO: routes/jsonreader5.js

  ROTAS DO MÓDULO EDITOR JSON HIERÁRQUICO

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

// Rota principal do Editor JSON (/jsonreader5)
router.get('/', exigirAutenticacao, (req, res) => {
  res.render('jsonreader5/jsonreader5');
});

module.exports = router;