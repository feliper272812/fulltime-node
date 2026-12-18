/* =========================================================
  ARQUIVO: fulltime-node/routes/portal-node.js
  ROTAS DE TELAS DA SUITE COMPLETA FULLTIME NODE
  Autor: Felipe Rodrigues - FullTime Technology (2026)
========================================================= */

const express = require('express');
const path = require('path');
const fs = require('fs');

const coreIrmaoPath = path.resolve(__dirname, '..', '..', 'fulltime-core');
const sharedMod = fs.existsSync(coreIrmaoPath)
  ? require(path.join(coreIrmaoPath, 'private', 'js', 'shared'))
  : require('fulltime-core/utils/shared');
const { exigirAutenticacao } = typeof sharedMod.criarShared === 'function'
  ? sharedMod.criarShared(path.resolve(__dirname, '..'))
  : sharedMod;
const { obterVitrinePorSlug } = fs.existsSync(coreIrmaoPath)
  ? require(path.join(coreIrmaoPath, 'private', 'js', 'vitrine-config'))
  : require('fulltime-core/private/js/vitrine-config');

const router = express.Router();

async function carregarVitrineSegura(req, slug) {
  try {
    return await obterVitrinePorSlug(slug);
  } catch (err) {
    req.log?.warn({ err, slug }, 'Vitrine indisponível; usando padrão da view');
    return null;
  }
}

router.get('/index-sistema', exigirAutenticacao, (req, res) => res.render('index/index-sistema', { pageTitle: 'Sistema | FullTime Technology' }));
router.get('/terra', exigirAutenticacao, async (req, res) => res.render('index/index-terra', { pageTitle: 'Planeta Terra | FullTime Technology', vitrine: await carregarVitrineSegura(req, 'terra') }));
router.get('/fulltime', exigirAutenticacao, async (req, res) => res.render('institucional/index-fulltime', { pageTitle: 'FullTime Technology | Institucional', vitrine: await carregarVitrineSegura(req, 'fulltime') }));
router.get('/gabriel-constantino', exigirAutenticacao, async (req, res) => res.render('institucional/gabriel-constantino', { pageTitle: 'Gabriel Constantino | Institucional', vitrine: await carregarVitrineSegura(req, 'gabriel-constantino') }));
router.get('/felipe', exigirAutenticacao, async (req, res) => res.render('institucional/felipe', { pageTitle: 'Felipe Rodrigues | Institucional', vitrine: await carregarVitrineSegura(req, 'felipe') }));
router.get('/brasil', exigirAutenticacao, async (req, res) => res.render('simbolos/index-brasil', { pageTitle: 'Brasil | Símbolos', vitrine: await carregarVitrineSegura(req, 'brasil') }));
router.get('/rs', exigirAutenticacao, async (req, res) => res.render('simbolos/index-rs', { pageTitle: 'Rio Grande do Sul | Símbolos', vitrine: await carregarVitrineSegura(req, 'rs') }));
router.get('/canoas', exigirAutenticacao, async (req, res) => res.render('simbolos/index-canoas', { pageTitle: 'Canoas | Símbolos', vitrine: await carregarVitrineSegura(req, 'canoas') }));
router.get('/sesc', exigirAutenticacao, async (req, res) => res.render('simbolos/index-sesc', { pageTitle: 'Sesc | Símbolos', vitrine: await carregarVitrineSegura(req, 'sesc') }));
router.get('/constantino', exigirAutenticacao, async (req, res) => res.render('simbolos/index-constantino', { pageTitle: 'Constantino | Símbolos', vitrine: await carregarVitrineSegura(req, 'constantino') }));
router.get('/pt', exigirAutenticacao, async (req, res) => res.render('simbolos/index-pt', { pageTitle: 'Partido dos Trabalhadores | Símbolos', vitrine: await carregarVitrineSegura(req, 'pt') }));
router.get('/sistema', exigirAutenticacao, (req, res) => res.redirect('/index-sistema'));

module.exports = router;