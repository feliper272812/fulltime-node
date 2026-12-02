/* =========================================================
   ARQUIVO: routes/clientes/pf.js
   Rotas de Clientes Pessoa Física (/clientes-pf)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const {
  normalizarClientePF,
  formatarCPF,
  dataHoraParaMySQL,
  dataHoraDoMySQL,
  formatarDataBR
} = require('../../private/js/clientes-pf-utils');
const {
  exigirAutenticacao,
  exigirPerfil,
  obterConexao,
  idValido,
  escaparCampoCSV
} = require('../../private/js/shared');

const router = express.Router();

const ESTADOS_BR = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO'
];


// =========================================================================
// CLIENTES PESSOA FÍSICA (/clientes-pf)
// =========================================================================

async function inserirClientePF(conn, cliente) {
  const colunas = [
    'nome_completo', 'cpf', 'data_nascimento', 'rg', 'sexo', 'telefone', 'celular',
    'email', 'cep', 'rua', 'numero', 'bairro', 'cidade', 'estado', 'observacoes',
    'data_cadastro', 'data_alteracao'
  ];
  const valores = [
    cliente.nomeCompleto, cliente.cpf, cliente.dataNascimento, cliente.rg || null,
    cliente.sexo || null, cliente.telefone || null, cliente.celular || null,
    cliente.email || null, cliente.cep || null, cliente.rua || null,
    cliente.numero || null, cliente.bairro || null, cliente.cidade || null,
    cliente.estado || null, cliente.observacoes || null,
    dataHoraParaMySQL(cliente.dataCadastro), dataHoraParaMySQL(cliente.dataAlteracao)
  ];

  const placeholders = colunas.map(() => '?').join(', ');
  await conn.execute(
    `INSERT INTO clientes_pf (${colunas.join(', ')}) VALUES (${placeholders})`,
    valores
  );
}

function clientePFParaView(registro) {
  return {
    id: registro.id,
    nomeCompleto: registro.nome_completo,
    cpf: formatarCPF(registro.cpf),
    dataNascimento: registro.data_nascimento ? String(registro.data_nascimento).slice(0, 10) : '',
    rg: registro.rg || '',
    sexo: registro.sexo || '',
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
    dataCadastro: dataHoraDoMySQL(registro.data_cadastro),
    dataAlteracao: dataHoraDoMySQL(registro.data_alteracao)
  };
}

async function consultarClientesPF(conn, busca) {
  const filtro = `%${busca}%`;
  const cpfBusca = busca.replace(/\D/g, '') || busca;
  const [registros] = await conn.execute(
    `SELECT id, nome_completo, cpf, data_nascimento, rg, sexo, telefone, celular,
            email, cep, rua, numero, bairro, cidade, estado, observacoes,
            data_cadastro, data_alteracao
     FROM clientes_pf
     WHERE nome_completo LIKE ?
        OR cpf LIKE ?
        OR DATE_FORMAT(data_nascimento, '%d/%m/%Y') LIKE ?
        OR rua LIKE ?
     ORDER BY id DESC`,
    [filtro, `%${cpfBusca}%`, filtro, filtro]
  );
  return registros.map(clientePFParaView);
}

function renderizarFormularioClientePF(res, cliente, mensagem, status = 200) {
  return res.status(status).render('clientes/cadClientesPF', {
    cliente: { ...cliente, cpf: formatarCPF(cliente.cpf) },
    busca: '',
    mensagem,
    estados: ESTADOS_BR
  });
}
router.get('/clientes-pf', exigirAutenticacao,
  exigirPerfil('admin', 'operador'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const clientes = await consultarClientesPF(conn, busca);
    const mensagem = typeof req.query.mensagem === 'string' ? req.query.mensagem : '';
    res.render('clientes/tabClientesPF', { clientes, busca, mensagem, formatarDataBR });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /clientes-pf');
    res.status(500).send('Não foi possível carregar os clientes pessoa física.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/clientes-pf/exportar.csv', exigirAutenticacao,
  exigirPerfil('admin', 'operador'), async (req, res) => {
  let conn;
  try {
    conn = await obterConexao();
    const clientes = await consultarClientesPF(conn, '');
    const cabecalho = [
      'ID', 'Nome', 'CPF', 'Data Nasc.', 'RG', 'Sexo', 'Telefone', 'Celular',
      'Email', 'CEP', 'Rua', 'Número', 'Bairro', 'Cidade', 'Estado',
      'Observações', 'Cadastro', 'Alteração'
    ];
    const linhas = [
      cabecalho.map(escaparCampoCSV).join(';'),
      ...clientes.map(cliente => [
        cliente.id, cliente.nomeCompleto, cliente.cpf, cliente.dataNascimento,
        cliente.rg, cliente.sexo, cliente.telefone, cliente.celular, cliente.email,
        cliente.cep, cliente.rua, cliente.numero, cliente.bairro, cliente.cidade,
        cliente.estado, cliente.observacoes, cliente.dataCadastro, cliente.dataAlteracao
      ].map(escaparCampoCSV).join(';'))
    ];
    const data = new Date().toISOString().slice(0, 10);
    res.attachment(`clientes_pf_${data}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar Clientes PF');
    res.status(500).send('Não foi possível exportar os clientes pessoa física.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/clientes-pf/novo', exigirAutenticacao,
  exigirPerfil('admin'), (req, res) => {
  renderizarFormularioClientePF(res, {
    id: null, nomeCompleto: '', cpf: '', dataNascimento: '', rg: '', sexo: '',
    telefone: '', celular: '', email: '', cep: '', rua: '', numero: '', bairro: '',
    cidade: '', estado: '', observacoes: ''
  }, '');
});

router.get('/clientes-pf/:id/editar', exigirAutenticacao,
  exigirPerfil('admin'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [registros] = await conn.execute(
      'SELECT * FROM clientes_pf WHERE id = ? LIMIT 1',
      [id]
    );
    const registro = registros.at(0);
    if (!registro) return res.status(404).send('Cliente não encontrado.');
    renderizarFormularioClientePF(res, clientePFParaView(registro), '');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de Cliente PF');
    res.status(500).send('Não foi possível carregar o cliente.');
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/clientes-pf', exigirAutenticacao,
  exigirPerfil('admin'), async (req, res) => {
  let cliente;
  try {
    cliente = normalizarClientePF(req.body);
  } catch (err) {
    return renderizarFormularioClientePF(res, req.body || {}, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    await inserirClientePF(conn, cliente);
    return res.redirect('/clientes-pf?mensagem=Cliente%20cadastrado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioClientePF(res, cliente, 'Já existe um cliente cadastrado com esse CPF.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao criar Cliente PF');
    return renderizarFormularioClientePF(res, cliente, 'Não foi possível salvar o cliente.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/clientes-pf/:id', exigirAutenticacao,
  exigirPerfil('admin'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let cliente;
  try {
    cliente = normalizarClientePF(req.body);
  } catch (err) {
    return renderizarFormularioClientePF(res, { ...(req.body || {}), id }, err.message, 400);
  }

  let conn;
  try {
    conn = await obterConexao();
    const [existentes] = await conn.execute('SELECT id FROM clientes_pf WHERE id = ? LIMIT 1', [id]);
    if (existentes.length === 0) return res.status(404).send('Cliente não encontrado.');

    await conn.execute(
      `UPDATE clientes_pf
       SET nome_completo = ?, cpf = ?, data_nascimento = ?, rg = ?, sexo = ?,
           telefone = ?, celular = ?, email = ?, cep = ?, rua = ?, numero = ?,
           bairro = ?, cidade = ?, estado = ?, observacoes = ?, data_alteracao = ?
       WHERE id = ?`,
      [
        cliente.nomeCompleto, cliente.cpf, cliente.dataNascimento, cliente.rg || null,
        cliente.sexo || null, cliente.telefone || null, cliente.celular || null,
        cliente.email || null, cliente.cep || null, cliente.rua || null,
        cliente.numero || null, cliente.bairro || null, cliente.cidade || null,
        cliente.estado || null, cliente.observacoes || null,
        dataHoraParaMySQL(cliente.dataAlteracao), id
      ]
    );
    return res.redirect('/clientes-pf?mensagem=Cliente%20atualizado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioClientePF(res, { ...cliente, id }, 'Já existe outro cliente cadastrado com esse CPF.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao atualizar Cliente PF');
    return renderizarFormularioClientePF(res, { ...cliente, id }, 'Não foi possível atualizar o cliente.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/clientes-pf/:id/excluir', exigirAutenticacao,
  exigirPerfil('admin'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [resultado] = await conn.execute('DELETE FROM clientes_pf WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Cliente não encontrado.');
    return res.redirect('/clientes-pf?mensagem=Cliente%20exclu%C3%ADdo%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir Cliente PF');
    return res.status(500).send('Não foi possível excluir o cliente.');
  } finally {
    if (conn) await conn.end();
  }
});
// =========================================================================
// CLIENTES PESSOA JURÍDICA (/clientes-pj)
// =========================================================================


module.exports = router;



