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
   ARQUIVO: routes/ordens-servico.js

   ROTAS DE CRUD E EXPORTAÇÃO CSV DE ORDENS DE SERVIÇO (/OS)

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
const { formatarMoeda: formatarMoedaProduto } = require('../private/js/produtos-utils');
const {
  STATUS_ORDENS_SERVICO,
  PRIORIDADES_ORDENS_SERVICO,
  normalizarOrdemServico
} = require('../private/js/ordens-servico-utils');
const {
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  obterConexao,
  idValido,
  escaparCampoCSV,
  filtrarComContadores,
  paginarRegistros,
  formatarDataBR,
  dataHoraParaMySQL: dataHoraOrdemServicoParaMySQL
} = _sharedCore;
const { exigirPermissao } = _permCore;

const { ORDENS_SERVICO_UI_SCHEMA } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'ordens-servico-schema')) : require('fulltime-core/private/js/ordens-servico-schema');
const { compilarUiSchema, formatarValorUi } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'ui-schema-engine')) : require('fulltime-core/private/js/ui-schema-engine');
const SCHEMA_OS = compilarUiSchema(ORDENS_SERVICO_UI_SCHEMA);
const router = express.Router();

function ordemServicoParaView(registro) {
  return {
    id: registro.id,
    dataAbertura: (registro.data_abertura instanceof Date ? registro.data_abertura.toISOString() : String(registro.data_abertura || '')).slice(0, 10),
    status: registro.status,
    prioridade: registro.prioridade,
    cliente: registro.cliente_nome,
    telefone: registro.cliente_telefone || '',
    equipamento: registro.equipamento || '',
    marca: registro.marca || '',
    modelo: registro.modelo || '',
    numeroSerie: registro.numero_serie || '',
    acessorios: registro.acessorios || '',
    relatoProblema: registro.relato_problema || '',
    servicoExecutado: registro.servico_executado || '',
    maoDeObra: Number(registro.mao_de_obra),
    pecas: Number(registro.pecas),
    desconto: Number(registro.desconto),
    valorTotal: Number(registro.valor_total),
    observacoes: registro.observacoes || ''
  };
}

const COLUNAS_BUSCA_OS = [
  { chave: 'cliente', rotulo: 'Cliente', padrao: 'texto', val: x => x.cliente },
  { chave: 'id', rotulo: 'Nº OS', padrao: 'documento', val: x => String(x.id).padStart(6, '0') + ' ' + x.id },
  { chave: 'equipamento', rotulo: 'Equipamento / Marca / Modelo', padrao: 'texto', val: x => x.equipamento + ' ' + x.marca + ' ' + x.modelo },
  { chave: 'status', rotulo: 'Status', padrao: 'texto', val: x => x.status }
];
async function consultarOrdensServico(conn, busca = '', rawCampos) {
  const filtro = '%' + busca + '%';
  const [registros] = await conn.execute(`SELECT id, data_abertura, status, prioridade, cliente_nome, cliente_telefone, equipamento, marca, modelo, numero_serie, acessorios, relato_problema, servico_executado, mao_de_obra, pecas, desconto, valor_total, observacoes FROM ordens_servico WHERE ? = '' OR LPAD(CAST(id AS CHAR), 6, '0') LIKE ? OR cliente_nome LIKE ? OR equipamento LIKE ? OR marca LIKE ? OR modelo LIKE ? OR status LIKE ? ORDER BY id DESC`, [busca, filtro, filtro, filtro, filtro, filtro, filtro]);
  return filtrarComContadores(registros.map(ordemServicoParaView), busca, rawCampos, COLUNAS_BUSCA_OS);
}

async function consultarOrdemServico(conn, id) {
  const [registros] = await conn.execute(
    'SELECT * FROM ordens_servico WHERE id = ? LIMIT 1',
    [id]
  );
  const registro = registros.at(0);
  return registro ? ordemServicoParaView(registro) : null;
}

async function contarOrdensServico(conn) {
  const [registros] = await conn.query('SELECT COUNT(*) AS total FROM ordens_servico');
  const regTotal = registros.at(0);
  return regTotal ? (Number(regTotal.total) || 0) : 0;
}

function renderizarFormularioOrdemServico(res, ordem, mensagem, status = 200, totalOrdens = 0) {
  return res.status(status).render('ordens-servico/cadOrdemServico', {
    uiSchema: SCHEMA_OS,
    ordem: {
      id: null, dataAbertura: new Date().toISOString().slice(0, 10),
      status: 'Aberta', prioridade: 'Média', cliente: '', telefone: '',
      equipamento: '', marca: '', modelo: '', numeroSerie: '', acessorios: '',
      relatoProblema: '', servicoExecutado: '', maoDeObra: 0, pecas: 0,
      desconto: 0, valorTotal: 0, observacoes: '', ...(ordem || {})
    },
    mensagem: mensagem || '',
    totalOrdens,
    statusOrdens: STATUS_ORDENS_SERVICO,
    prioridades: PRIORIDADES_ORDENS_SERVICO
  });
}

function valoresOrdemServico(ordem) {
  return [
    ordem.dataAbertura, ordem.status, ordem.prioridade, ordem.cliente,
    ordem.telefone || null, ordem.equipamento || null, ordem.marca || null,
    ordem.modelo || null, ordem.numeroSerie || null, ordem.acessorios || null,
    ordem.relatoProblema, ordem.servicoExecutado || null, ordem.maoDeObra,
    ordem.pecas, ordem.desconto, ordem.valorTotal, ordem.observacoes || null
  ];
}

router.get('/', exigirAutenticacao, exigirPermissao('ordens_servico', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: ordensFiltradas, opcoesCamposBusca, camposSelecionados } = await consultarOrdensServico(conn, busca, req.query.campos);
    const { itens: ordens, paginacao } = paginarRegistros(ordensFiltradas, req.query);
    res.render('ordens-servico/tabOrdensServico', {
      uiSchema: SCHEMA_OS, formatarValorUi,
      ordens, paginacao, opcoesCamposBusca, camposSelecionados,
      busca,
      mensagem: typeof req.query.mensagem === 'string' ? req.query.mensagem : '',
      formatarDataBR,
      formatarMoeda: formatarMoedaProduto
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /os');
    res.status(500).send('Não foi possível carregar as ordens de serviço.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/exportar.csv', exigirAutenticacao, exigirPermissao('ordens_servico', 'exportar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: ordens } = await consultarOrdensServico(conn, busca, req.query.campos);
    const cabecalho = [
      'Número da OS', 'Data de Abertura', 'Status', 'Prioridade', 'Cliente',
      'Telefone', 'Equipamento', 'Marca', 'Modelo', 'Número de Série',
      'Acessórios', 'Relato do Problema', 'Serviço Executado', 'Mão de Obra',
      'Peças', 'Desconto', 'Valor Total', 'Observações'
    ];
    const linhas = [
      cabecalho.map(escaparCampoCSV).join(';'),
      ...ordens.map(ordem => [
        String(ordem.id).padStart(6, '0'), ordem.dataAbertura, ordem.status,
        ordem.prioridade, ordem.cliente, ordem.telefone, ordem.equipamento,
        ordem.marca, ordem.modelo, ordem.numeroSerie, ordem.acessorios,
        ordem.relatoProblema, ordem.servicoExecutado, ordem.maoDeObra,
        ordem.pecas, ordem.desconto, ordem.valorTotal, ordem.observacoes
      ].map(escaparCampoCSV).join(';'))
    ];
    res.attachment(`ordens_servico_${new Date().toISOString().slice(0, 10)}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar ordens de serviço');
    res.status(500).send('Não foi possível exportar as ordens de serviço.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/novo', exigirAutenticacao, exigirPermissao('ordens_servico', 'criar'), async (req, res) => {
  let conn;
  try {
    conn = await obterConexao();
    return renderizarFormularioOrdemServico(res, null, '', 200, await contarOrdensServico(conn));
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao abrir cadastro de ordem de serviço');
    return res.status(500).send('Não foi possível abrir o cadastro de ordens de serviço.');
  } finally {
    if (conn) await conn.end();
  }
});
router.get('/:id/editar', exigirAutenticacao, exigirPermissao('ordens_servico', 'visualizar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('Número de ordem de serviço inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const ordem = await consultarOrdemServico(conn, id);
    if (!ordem) return res.status(404).send('Ordem de serviço não encontrada.');
    return renderizarFormularioOrdemServico(res, ordem, '', 200, await contarOrdensServico(conn));
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar ordem de serviço');
    return res.status(500).send('Não foi possível carregar a ordem de serviço.');
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/', exigirAutenticacao, exigirPermissao('ordens_servico', 'criar'), async (req, res) => {
  let ordem;
  try {
    ordem = normalizarOrdemServico(req.body);
  } catch (err) {
    return renderizarFormularioOrdemServico(res, req.body || {}, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    const agora = dataHoraOrdemServicoParaMySQL(new Date().toISOString());
    await conn.execute(
      `INSERT INTO ordens_servico (
        data_abertura, status, prioridade, cliente_nome, cliente_telefone,
        equipamento, marca, modelo, numero_serie, acessorios, relato_problema,
        servico_executado, mao_de_obra, pecas, desconto, valor_total,
        observacoes, data_cadastro, data_alteracao
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...valoresOrdemServico(ordem), agora, agora]
    );
    return res.redirect('/os?mensagem=Ordem%20de%20servi%C3%A7o%20cadastrada%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao criar ordem de serviço');
    return renderizarFormularioOrdemServico(res, ordem, 'Não foi possível salvar a ordem de serviço.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id', exigirAutenticacao, exigirPermissao('ordens_servico', 'editar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('Número de ordem de serviço inválido.');

  let ordem;
  try {
    ordem = normalizarOrdemServico(req.body);
  } catch (err) {
    return renderizarFormularioOrdemServico(res, { ...(req.body || {}), id }, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    const agora = dataHoraOrdemServicoParaMySQL(new Date().toISOString());
    const [resultado] = await conn.execute(
      `UPDATE ordens_servico SET
        data_abertura = ?, status = ?, prioridade = ?, cliente_nome = ?,
        cliente_telefone = ?, equipamento = ?, marca = ?, modelo = ?,
        numero_serie = ?, acessorios = ?, relato_problema = ?,
        servico_executado = ?, mao_de_obra = ?, pecas = ?, desconto = ?,
        valor_total = ?, observacoes = ?, data_alteracao = ?
       WHERE id = ?`,
      [...valoresOrdemServico(ordem), agora, id]
    );
    if (resultado.affectedRows === 0) {
      const [existentes] = await conn.execute('SELECT id FROM ordens_servico WHERE id = ? LIMIT 1', [id]);
      if (existentes.length === 0) return res.status(404).send('Ordem de serviço não encontrada.');
    }
    return res.redirect('/os?mensagem=Ordem%20de%20servi%C3%A7o%20atualizada%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao atualizar ordem de serviço');
    return renderizarFormularioOrdemServico(res, { ...ordem, id }, 'Não foi possível atualizar a ordem de serviço.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id/excluir', exigirAutenticacao, exigirPermissao('ordens_servico', 'excluir'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('Número de ordem de serviço inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [resultado] = await conn.execute('DELETE FROM ordens_servico WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Ordem de serviço não encontrada.');
    return res.redirect('/os?mensagem=Ordem%20de%20servi%C3%A7o%20exclu%C3%ADda%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir ordem de serviço');
    return res.status(500).send('Não foi possível excluir a ordem de serviço.');
  } finally {
    if (conn) await conn.end();
  }
});

module.exports = router;
