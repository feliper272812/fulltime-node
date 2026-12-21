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
   ARQUIVO: routes/produtos.js

   ROTAS DE CRUD, EXPORTAÇÃO CSV E API DE PRODUTOS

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
const path = require('path');
const {
  normalizarProduto,
} = require('../private/js/produtos-utils');
const {
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  obterConexao,
  idValido,
  escaparCampoCSV,
  filtrarComContadores,
  paginarRegistros,
  dataHoraParaMySQL: dataHoraProdutoParaMySQL,
  dataHoraDoMySQL: dataHoraProdutoDoMySQL,
  formatarDataBR: formatarDataBRProduto
} = _sharedCore;
const { exigirPermissao } = _permCore;

const { PRODUTOS_UI_SCHEMA } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'produtos-schema')) : require('fulltime-core/private/js/produtos-schema');
const { compilarUiSchema, formatarValorUi } = _fsCore.existsSync(_coreDir) ? require(_pathCore.join(_coreDir, 'private', 'js', 'ui-schema-engine')) : require('fulltime-core/private/js/ui-schema-engine');
const SCHEMA_PRODUTOS = compilarUiSchema(PRODUTOS_UI_SCHEMA);
const router = express.Router();

const COLUNAS_PRODUTO_SEM_IMAGEM = `
  id, codigo, codigo_barras, sku, nome, marca, categoria, unidade, ncm, cest,
  preco_custo, preco_venda, estoque, estoque_minimo, status, descricao,
  imagem_nome, local_imagem, nome_arquivo_imagem, data_cadastro, data_alteracao
`;

function produtoParaView(registro) {
  const nomeArquivoImagem = registro.nome_arquivo_imagem || '';
  const imagemBase64 = registro.imagem_base64 || '';
  const caminhoImagem = /^(https?:|data:|blob:|\/)/i.test(nomeArquivoImagem)
    ? nomeArquivoImagem
    : nomeArquivoImagem
      ? `/images/Produtos/${encodeURIComponent(path.basename(nomeArquivoImagem.replace(/\\/g, '/')))}`
      : '';

  return {
    id: registro.id,
    codigo: registro.codigo || '',
    codigoBarras: registro.codigo_barras || '',
    sku: registro.sku || '',
    nome: registro.nome || '',
    marca: registro.marca || '',
    categoria: registro.categoria || '',
    unidade: registro.unidade || 'UN',
    ncm: registro.ncm || '',
    cest: registro.cest || '',
    precoCusto: registro.preco_custo,
    precoVenda: registro.preco_venda,
    estoque: registro.estoque,
    estoqueMinimo: registro.estoque_minimo,
    status: registro.status || 'Ativo',
    descricao: registro.descricao || '',
    imagemBase64,
    imagemNome: registro.imagem_nome || '',
    local: registro.local_imagem || '/images/Produtos/',
    nomeArquivoImagem,
    imagemSrc: imagemBase64 || caminhoImagem,
    dataCadastro: dataHoraProdutoDoMySQL(registro.data_cadastro),
    dataAlteracao: dataHoraProdutoDoMySQL(registro.data_alteracao)
  };
}

const COLUNAS_BUSCA_PROD = [
  { chave: 'nome', rotulo: 'Nome', padrao: 'texto', val: x => x.nome },
  { chave: 'codigo', rotulo: 'Código / SKU / Barras', padrao: 'documento', val: x => x.codigo + ' ' + x.sku + ' ' + x.codigoBarras },
  { chave: 'marca', rotulo: 'Marca', padrao: 'texto', val: x => x.marca },
  { chave: 'categoria', rotulo: 'Categoria', padrao: 'texto', val: x => x.categoria }
];
async function consultarProdutos(conn, busca = '', incluirImagem = false, rawCampos) {
  const colunas = incluirImagem ? '*' : COLUNAS_PRODUTO_SEM_IMAGEM, filtro = '%' + busca + '%';
  const [registros] = await conn.execute(`SELECT ${colunas} FROM produtos WHERE ? = '' OR nome LIKE ? OR codigo LIKE ? OR codigo_barras LIKE ? OR sku LIKE ? OR marca LIKE ? OR categoria LIKE ? OR CAST(estoque AS CHAR) LIKE ? ORDER BY id DESC`, [busca, filtro, filtro, filtro, filtro, filtro, filtro, filtro]); // audit-ok: whitelist
  return filtrarComContadores(registros.map(produtoParaView), busca, rawCampos, COLUNAS_BUSCA_PROD);
}

async function contarProdutos(conn) {
  const [registros] = await conn.query('SELECT COUNT(*) AS total FROM produtos');
  const regTotal = registros.at(0);
  return regTotal ? (Number(regTotal.total) || 0) : 0;
}

function renderizarFormularioProduto(res, produto, mensagem, status = 200, totalProdutos = 0) {
  const formulario = {
    id: null, codigo: '', codigoBarras: '', sku: '', nome: '', marca: '',
    categoria: '', unidade: 'UN', ncm: '', cest: '', precoCusto: '',
    precoVenda: '', estoque: '', estoqueMinimo: '', status: 'Ativo',
    descricao: '', imagemBase64: '', imagemNome: '', local: '',
    nomeArquivoImagem: '', imagemSrc: '', ...(produto || {})
  };
  if (!formulario.imagemSrc) {
    const nomeArquivoImagem = formulario.nomeArquivoImagem || '';
    const caminhoImagem = /^(https?:|data:|blob:|\/)/i.test(nomeArquivoImagem)
      ? nomeArquivoImagem
      : nomeArquivoImagem
        ? `/images/Produtos/${encodeURIComponent(path.basename(nomeArquivoImagem.replace(/\\/g, '/')))}`
        : '';
    formulario.imagemSrc = formulario.imagemBase64 || caminhoImagem;
  }
  return res.status(status).render('produtos/cadProdutos', {
    uiSchema: SCHEMA_PRODUTOS,
    produto: formulario,
    mensagem: mensagem || '',
  });
}

router.get('/produtos', exigirAutenticacao, exigirPermissao('produtos', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: produtosFiltrados, opcoesCamposBusca, camposSelecionados } = await consultarProdutos(conn, busca, false, req.query.campos);
    const { itens: produtos, paginacao } = paginarRegistros(produtosFiltrados, req.query);
    res.render('produtos/tabProdutos', {
      uiSchema: SCHEMA_PRODUTOS, formatarValorUi,
      produtos, paginacao, opcoesCamposBusca, camposSelecionados,
      busca,
      mensagem: typeof req.query.mensagem === 'string' ? req.query.mensagem : '',
      formatarDataBR: formatarDataBRProduto,
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /produtos');
    res.status(500).send('Não foi possível carregar os produtos.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/produtos/exportar.csv', exigirAutenticacao, exigirPermissao('produtos', 'exportar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: produtos } = await consultarProdutos(conn, busca, false, req.query.campos);
    const cabecalho = [
      'ID', 'Nome', 'Código', 'Código de Barras', 'SKU', 'Marca', 'Categoria',
      'Unidade', 'NCM', 'CEST', 'Preço de Custo', 'Preço de Venda', 'Estoque',
      'Estoque Mínimo', 'Status', 'Descrição', 'Cadastro', 'Alteração'
    ];
    const linhas = [
      cabecalho.map(escaparCampoCSV).join(';'),
      ...produtos.map(produto => [
        produto.id, produto.nome, produto.codigo, produto.codigoBarras, produto.sku,
        produto.marca, produto.categoria, produto.unidade, produto.ncm, produto.cest,
        produto.precoCusto, produto.precoVenda, produto.estoque, produto.estoqueMinimo,
        produto.status, produto.descricao, produto.dataCadastro, produto.dataAlteracao
      ].map(escaparCampoCSV).join(';'))
    ];
    const data = new Date().toISOString().slice(0, 10);
    res.attachment(`produtos_${data}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar produtos');
    res.status(500).send('Não foi possível exportar os produtos.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/produtos/novo', exigirAutenticacao, exigirPermissao('produtos', 'criar'), async (req, res) => {
  let conn;
  try {
    conn = await obterConexao();
    const totalProdutos = await contarProdutos(conn);
    const produto = { codigoBarras: typeof req.query.codigoBarras === 'string' ? req.query.codigoBarras : '' };
    return renderizarFormularioProduto(res, produto, '', 200, totalProdutos);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao abrir cadastro de produto');
    return res.status(500).send('Não foi possível abrir o cadastro de produtos.');
  } finally {
    if (conn) await conn.end();
  }
});
router.get('/produtos/:id/editar', exigirAutenticacao, exigirPermissao('produtos', 'visualizar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de produto inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [registros] = await conn.execute('SELECT * FROM produtos WHERE id = ? LIMIT 1', [id]);
    const registro = registros.at(0);
    if (!registro) return res.status(404).send('Produto não encontrado.');
    const totalProdutos = await contarProdutos(conn);
    return renderizarFormularioProduto(res, produtoParaView(registro), '', 200, totalProdutos);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de produto');
    return res.status(500).send('Não foi possível carregar o produto.');
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/produtos', exigirAutenticacao, exigirPermissao('produtos', 'criar'), async (req, res) => {
  let produto;
  try {
    produto = normalizarProduto(req.body);
  } catch (err) {
    return renderizarFormularioProduto(res, req.body || {}, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    await conn.execute(
      `INSERT INTO produtos (
        codigo, codigo_barras, sku, nome, marca, categoria, unidade, ncm, cest,
        preco_custo, preco_venda, estoque, estoque_minimo, status, descricao,
        imagem_base64, imagem_nome, local_imagem, nome_arquivo_imagem,
        data_cadastro, data_alteracao
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        produto.codigo, produto.codigoBarras || null, produto.sku || null, produto.nome,
        produto.marca || null, produto.categoria || null, produto.unidade,
        produto.ncm || null, produto.cest || null, produto.precoCusto, produto.precoVenda,
        produto.estoque, produto.estoqueMinimo, produto.status, produto.descricao || null,
        produto.imagemBase64 || null, produto.imagemNome || null, produto.local || null,
        produto.nomeArquivoImagem || null, dataHoraProdutoParaMySQL(produto.dataCadastro),
        dataHoraProdutoParaMySQL(new Date().toISOString())
      ]
    );
    return res.redirect('/produtos?mensagem=Produto%20cadastrado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioProduto(res, produto, 'Código, código de barras ou SKU já cadastrado.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao criar produto');
    return renderizarFormularioProduto(res, produto, 'Não foi possível salvar o produto.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/produtos/:id', exigirAutenticacao, exigirPermissao('produtos', 'editar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de produto inválido.');

  let produto;
  try {
    produto = normalizarProduto({ ...req.body, id });
  } catch (err) {
    return renderizarFormularioProduto(res, { ...(req.body || {}), id }, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    const [existentes] = await conn.execute('SELECT id FROM produtos WHERE id = ? LIMIT 1', [id]);
    if (existentes.length === 0) return res.status(404).send('Produto não encontrado.');

    await conn.execute(
      `UPDATE produtos
       SET codigo = ?, codigo_barras = ?, sku = ?, nome = ?, marca = ?, categoria = ?,
           unidade = ?, ncm = ?, cest = ?, preco_custo = ?, preco_venda = ?,
           estoque = ?, estoque_minimo = ?, status = ?, descricao = ?, imagem_base64 = ?,
           imagem_nome = ?, local_imagem = ?, nome_arquivo_imagem = ?, data_alteracao = ?
       WHERE id = ?`,
      [
        produto.codigo, produto.codigoBarras || null, produto.sku || null, produto.nome,
        produto.marca || null, produto.categoria || null, produto.unidade,
        produto.ncm || null, produto.cest || null, produto.precoCusto, produto.precoVenda,
        produto.estoque, produto.estoqueMinimo, produto.status, produto.descricao || null,
        produto.imagemBase64 || null, produto.imagemNome || null, produto.local || null,
        produto.nomeArquivoImagem || null, dataHoraProdutoParaMySQL(new Date().toISOString()), id
      ]
    );
    return res.redirect('/produtos?mensagem=Produto%20atualizado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioProduto(res, { ...produto, id }, 'Código, código de barras ou SKU já cadastrado em outro produto.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao atualizar produto');
    return renderizarFormularioProduto(res, { ...(req.body || {}), id }, 'Não foi possível atualizar o produto.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/produtos/:id/excluir', exigirAutenticacao, exigirPermissao('produtos', 'excluir'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de produto inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [resultado] = await conn.execute('DELETE FROM produtos WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Produto não encontrado.');
    return res.redirect('/produtos?mensagem=Produto%20exclu%C3%ADdo%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir produto');
    return res.status(500).send('Não foi possível excluir o produto.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/api/produtos', exigirAutenticacao, exigirPermissao('produtos', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const { itens: produtos } = await consultarProdutos(conn, busca, true, req.query.campos);
    res.json(produtos);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na API /api/produtos');
    res.status(500).json({ erro: 'Não foi possível carregar os produtos.' });
  } finally {
    if (conn) await conn.end();
  }
});

module.exports = router;