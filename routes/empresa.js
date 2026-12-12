/* =========================================================
   ARQUIVO: routes/empresa.js

   GESTÃO DE DADOS DA EMPRESA (WHITE-LABEL: MYSQL + .ENV)

   Tecnologias:
- Node.js
- Express.js
- MySQL2
- EJS (Embedded JavaScript)

   Tema:
- Light
- Dark
- Auto

   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const express = require('express');
const router = express.Router();

const {
  ESTADOS,
  exigirAutenticacao,
  obterConexao
} = require('../private/js/shared');

const {
  validarCNPJ,
  formatarCNPJ,
  normalizarCNPJ
} = require('../private/js/clientes');

const {
  listarEmpresas,
  obterEmpresaAtiva,
  salvarEmpresa,
  ativarEmpresaPorId
} = require('../private/js/empresa-config');

const { exigirPermissao } = require('../middlewares/permissoesMiddleware');

router.use(exigirAutenticacao);

router.get('/', exigirPermissao('empresa', 'visualizar'), async (req, res) => {
  let conexao;
  try {
    conexao = await obterConexao();
    const empresas = await listarEmpresas(conexao);
    const empresaAtiva = await obterEmpresaAtiva(conexao, { ignorarCache: true });

    const modoNovo = req.query.novo === '1';
    const idQuery = Number(req.query.id);
    let empresaEdicao = null;

    if (modoNovo) {
      empresaEdicao = {
        id: '',
        razaoSocial: '',
        nomeFantasia: '',
        cnpj: '',
        telefone: '',
        email: '',
        cidade: '',
        uf: '',
        ativa: true
      };
    } else if (Number.isInteger(idQuery) && idQuery > 0) {
      empresaEdicao = empresas.find((e) => e.id === idQuery) || empresaAtiva;
    } else {
      empresaEdicao = empresaAtiva;
    }

    res.render('empresa/configEmpresa', {
      pageTitle: 'Configurações da Empresa',
      empresas,
      empresaAtiva,
      empresaEdicao,
      estados: ESTADOS,
      modoNovo,
      sucesso: req.query.sucesso || '',
      erro: req.query.erro || ''
    });
  } catch (err) {
    res.status(500).render('empresa/configEmpresa', {
      pageTitle: 'Configurações da Empresa',
      empresas: [],
      empresaAtiva: res.locals.empresa,
      empresaEdicao: res.locals.empresa,
      estados: ESTADOS,
      modoNovo: false,
      sucesso: '',
      erro: `Erro ao carregar dados da empresa: ${err.message}`
    });
  } finally {
    if (conexao) {
      try { await conexao.end(); } catch (_) {}
    }
  }
});

router.post('/', (req, res, next) => {
  const acao = String(req.body?.id || '').trim() ? 'editar' : 'criar';
  return exigirPermissao('empresa', acao)(req, res, next);
}, async (req, res) => {
  const idRaw = String(req.body.id || '').trim();
  const razaoSocial = String(req.body.razaoSocial || '').trim();
  const nomeFantasia = String(req.body.nomeFantasia || '').trim();
  const cnpjInformado = String(req.body.cnpj || '').trim();
  const telefone = String(req.body.telefone || '').trim();
  const email = String(req.body.email || '').trim();
  const cidade = String(req.body.cidade || '').trim();
  const uf = String(req.body.uf || '').trim().toUpperCase().slice(0, 2);
  const ativarAgora = req.body.ativa !== '0';

  let conexao;
  try {
    if (!razaoSocial || !nomeFantasia || !cnpjInformado) {
      throw new Error('Preencha Razão Social, Nome Fantasia e CNPJ.');
    }

    const cnpjLimpo = normalizarCNPJ(cnpjInformado);
    if (!validarCNPJ(cnpjLimpo)) {
      throw new Error('CNPJ inválido. Verifique os dígitos verificadores informados.');
    }

    const cnpjFormatado = formatarCNPJ(cnpjLimpo);

    conexao = await obterConexao();
    const salva = await salvarEmpresa(conexao, {
      id: idRaw ? Number(idRaw) : null,
      razaoSocial,
      nomeFantasia,
      cnpj: cnpjFormatado,
      telefone,
      email,
      cidade,
      uf,
      ativa: ativarAgora
    });

    const msg = encodeURIComponent(`Empresa "${salva.nomeFantasia}" salva no MySQL e sincronizada no .env com sucesso!`);
    return res.redirect(`/empresa?id=${salva.id}&sucesso=${msg}`);
  } catch (err) {
    const msgErro = encodeURIComponent(err.message || 'Erro ao salvar dados da empresa.');
    const destino = idRaw ? `/empresa?id=${encodeURIComponent(idRaw)}&erro=${msgErro}` : `/empresa?novo=1&erro=${msgErro}`;
    return res.redirect(destino);
  } finally {
    if (conexao) {
      try { await conexao.end(); } catch (_) {}
    }
  }
});

router.post('/:id/ativar', exigirPermissao('empresa', 'editar'), async (req, res) => {
  const id = Number(req.params.id);
  let conexao;
  try {
    conexao = await obterConexao();
    const ativada = await ativarEmpresaPorId(conexao, id);
    const msg = encodeURIComponent(`Empresa "${ativada.nomeFantasia}" definida como ativa no MySQL e .env!`);
    return res.redirect(`/empresa?id=${ativada.id}&sucesso=${msg}`);
  } catch (err) {
    const msgErro = encodeURIComponent(err.message || 'Erro ao ativar empresa.');
    return res.redirect(`/empresa?erro=${msgErro}`);
  } finally {
    if (conexao) {
      try { await conexao.end(); } catch (_) {}
    }
  }
});

module.exports = router;
