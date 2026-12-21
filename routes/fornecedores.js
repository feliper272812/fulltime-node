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
   ARQUIVO: routes/fornecedores.js

   ROTAS DE CRUD E EXPORTAÇÃO CSV DE FORNECEDORES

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
const {
  normalizarFornecedor,
  gerarCNPJFicticio
} = require('../private/js/fornecedores-utils');
const {
  ESTADOS: ESTADOS_BR,
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  obterConexao,
  idValido,
  escaparCampoCSV,
  filtrarComContadores,
  paginarRegistros,
  normalizarCNPJ: normalizarCNPJFornecedor,
  validarCNPJ: validarCNPJFornecedor,
  formatarCNPJ: formatarCNPJFornecedor,
  dataHoraParaMySQL: dataHoraFornecedorParaMySQL,
  dataHoraDoMySQL: dataHoraFornecedorDoMySQL,
  formatarDataBR: formatarDataBRFornecedor
} = _sharedCore;
const { exigirPermissao } = _permCore;

const { FORNECEDORES_UI_SCHEMA } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'fornecedores-schema')) : require('fulltime-core/private/js/fornecedores-schema');
const { compilarUiSchema, formatarValorUi } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'ui-schema-engine')) : require('fulltime-core/private/js/ui-schema-engine');
const SCHEMA_FORN = compilarUiSchema(FORNECEDORES_UI_SCHEMA);
const router = express.Router();

async function inserirFornecedor(conn, fornecedor) {
  const colunas = [
    'razao_social', 'cnpj', 'nome_fantasia', 'ie', 'data_abertura', 'porte',
    'regime_tributario', 'nome_responsavel', 'cargo', 'telefone', 'celular',
    'email', 'cep', 'rua', 'numero', 'bairro', 'cidade', 'estado', 'observacoes',
    'data_cadastro', 'data_alteracao'
  ];
  const valores = [
    fornecedor.razaoSocial, fornecedor.cnpj, fornecedor.nomeFantasia || null,
    fornecedor.ie || null, fornecedor.dataAbertura, fornecedor.porte || null,
    fornecedor.regimeTributario || null, fornecedor.nomeResponsavel || null,
    fornecedor.cargo || null, fornecedor.telefone || null, fornecedor.celular || null,
    fornecedor.email || null, fornecedor.cep || null, fornecedor.rua || null,
    fornecedor.numero || null, fornecedor.bairro || null, fornecedor.cidade || null,
    fornecedor.estado || null, fornecedor.observacoes || null,
    dataHoraFornecedorParaMySQL(fornecedor.dataCadastro),
    dataHoraFornecedorParaMySQL(fornecedor.dataAlteracao)
  ];

  const placeholders = colunas.map(() => '?').join(', ');
  await conn.execute(
    `INSERT INTO fornecedores (${colunas.join(', ')}) VALUES (${placeholders})`,
    valores
  );
}

function fornecedorParaView(registro) {
  return {
    id: registro.id,
    razaoSocial: registro.razao_social,
    cnpj: formatarCNPJFornecedor(registro.cnpj),
    cnpjValido: validarCNPJFornecedor(registro.cnpj),
    nomeFantasia: registro.nome_fantasia || '',
    ie: registro.ie || '',
    dataAbertura: registro.data_abertura ? String(registro.data_abertura).slice(0, 10) : '',
    porte: registro.porte || '',
    regimeTributario: registro.regime_tributario || '',
    nomeResponsavel: registro.nome_responsavel || '',
    cargo: registro.cargo || '',
    telefone: registro.telefone || '',
    celular: registro.celular || '',
    email: registro.email || '',
    cep: registro.cep || '',
    rua: registro.rua || '',
    numero: registro.numero || '',
    bairro: registro.bairro || '',
    cidade: registro.cidade || '',
    estado: registro.estado || '',
    observacoes: registro.observacoes || '',
    dataCadastro: dataHoraFornecedorDoMySQL(registro.data_cadastro),
    dataAlteracao: dataHoraFornecedorDoMySQL(registro.data_alteracao)
  };
}

const COLUNAS_BUSCA_FORN = [
  { chave: 'razao_social', rotulo: 'Razão Social', padrao: 'texto', val: x => x.razaoSocial },
  { chave: 'nome_fantasia', rotulo: 'Nome Fantasia', padrao: 'texto', val: x => x.nomeFantasia },
  { chave: 'cnpj', rotulo: 'CNPJ', padrao: 'documento', val: x => x.cnpj },
  { chave: 'email', rotulo: 'E-mail', padrao: 'email', val: x => x.email },
  { chave: 'rua', rotulo: 'Rua / Endereço', padrao: 'endereco', val: x => x.rua }
];
async function consultarFornecedores(conn, busca, rawCampos) {
  const filtro = '%' + busca + '%', cnpjBusca = normalizarCNPJFornecedor(busca) || busca;
  const [registros] = await conn.execute(`SELECT * FROM fornecedores WHERE razao_social LIKE ? OR cnpj LIKE ? OR nome_fantasia LIKE ? OR email LIKE ? OR rua LIKE ? OR DATE_FORMAT(data_abertura, '%d/%m/%Y') LIKE ? ORDER BY id DESC`, [filtro, '%' + cnpjBusca + '%', filtro, filtro, filtro, filtro]);
  return filtrarComContadores(registros.map(fornecedorParaView), busca, rawCampos, COLUNAS_BUSCA_FORN);
}

function renderizarFormularioFornecedor(res, fornecedor, mensagem, status = 200) {
  const cnpj = typeof fornecedor.cnpj === 'string' ? fornecedor.cnpj : '';
  return res.status(status).render('fornecedores/cadFornecedores', {
    uiSchema: SCHEMA_FORN,
    fornecedor: {
      ...fornecedor,
      cnpjValido: typeof fornecedor.cnpjValido === 'boolean'
        ? fornecedor.cnpjValido
        : validarCNPJFornecedor(cnpj),
      cnpj: formatarCNPJFornecedor(cnpj)
    },
    busca: '',
    mensagem,
    estados: ESTADOS_BR
  });
}

router.get('/', exigirAutenticacao, exigirPermissao('fornecedores', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const {
      itens: fornecedores,
      camposSelecionados,
      opcoesCamposBusca
    } = await consultarFornecedores(conn, busca, req.query.campos);
    const { itens: fornecedoresPaginados, paginacao } = paginarRegistros(fornecedores, req.query);
    const mensagem = typeof req.query.mensagem === 'string' ? req.query.mensagem : '';
    res.render('fornecedores/tabFornecedores', {
      uiSchema: SCHEMA_FORN, formatarValorUi,
      fornecedores: fornecedoresPaginados, paginacao,
      busca,
      mensagem,
      camposSelecionados,
      opcoesCamposBusca,
      formatarDataBR: formatarDataBRFornecedor
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /fornecedores');
    res.status(500).send('Não foi possível carregar os fornecedores.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/exportar.csv', exigirAutenticacao, exigirPermissao('fornecedores', 'exportar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: fornecedores } = await consultarFornecedores(conn, busca, req.query.campos);
    const { itens: fornecedoresPaginados, paginacao } = paginarRegistros(fornecedores, req.query);
    const cabecalho = [
      'ID', 'Razão Social', 'CNPJ', 'Nome Fantasia', 'Inscrição Estadual',
      'Data de Abertura', 'Porte', 'Regime Tributário', 'Responsável', 'Cargo',
      'Telefone', 'Celular', 'Email', 'CEP', 'Rua', 'Número', 'Bairro', 'Cidade',
      'Estado', 'Observações', 'Cadastro', 'Alteração'
    ];
    const linhas = [
      cabecalho.map(escaparCampoCSV).join(';'),
      ...fornecedores.map(fornecedor => [
        fornecedor.id, fornecedor.razaoSocial, fornecedor.cnpj, fornecedor.nomeFantasia,
        fornecedor.ie, fornecedor.dataAbertura, fornecedor.porte,
        fornecedor.regimeTributario, fornecedor.nomeResponsavel, fornecedor.cargo,
        fornecedor.telefone, fornecedor.celular, fornecedor.email, fornecedor.cep,
        fornecedor.rua, fornecedor.numero, fornecedor.bairro, fornecedor.cidade,
        fornecedor.estado, fornecedor.observacoes, fornecedor.dataCadastro,
        fornecedor.dataAlteracao
      ].map(escaparCampoCSV).join(';'))
    ];
    const data = new Date().toISOString().slice(0, 10);
    res.attachment(`fornecedores_${data}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar fornecedores');
    res.status(500).send('Não foi possível exportar os fornecedores.');
  } finally {
    if (conn) await conn.end();
  }
});
router.get('/novo', exigirAutenticacao, exigirPermissao('fornecedores', 'criar'), (req, res) => {
  renderizarFormularioFornecedor(res, {
    id: null, razaoSocial: '', cnpj: '', cnpjValido: true, nomeFantasia: '',
    ie: '', dataAbertura: '', porte: '', regimeTributario: '',
    nomeResponsavel: '', cargo: '', telefone: '', celular: '', email: '',
    cep: '', rua: '', numero: '', bairro: '', cidade: '', estado: '',
    observacoes: ''
  }, '');
});

router.get('/:id/editar', exigirAutenticacao, exigirPermissao('fornecedores', 'visualizar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de fornecedor inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [registros] = await conn.execute(
      'SELECT * FROM fornecedores WHERE id = ? LIMIT 1',
      [id]
    );
    const registro = registros.at(0);
    if (!registro) return res.status(404).send('Fornecedor não encontrado.');
    renderizarFormularioFornecedor(res, fornecedorParaView(registro), '');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de fornecedor');
    res.status(500).send('Não foi possível carregar o fornecedor.');
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/', exigirAutenticacao, exigirPermissao('fornecedores', 'criar'), async (req, res) => {
  let fornecedor;
  try {
    fornecedor = normalizarFornecedor(req.body);
  } catch (err) {
    return renderizarFormularioFornecedor(res, req.body || {}, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    await inserirFornecedor(conn, fornecedor);
    return res.redirect('/fornecedores?mensagem=Fornecedor%20cadastrado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioFornecedor(res, fornecedor, 'Já existe um fornecedor cadastrado com esse CNPJ.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao criar fornecedor');
    return renderizarFormularioFornecedor(res, fornecedor, 'Não foi possível salvar o fornecedor.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id', exigirAutenticacao, exigirPermissao('fornecedores', 'editar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de fornecedor inválido.');

  let fornecedor;
  try {
    fornecedor = normalizarFornecedor(req.body);
  } catch (err) {
    return renderizarFormularioFornecedor(res, { ...(req.body || {}), id }, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    const [existentes] = await conn.execute(
      'SELECT id FROM fornecedores WHERE id = ? LIMIT 1',
      [id]
    );
    if (existentes.length === 0) return res.status(404).send('Fornecedor não encontrado.');

    await conn.execute(
      `UPDATE fornecedores
       SET razao_social = ?, cnpj = ?, nome_fantasia = ?, ie = ?, data_abertura = ?,
           porte = ?, regime_tributario = ?, nome_responsavel = ?, cargo = ?,
           telefone = ?, celular = ?, email = ?, cep = ?, rua = ?, numero = ?,
           bairro = ?, cidade = ?, estado = ?, observacoes = ?, data_alteracao = ?
       WHERE id = ?`,
      [
        fornecedor.razaoSocial, fornecedor.cnpj, fornecedor.nomeFantasia || null,
        fornecedor.ie || null, fornecedor.dataAbertura, fornecedor.porte || null,
        fornecedor.regimeTributario || null, fornecedor.nomeResponsavel || null,
        fornecedor.cargo || null, fornecedor.telefone || null, fornecedor.celular || null,
        fornecedor.email || null, fornecedor.cep || null, fornecedor.rua || null,
        fornecedor.numero || null, fornecedor.bairro || null, fornecedor.cidade || null,
        fornecedor.estado || null, fornecedor.observacoes || null,
        dataHoraFornecedorParaMySQL(new Date().toISOString()), id
      ]
    );
    return res.redirect('/fornecedores?mensagem=Fornecedor%20atualizado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioFornecedor(res, { ...fornecedor, id }, 'Já existe outro fornecedor cadastrado com esse CNPJ.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao atualizar fornecedor');
    return renderizarFormularioFornecedor(res, { ...(req.body || {}), id }, 'Não foi possível atualizar o fornecedor.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id/excluir', exigirAutenticacao, exigirPermissao('fornecedores', 'excluir'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de fornecedor inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [resultado] = await conn.execute('DELETE FROM fornecedores WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Fornecedor não encontrado.');
    return res.redirect('/fornecedores?mensagem=Fornecedor%20exclu%C3%ADdo%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir fornecedor');
    return res.status(500).send('Não foi possível excluir o fornecedor.');
  } finally {
    if (conn) await conn.end();
  }
});

module.exports = router;
