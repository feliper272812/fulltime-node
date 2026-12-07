/* =========================================================
   ARQUIVO: routes/clientes/index.js

   ROTAS UNIFICADAS DE CLIENTES (/CLIENTES) - PF E PJ VIA DOM + MYSQL ÚNICO

   Tecnologias:
- Node.js
- Express.js
- MySQL2
- EJS (Embedded JavaScript)

   Tema:
- Light
- Dark
- Auto

   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const {
  ESTADOS,
  normalizarDocumento,
  formatarDocumento,
  normalizarCliente,
  dataHoraParaMySQL,
  dataHoraDoMySQL,
  formatarDataBR
} = require('../../private/js/clientes');
const {
  exigirAutenticacao,
  obterConexao,
  idValido,
  escaparCampoCSV
} = require('../../private/js/shared');
const { exigirPermissao } = require('../../middlewares/permissoesMiddleware');

const router = express.Router();

function linhaParaCliente(row) {
  return {
    id: row.id,
    tipo: row.tipo,
    documento: row.documento,
    documentoValido: Boolean(row.documento_valido),
    nomeRazao: row.nome_razao,
    nomeFantasia: row.nome_fantasia || '',
    dataNascimento: row.data_nascimento ? String(row.data_nascimento).slice(0, 10) : '',
    rg: row.rg || '',
    sexo: row.sexo || '',
    ie: row.ie || '',
    dataAbertura: row.data_abertura ? String(row.data_abertura).slice(0, 10) : '',
    porte: row.porte || '',
    regimeTributario: row.regime_tributario || '',
    nomeResponsavel: row.nome_responsavel || '',
    cargo: row.cargo || '',
    telefone: row.telefone || '',
    celular: row.celular || '',
    email: row.email || '',
    cep: row.cep || '',
    rua: row.rua || '',
    numero: row.numero || '',
    bairro: row.bairro || '',
    cidade: row.cidade || '',
    estado: row.estado || '',
    observacoes: row.observacoes || '',
    dataCadastro: dataHoraDoMySQL(row.data_cadastro),
    dataAlteracao: dataHoraDoMySQL(row.data_alteracao)
  };
}

async function listarClientes(conn, busca, tipoFiltro) {
  const condicoes = [];
  const params = [];

  if (tipoFiltro === 'PF' || tipoFiltro === 'PJ') {
    condicoes.push('tipo = ?');
    params.push(tipoFiltro);
  }

  const termo = String(busca || '').trim();
  if (termo) {
    const like = `%${termo}%`;
    const docLimpo = normalizarDocumento(termo);
    condicoes.push(`(
      nome_razao LIKE ? OR nome_fantasia LIKE ? OR documento LIKE ? OR
      email LIKE ? OR cidade LIKE ? OR rua LIKE ?
    )`);
    params.push(like, like, docLimpo ? `%${docLimpo}%` : like, like, like, like);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
  const [rows] = await conn.query(
    `SELECT * FROM clientes ${where} ORDER BY nome_razao ASC, id DESC`,
    params
  );
  return rows.map(linhaParaCliente);
}

router.get(['/clientes-pf', '/clientes-pj'], exigirAutenticacao, (req, res) => res.redirect('/clientes'));
router.get(['/clientes-pf/novo', '/clientes-pj/novo'], exigirAutenticacao, (req, res) => res.redirect('/clientes/novo'));

router.get('/clientes', exigirAutenticacao, exigirPermissao('clientes', 'visualizar'), async (req, res, next) => {
  let conn;
  try {
    conn = await obterConexao();
    const busca = String(req.query.q || '').trim();
    const tipoFiltro = ['PF', 'PJ'].includes(String(req.query.tipo || '').toUpperCase())
      ? String(req.query.tipo).toUpperCase()
      : '';
    const clientes = await listarClientes(conn, busca, tipoFiltro);
    res.render('clientes/TabClientes', {
      clientes,
      busca,
      tipoFiltro,
      mensagem: String(req.query.msg || ''),
      formatarDocumento,
      formatarDataBR
    });
  } catch (err) {
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.get('/clientes/exportar.csv', exigirAutenticacao, exigirPermissao('clientes', 'exportar'), async (req, res, next) => {
  let conn;
  try {
    conn = await obterConexao();
    const busca = String(req.query.q || '').trim();
    const tipoFiltro = ['PF', 'PJ'].includes(String(req.query.tipo || '').toUpperCase())
      ? String(req.query.tipo).toUpperCase()
      : '';
    const clientes = await listarClientes(conn, busca, tipoFiltro);
    const cabecalho = ['ID', 'Tipo', 'Documento', 'Nome/Razao Social', 'Nome Fantasia', 'Telefone', 'Celular', 'Email', 'Cidade', 'UF'];
    const linhas = [cabecalho.map(escaparCampoCSV).join(';')];
    clientes.forEach(c => {
      linhas.push([
        c.id, c.tipo, formatarDocumento(c.documento), c.nomeRazao,
        c.nomeFantasia, c.telefone, c.celular, c.email, c.cidade, c.estado
      ].map(escaparCampoCSV).join(';'));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="clientes.csv"');
    res.send('\uFEFF' + linhas.join('\r\n'));
  } catch (err) {
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.get('/api/clientes/buscar', exigirAutenticacao, exigirPermissao('clientes', 'visualizar'), async (req, res, next) => {
  let conn;
  try {
    conn = await obterConexao();
    const termo = String(req.query.q || '').trim();
    const clientes = await listarClientes(conn, termo, '');
    res.json({
      clientes: clientes.slice(0, 20).map(c => ({
        id: c.id,
        tipo: c.tipo,
        documento: c.documento,
        documentoFormatado: formatarDocumento(c.documento),
        nomeRazao: c.nomeRazao,
        nomeFantasia: c.nomeFantasia,
        telefone: c.telefone,
        celular: c.celular,
        email: c.email,
        cidade: c.cidade,
        estado: c.estado
      }))
    });
  } catch (err) {
    next(err);
  } finally {
    if (conn) conn.release();
  }
});
router.get('/clientes/novo', exigirAutenticacao, exigirPermissao('clientes', 'criar'), (req, res) => {
  const tipoQuery = String(req.query.tipo || '').toUpperCase();
  const tipo = tipoQuery === 'PJ' ? 'PJ' : 'PF';
  const q = String(req.query.q || '').trim();
  const docLimpo = normalizarDocumento(q);
  const pareceDoc = /^\d{3,}$/.test(docLimpo) || (/^[A-Z0-9]{4,}$/.test(docLimpo) && /\d/.test(docLimpo));

  res.render('clientes/cadClientes', {
    cliente: {
      tipo,
      documento: pareceDoc ? formatarDocumento(docLimpo) : '',
      nomeRazao: pareceDoc ? '' : q,
      documentoValido: true
    },
    estados: ESTADOS,
    busca: '',
    mensagem: ''
  });
});

router.post('/clientes', exigirAutenticacao, exigirPermissao('clientes', 'criar'), async (req, res, next) => {
  let conn;
  try {
    const cliente = normalizarCliente(req.body);
    conn = await obterConexao();
    const agoraSQL = dataHoraParaMySQL(cliente.dataCadastro);

    await conn.query(
      `INSERT INTO clientes (
        tipo, documento, documento_valido, nome_razao, nome_fantasia,
        data_nascimento, rg, sexo, ie, data_abertura, porte, regime_tributario,
        nome_responsavel, cargo, telefone, celular, email, cep, rua, numero,
        bairro, cidade, estado, observacoes, data_cadastro, data_alteracao
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cliente.tipo, cliente.documento, cliente.documentoValido ? 1 : 0, cliente.nomeRazao,
        cliente.nomeFantasia || null, cliente.dataNascimento, cliente.rg || null, cliente.sexo || null,
        cliente.ie || null, cliente.dataAbertura, cliente.porte || null, cliente.regimeTributario || null,
        cliente.nomeResponsavel || null, cliente.cargo || null, cliente.telefone || null,
        cliente.celular || null, cliente.email || null, cliente.cep || null, cliente.rua || null,
        cliente.numero || null, cliente.bairro || null, cliente.cidade || null, cliente.estado || null,
        cliente.observacoes || null, agoraSQL, agoraSQL
      ]
    );
    res.redirect('/clientes?msg=' + encodeURIComponent('Cliente cadastrado com sucesso!'));
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(400).render('clientes/cadClientes', {
        cliente: req.body,
        estados: ESTADOS,
        busca: '',
        mensagem: 'Já existe um cliente cadastrado com este CPF/CNPJ.'
      });
    }
    if (err && err.message && !err.code) {
      return res.status(400).render('clientes/cadClientes', {
        cliente: req.body,
        estados: ESTADOS,
        busca: '',
        mensagem: err.message
      });
    }
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.get('/clientes/:id/editar', exigirAutenticacao, exigirPermissao('clientes', 'visualizar'), async (req, res, next) => {
  if (!idValido(req.params.id)) return res.status(400).send('ID inválido.');
  let conn;
  try {
    conn = await obterConexao();
    const [rows] = await conn.query('SELECT * FROM clientes WHERE id = ?', [Number(req.params.id)]);
    if (!rows.length) return res.status(404).send('Cliente não encontrado.');
    const cliente = linhaParaCliente(rows[0]);
    cliente.documento = formatarDocumento(cliente.documento);
    res.render('clientes/cadClientes', {
      cliente,
      estados: ESTADOS,
      busca: '',
      mensagem: ''
    });
  } catch (err) {
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.post('/clientes/:id', exigirAutenticacao, exigirPermissao('clientes', 'editar'), async (req, res, next) => {
  if (!idValido(req.params.id)) return res.status(400).send('ID inválido.');
  const id = Number(req.params.id);
  let conn;
  try {
    conn = await obterConexao();
    const [atuais] = await conn.query('SELECT * FROM clientes WHERE id = ?', [id]);
    if (!atuais.length) return res.status(404).send('Cliente não encontrado.');
    const atual = linhaParaCliente(atuais[0]);

    const cliente = normalizarCliente(req.body, {
      documentoLegadoPermitido: atual.documentoValido === false ? atual.documento : ''
    });
    const documentoValido = normalizarDocumento(cliente.documento) === normalizarDocumento(atual.documento)
      ? (atual.documentoValido && cliente.documentoValido)
      : cliente.documentoValido;

    await conn.query(
      `UPDATE clientes SET
        tipo = ?, documento = ?, documento_valido = ?, nome_razao = ?, nome_fantasia = ?,
        data_nascimento = ?, rg = ?, sexo = ?, ie = ?, data_abertura = ?, porte = ?,
        regime_tributario = ?, nome_responsavel = ?, cargo = ?, telefone = ?, celular = ?,
        email = ?, cep = ?, rua = ?, numero = ?, bairro = ?, cidade = ?, estado = ?,
        observacoes = ?, data_alteracao = ?
      WHERE id = ?`,
      [
        cliente.tipo, cliente.documento, documentoValido ? 1 : 0, cliente.nomeRazao,
        cliente.nomeFantasia || null, cliente.dataNascimento, cliente.rg || null, cliente.sexo || null,
        cliente.ie || null, cliente.dataAbertura, cliente.porte || null, cliente.regimeTributario || null,
        cliente.nomeResponsavel || null, cliente.cargo || null, cliente.telefone || null,
        cliente.celular || null, cliente.email || null, cliente.cep || null, cliente.rua || null,
        cliente.numero || null, cliente.bairro || null, cliente.cidade || null, cliente.estado || null,
        cliente.observacoes || null, dataHoraParaMySQL(new Date().toISOString()), id
      ]
    );
    res.redirect('/clientes?msg=' + encodeURIComponent('Cliente atualizado com sucesso!'));
  } catch (err) {
    if (err && (err.code === 'ER_DUP_ENTRY' || (err.message && !err.code))) {
      return res.status(400).render('clientes/cadClientes', {
        cliente: { ...req.body, id },
        estados: ESTADOS,
        busca: '',
        mensagem: err.code === 'ER_DUP_ENTRY' ? 'Já existe outro cliente com este CPF/CNPJ.' : err.message
      });
    }
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.post('/clientes/:id/excluir', exigirAutenticacao, exigirPermissao('clientes', 'excluir'), async (req, res, next) => {
  if (!idValido(req.params.id)) return res.status(400).send('ID inválido.');
  let conn;
  try {
    conn = await obterConexao();
    await conn.query('DELETE FROM clientes WHERE id = ?', [Number(req.params.id)]);
    res.redirect('/clientes?msg=' + encodeURIComponent('Cliente excluído com sucesso!'));
  } catch (err) {
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
