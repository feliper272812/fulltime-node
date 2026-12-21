const _pathCore = require('path');
const _fsCore = require('fs');
const _satRoot = _pathCore.resolve(__dirname, '..');
const _coreDir = _pathCore.resolve(_satRoot, '..', 'fulltime-core');
const _sharedMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'private', 'js', 'shared'))
  : require('fulltime-core/utils/shared');
const _sharedCore = typeof _sharedMod.criarShared === 'function' ? _sharedMod.criarShared(_satRoot) : _sharedMod;
const _permMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'middlewares', 'permissoesMiddleware'))
  : require('fulltime-core/middlewares');
const _permCore = typeof _permMod.criarPermissoesMiddleware === 'function'
  ? _permMod.criarPermissoesMiddleware(_sharedCore.pool)
  : _permMod;
/* =========================================================
   ARQUIVO: routes/orcamentos.js

   ROTAS DE CRUD, EXPORTAÇÃO CSV/JSON E API DE ORÇAMENTOS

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
const { normalizarOrcamento } = require('../private/js/orcamentos-utils');
const { formatarMoeda: formatarMoedaProduto } = require('../private/js/produtos-utils');
const {
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  obterConexao,
  idValido,
  escaparCampoCSV,
  filtrarComContadores,
  paginarRegistros,
  dataHoraParaMySQL: dataHoraOrcamentoParaMySQL,
  dataHoraDoMySQL: dataHoraOrcamentoDoMySQL,
  formatarDataBR: formatarDataBRProduto
} = _sharedCore;
const { exigirPermissao } = _permCore;

const { ORCAMENTOS_UI_SCHEMA } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'orcamentos-schema')) : require('fulltime-core/private/js/orcamentos-schema');
const { compilarUiSchema, formatarValorUi } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'ui-schema-engine')) : require('fulltime-core/private/js/ui-schema-engine');
const SCHEMA_ORC = compilarUiSchema(ORCAMENTOS_UI_SCHEMA);
const router = express.Router();

function orcamentoParaView(registro) {
  return {
    id: registro.id,
    cliente: registro.cliente,
    valorTotal: Number(registro.valor_total),
    qtdItens: Number(registro.qtd_itens || 0),
    dataCadastro: dataHoraOrcamentoDoMySQL(registro.data_cadastro),
    dataAlteracao: dataHoraOrcamentoDoMySQL(registro.data_alteracao)
  };
}

const COLUNAS_BUSCA_ORC = [
  { chave: 'cliente', rotulo: 'Cliente', padrao: 'texto', val: x => x.cliente },
  { chave: 'id', rotulo: 'Nº Orçamento', padrao: 'documento', val: x => String(x.id) }
];
async function consultarOrcamentos(conn, busca = '', rawCampos) {
  const filtro = '%' + busca + '%';
  const [registros] = await conn.execute(`SELECT o.id, o.cliente, o.valor_total, o.data_cadastro, o.data_alteracao, COUNT(i.sequencia) AS qtd_itens FROM orcamentos o LEFT JOIN orcamento_itens i ON i.orcamento_id = o.id WHERE ? = '' OR o.cliente LIKE ? OR CAST(o.id AS CHAR) LIKE ? GROUP BY o.id, o.cliente, o.valor_total, o.data_cadastro, o.data_alteracao ORDER BY o.id DESC`, [busca, filtro, filtro]);
  return filtrarComContadores(registros.map(orcamentoParaView), busca, rawCampos, COLUNAS_BUSCA_ORC);
}

async function consultarOrcamento(conn, id) {
  const [registros] = await conn.execute(
    `SELECT id, cliente, valor_total, data_cadastro, data_alteracao
     FROM orcamentos WHERE id = ? LIMIT 1`,
    [id]
  );
  const registro = registros.at(0);
  if (!registro) return null;

  const [itens] = await conn.execute(
    `SELECT descricao, quantidade, valor_unitario
     FROM orcamento_itens WHERE orcamento_id = ? ORDER BY sequencia`,
    [id]
  );
  return {
    id: registro.id,
    cliente: registro.cliente,
    valorTotal: Number(registro.valor_total),
    dataCadastro: dataHoraOrcamentoDoMySQL(registro.data_cadastro),
    dataAlteracao: dataHoraOrcamentoDoMySQL(registro.data_alteracao),
    itens: itens.map(item => ({
      descricao: item.descricao,
      quantidade: Number(item.quantidade),
      valorUnitario: Number(item.valor_unitario)
    }))
  };
}

async function contarOrcamentos(conn) {
  const [registros] = await conn.query('SELECT COUNT(*) AS total FROM orcamentos');
  const regTotal = registros.at(0);
  return regTotal ? (Number(regTotal.total) || 0) : 0;
}

function renderizarFormularioOrcamento(res, orcamento, mensagem, status = 200, totalOrcamentos = 0) {
  return res.status(status).render('orcamentos/cadOrcamentos', {
    uiSchema: SCHEMA_ORC,
    orcamento: {
      id: null, cliente: '', itens: [], valorTotal: 0,
      dataCadastro: '', dataAlteracao: '', ...(orcamento || {})
    },
    mensagem: mensagem || '',
    totalOrcamentos
  });
}

function responderErroOrcamento(req, res, orcamento, mensagem, status, totalOrcamentos = 0) {
  if (req.accepts('json')) return res.status(status).json({ erro: mensagem });
  return renderizarFormularioOrcamento(res, orcamento, mensagem, status, totalOrcamentos);
}

async function inserirItensOrcamento(conn, id, itens) {
  for (let indice = 0; indice < itens.length; indice++) {
    const item = itens.at(indice);
    await conn.execute(
      `INSERT INTO orcamento_itens (
        orcamento_id, sequencia, descricao, quantidade, valor_unitario, subtotal
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, indice + 1, item.descricao, item.quantidade, item.valorUnitario, item.subtotal]
    );
  }
}

router.get('/orcamentos', exigirAutenticacao, exigirPermissao('orcamentos', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: orcamentosFiltrados, opcoesCamposBusca, camposSelecionados } = await consultarOrcamentos(conn, busca, req.query.campos);
    const { itens: orcamentos, paginacao } = paginarRegistros(orcamentosFiltrados, req.query);
    res.render('orcamentos/tabOrcamentos', {
      uiSchema: SCHEMA_ORC, formatarValorUi,
      orcamentos, paginacao, opcoesCamposBusca, camposSelecionados,
      busca,
      mensagem: typeof req.query.mensagem === 'string' ? req.query.mensagem : '',
      formatarDataBR: formatarDataBRProduto,
      formatarMoeda: formatarMoedaProduto
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /orcamentos');
    res.status(500).send('Não foi possível carregar os orçamentos.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/orcamentos/exportar.json', exigirAutenticacao, exigirPermissao('orcamentos', 'exportar'), async (req, res) => {
  let conn;
  try {
    conn = await obterConexao();
    const [registros] = await conn.query(
      `SELECT id, cliente, valor_total, data_cadastro, data_alteracao
       FROM orcamentos ORDER BY id`
    );
    const [itens] = await conn.query(
      `SELECT orcamento_id, descricao, quantidade, valor_unitario
       FROM orcamento_itens ORDER BY orcamento_id, sequencia`
    );
    const itensPorOrcamento = new Map();
    for (const item of itens) {
      if (!itensPorOrcamento.has(item.orcamento_id)) itensPorOrcamento.set(item.orcamento_id, []);
      itensPorOrcamento.get(item.orcamento_id).push({
        descricao: item.descricao,
        quantidade: Number(item.quantidade),
        valorUnitario: Number(item.valor_unitario)
      });
    }
    const exportacao = registros.map(registro => ({
      id: registro.id,
      cliente: registro.cliente,
      itens: itensPorOrcamento.get(registro.id) || [],
      valorTotal: Number(registro.valor_total),
      dataCadastro: dataHoraOrcamentoDoMySQL(registro.data_cadastro),
      dataAlteracao: dataHoraOrcamentoDoMySQL(registro.data_alteracao)
    }));
    res.attachment(`orcamentos_${new Date().toISOString().slice(0, 10)}.json`);
    res.json(exportacao);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar orçamentos JSON');
    res.status(500).send('Não foi possível exportar os orçamentos.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/orcamentos/exportar.csv', exigirAutenticacao, exigirPermissao('orcamentos', 'exportar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: orcamentos } = await consultarOrcamentos(conn, busca, req.query.campos);
    const cabecalho = ['ID', 'Cliente', 'Quantidade de Itens', 'Valor Total', 'Cadastro', 'Alteração'];
    const linhas = [
      cabecalho.map(escaparCampoCSV).join(';'),
      ...orcamentos.map(orcamento => [
        orcamento.id, orcamento.cliente, orcamento.qtdItens, orcamento.valorTotal,
        orcamento.dataCadastro, orcamento.dataAlteracao
      ].map(escaparCampoCSV).join(';'))
    ];
    res.attachment(`orcamentos_${new Date().toISOString().slice(0, 10)}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar orçamentos CSV');
    res.status(500).send('Não foi possível exportar os orçamentos.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/orcamentos/novo', exigirAutenticacao, exigirPermissao('orcamentos', 'criar'), async (req, res) => {
  let conn;
  try {
    conn = await obterConexao();
    return renderizarFormularioOrcamento(res, null, '', 200, await contarOrcamentos(conn));
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao abrir cadastro de orçamento');
    return res.status(500).send('Não foi possível abrir o cadastro de orçamentos.');
  } finally {
    if (conn) await conn.end();
  }
});
router.get('/orcamentos/:id/editar', exigirAutenticacao, exigirPermissao('orcamentos', 'visualizar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de orçamento inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const orcamento = await consultarOrcamento(conn, id);
    if (!orcamento) return res.status(404).send('Orçamento não encontrado.');
    return renderizarFormularioOrcamento(res, orcamento, '', 200, await contarOrcamentos(conn));
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de orçamento');
    return res.status(500).send('Não foi possível carregar o orçamento.');
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/orcamentos', exigirAutenticacao, exigirPermissao('orcamentos', 'criar'), async (req, res) => {
  let orcamento;
  try {
    orcamento = normalizarOrcamento(req.body);
  } catch (err) {
    return responderErroOrcamento(req, res, req.body || {}, err.message, 400);
  }

  let conn;
  let transacaoIniciada = false;
  try {
    conn = await obterConexao();
    await conn.beginTransaction();
    transacaoIniciada = true;
    const [resultado] = await conn.execute(
      `INSERT INTO orcamentos (cliente, valor_total, data_cadastro, data_alteracao)
       VALUES (?, ?, ?, ?)`,
      [
        orcamento.cliente,
        orcamento.valorTotal,
        dataHoraOrcamentoParaMySQL(orcamento.dataCadastro),
        dataHoraOrcamentoParaMySQL(new Date().toISOString())
      ]
    );
    await inserirItensOrcamento(conn, resultado.insertId, orcamento.itens);
    await conn.commit();
    transacaoIniciada = false;
    const redirect = '/orcamentos?mensagem=Or%C3%A7amento%20cadastrado%20com%20sucesso';
    if (req.accepts('json')) return res.status(201).json({ redirect });
    return res.redirect(redirect);
  } catch (err) {
    if (transacaoIniciada) await conn.rollback();
    req.log.error({ err }, 'Erro MySQL ao criar orçamento');
    return responderErroOrcamento(req, res, orcamento, 'Não foi possível salvar o orçamento.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/orcamentos/:id', exigirAutenticacao, exigirPermissao('orcamentos', 'editar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ erro: 'ID de orçamento inválido.' });

  let conn;
  let transacaoIniciada = false;
  try {
    conn = await obterConexao();
    const [existentes] = await conn.execute(
      'SELECT data_cadastro FROM orcamentos WHERE id = ? LIMIT 1',
      [id]
    );
    const registroExistente = existentes.at(0);
    if (!registroExistente) {
      return responderErroOrcamento(req, res, req.body || {}, 'Orçamento não encontrado.', 404);
    }

    let orcamento;
    try {
      orcamento = normalizarOrcamento({
        ...(req.body || {}),
        id,
        dataCadastro: dataHoraOrcamentoDoMySQL(registroExistente.data_cadastro),
        dataAlteracao: new Date().toISOString()
      });
    } catch (err) {
      return responderErroOrcamento(req, res, { ...(req.body || {}), id }, err.message, 400);
    }

    await conn.beginTransaction();
    transacaoIniciada = true;
    await conn.execute(
      `UPDATE orcamentos SET cliente = ?, valor_total = ?, data_alteracao = ? WHERE id = ?`,
      [
        orcamento.cliente,
        orcamento.valorTotal,
        dataHoraOrcamentoParaMySQL(orcamento.dataAlteracao),
        id
      ]
    );
    await conn.execute('DELETE FROM orcamento_itens WHERE orcamento_id = ?', [id]);
    await inserirItensOrcamento(conn, id, orcamento.itens);
    await conn.commit();
    transacaoIniciada = false;
    const redirect = '/orcamentos?mensagem=Or%C3%A7amento%20atualizado%20com%20sucesso';
    if (req.accepts('json')) return res.json({ redirect });
    return res.redirect(redirect);
  } catch (err) {
    if (transacaoIniciada) await conn.rollback();
    req.log.error({ err }, 'Erro MySQL ao atualizar orçamento');
    return responderErroOrcamento(req, res, req.body || {}, 'Não foi possível atualizar o orçamento.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/orcamentos/:id/excluir', exigirAutenticacao, exigirPermissao('orcamentos', 'excluir'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de orçamento inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [resultado] = await conn.execute('DELETE FROM orcamentos WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Orçamento não encontrado.');
    return res.redirect('/orcamentos?mensagem=Or%C3%A7amento%20exclu%C3%ADdo%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir orçamento');
    return res.status(500).send('Não foi possível excluir o orçamento.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/api/orcamentos', exigirAutenticacao, exigirPermissao('orcamentos', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: orcamentos } = await consultarOrcamentos(conn, busca, req.query.campos);
    res.json(orcamentos);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na API /api/orcamentos');
    res.status(500).json({ erro: 'Não foi possível carregar os orçamentos.' });
  } finally {
    if (conn) await conn.end();
  }
});

module.exports = router;
