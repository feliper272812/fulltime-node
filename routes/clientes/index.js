/* =========================================================
   ARQUIVO: routes/clientes/index.js
   Unificação das rotas de Clientes Pessoa Física (pf.js) e Pessoa Jurídica (pj.js)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const clientesPFRouter = require('./pf');
const clientesPJRouter = require('./pj');

const router = express.Router();

router.use(clientesPFRouter);
router.use(clientesPJRouter);

module.exports = router;
