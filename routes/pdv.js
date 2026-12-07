/* =========================================================
   ARQUIVO: routes/pdv.js

   ROTAS DO MÓDULO PDV - FRENTE DE CAIXA

   Tecnologias:
- Node.js
- Express.js
- EJS (Embedded JavaScript)

   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const express = require('express');
const { exigirAutenticacao } = require('../private/js/shared');
const { exigirPermissao } = require('../middlewares/permissoesMiddleware');

const router = express.Router();

// Rota principal do PDV (/pdv)
router.get('/', exigirAutenticacao, exigirPermissao('produtos', 'visualizar'), (req, res) => {
  res.render('pdv/frenteDeCaixa');
});

module.exports = router;
