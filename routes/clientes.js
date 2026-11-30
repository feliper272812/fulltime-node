/* =========================================================
   ARQUIVO: routes/clientes.js
   Rotas unificadas de Clientes Pessoa Física (/clientes-pf) e Pessoa Jurídica (/clientes-pj)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const mysql = require('mysql2/promise');
const {
  normalizarClientePF,
  formatarCPF,
  dataHoraParaMySQL,
  dataHoraDoMySQL,
  formatarDataBR
} = require('../private/js/clientes-pf-utils');
const {
  normalizarClientePJ,
  normalizarCNPJ,
  validarCNPJ,
  formatarCNPJ,
  dataHoraParaMySQL: dataHoraPJParaMySQL,
  dataHoraDoMySQL: dataHoraPJDoMySQL,
  formatarDataBR: formatarDataBRPJ
} = require('../private/js/clientes-pj-utils');
const {
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  idValido,
  escaparCampoCSV
} = require('../private/js/shared');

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
router.get('/clientes-pf', exigirAutenticacao, async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME, dateStrings: true });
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

router.get('/clientes-pf/exportar.csv', exigirAutenticacao, async (req, res) => {
  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME, dateStrings: true });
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

router.get('/clientes-pf/novo', exigirAutenticacao, (req, res) => {
  renderizarFormularioClientePF(res, {
    id: null, nomeCompleto: '', cpf: '', dataNascimento: '', rg: '', sexo: '',
    telefone: '', celular: '', email: '', cep: '', rua: '', numero: '', bairro: '',
    cidade: '', estado: '', observacoes: ''
  }, '');
});

router.get('/clientes-pf/:id/editar', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME, dateStrings: true });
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

router.post('/clientes-pf', exigirAutenticacao, async (req, res) => {
  let cliente;
  try {
    cliente = normalizarClientePF(req.body);
  } catch (err) {
    return renderizarFormularioClientePF(res, req.body || {}, err.message, 400);
  }

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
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

router.post('/clientes-pf/:id', exigirAutenticacao, async (req, res) => {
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
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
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

router.post('/clientes-pf/:id/excluir', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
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

async function inserirClientePJ(conn, cliente) {
  const colunas = [
    'razao_social', 'cnpj', 'nome_fantasia', 'ie', 'data_abertura', 'porte',
    'regime_tributario', 'nome_responsavel', 'cargo', 'telefone', 'celular',
    'email', 'cep', 'rua', 'numero', 'bairro', 'cidade', 'estado', 'observacoes',
    'data_cadastro', 'data_alteracao'
  ];
  const valores = [
    cliente.razaoSocial, cliente.cnpj, cliente.nomeFantasia || null,
    cliente.ie || null, cliente.dataAbertura, cliente.porte || null,
    cliente.regimeTributario || null, cliente.nomeResponsavel || null,
    cliente.cargo || null, cliente.telefone || null, cliente.celular || null,
    cliente.email || null, cliente.cep || null, cliente.rua || null,
    cliente.numero || null, cliente.bairro || null, cliente.cidade || null,
    cliente.estado || null, cliente.observacoes || null,
    dataHoraPJParaMySQL(cliente.dataCadastro), dataHoraPJParaMySQL(cliente.dataAlteracao)
  ];

  const placeholders = colunas.map(() => '?').join(', ');
  await conn.execute(
    `INSERT INTO clientes_pj (${colunas.join(', ')}) VALUES (${placeholders})`,
    valores
  );
}

function clientePJParaView(registro) {
  return {
    id: registro.id,
    razaoSocial: registro.razao_social,
    cnpj: formatarCNPJ(registro.cnpj),
    cnpjValido: validarCNPJ(registro.cnpj),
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
    dataCadastro: dataHoraPJDoMySQL(registro.data_cadastro),
    dataAlteracao: dataHoraPJDoMySQL(registro.data_alteracao)
  };
}

async function consultarClientesPJ(conn, busca) {
  const filtro = `%${busca}%`;
  const cnpjBusca = normalizarCNPJ(busca) || busca;
  const [registros] = await conn.execute(
    `SELECT id, razao_social, cnpj, nome_fantasia, ie, data_abertura, porte,
            regime_tributario, nome_responsavel, cargo, telefone, celular, email,
            cep, rua, numero, bairro, cidade, estado, observacoes,
            data_cadastro, data_alteracao
     FROM clientes_pj
     WHERE razao_social LIKE ?
        OR cnpj LIKE ?
        OR nome_fantasia LIKE ?
        OR email LIKE ?
        OR rua LIKE ?
        OR DATE_FORMAT(data_abertura, '%d/%m/%Y') LIKE ?
     ORDER BY id DESC`,
    [filtro, `%${cnpjBusca}%`, filtro, filtro, filtro, filtro]
  );
  return registros.map(clientePJParaView);
}

function renderizarFormularioClientePJ(res, cliente, mensagem, status = 200) {
  const cnpj = typeof cliente.cnpj === 'string' ? cliente.cnpj : '';
  return res.status(status).render('clientes/cadClientesPJ', {
    cliente: {
      ...cliente,
      cnpjValido: typeof cliente.cnpjValido === 'boolean' ? cliente.cnpjValido : validarCNPJ(cnpj),
      cnpj: formatarCNPJ(cnpj)
    },
    busca: '',
    mensagem,
    estados: ESTADOS_BR
  });
}
router.get('/clientes-pj', exigirAutenticacao, async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME, dateStrings: true });
    const clientes = await consultarClientesPJ(conn, busca);
    const mensagem = typeof req.query.mensagem === 'string' ? req.query.mensagem : '';
    res.render('clientes/tabClientesPJ', { clientes, busca, mensagem, formatarDataBR: formatarDataBRPJ });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /clientes-pj');
    res.status(500).send('Não foi possível carregar os clientes pessoa jurídica.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/clientes-pj/exportar.csv', exigirAutenticacao, async (req, res) => {
  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME, dateStrings: true });
    const clientes = await consultarClientesPJ(conn, '');
    const cabecalho = [
      'ID', 'Razão Social', 'CNPJ', 'Nome Fantasia', 'Inscrição Estadual',
      'Data de Abertura', 'Porte', 'Regime Tributário', 'Responsável', 'Cargo',
      'Telefone', 'Celular', 'Email', 'CEP', 'Rua', 'Número', 'Bairro', 'Cidade',
      'Estado', 'Observações', 'Cadastro', 'Alteração'
    ];
    const linhas = [
      cabecalho.map(escaparCampoCSV).join(';'),
      ...clientes.map(cliente => [
        cliente.id, cliente.razaoSocial, cliente.cnpj, cliente.nomeFantasia, cliente.ie,
        cliente.dataAbertura, cliente.porte, cliente.regimeTributario,
        cliente.nomeResponsavel, cliente.cargo, cliente.telefone, cliente.celular,
        cliente.email, cliente.cep, cliente.rua, cliente.numero, cliente.bairro,
        cliente.cidade, cliente.estado, cliente.observacoes,
        cliente.dataCadastro, cliente.dataAlteracao
      ].map(escaparCampoCSV).join(';'))
    ];
    const data = new Date().toISOString().slice(0, 10);
    res.attachment(`clientes_pj_${data}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar Clientes PJ');
    res.status(500).send('Não foi possível exportar os clientes pessoa jurídica.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/clientes-pj/novo', exigirAutenticacao, (req, res) => {
  renderizarFormularioClientePJ(res, {
    id: null, razaoSocial: '', cnpj: '', cnpjValido: true, nomeFantasia: '',
    ie: '', dataAbertura: '', porte: '', regimeTributario: '',
    nomeResponsavel: '', cargo: '', telefone: '', celular: '', email: '',
    cep: '', rua: '', numero: '', bairro: '', cidade: '', estado: '',
    observacoes: ''
  }, '');
});

router.get('/clientes-pj/:id/editar', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME, dateStrings: true });
    const [registros] = await conn.execute(
      'SELECT * FROM clientes_pj WHERE id = ? LIMIT 1',
      [id]
    );
    const registro = registros.at(0);
    if (!registro) return res.status(404).send('Cliente não encontrado.');
    renderizarFormularioClientePJ(res, clientePJParaView(registro), '');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de Cliente PJ');
    res.status(500).send('Não foi possível carregar o cliente.');
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/clientes-pj', exigirAutenticacao, async (req, res) => {
  let cliente;
  try {
    cliente = normalizarClientePJ(req.body);
  } catch (err) {
    return renderizarFormularioClientePJ(res, req.body || {}, err.message, 400);
  }

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    await inserirClientePJ(conn, cliente);
    return res.redirect('/clientes-pj?mensagem=Cliente%20cadastrado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioClientePJ(res, cliente, 'Já existe um cliente cadastrado com esse CNPJ.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao criar Cliente PJ');
    return renderizarFormularioClientePJ(res, cliente, 'Não foi possível salvar o cliente.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/clientes-pj/:id', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [existentes] = await conn.execute(
      'SELECT id, cnpj FROM clientes_pj WHERE id = ? LIMIT 1',
      [id]
    );
    const registroExistente = existentes.at(0);
    if (!registroExistente) return res.status(404).send('Cliente não encontrado.');

    let cliente;
    try {
      cliente = normalizarClientePJ(req.body, { cnpjLegadoPermitido: registroExistente.cnpj });
    } catch (err) {
      return renderizarFormularioClientePJ(res, { ...(req.body || {}), id }, err.message, 400);
    }

    await conn.execute(
      `UPDATE clientes_pj
       SET razao_social = ?, cnpj = ?, nome_fantasia = ?, ie = ?, data_abertura = ?,
           porte = ?, regime_tributario = ?, nome_responsavel = ?, cargo = ?,
           telefone = ?, celular = ?, email = ?, cep = ?, rua = ?, numero = ?,
           bairro = ?, cidade = ?, estado = ?, observacoes = ?, data_alteracao = ?
       WHERE id = ?`,
      [
        cliente.razaoSocial, cliente.cnpj, cliente.nomeFantasia || null,
        cliente.ie || null, cliente.dataAbertura, cliente.porte || null,
        cliente.regimeTributario || null, cliente.nomeResponsavel || null,
        cliente.cargo || null, cliente.telefone || null, cliente.celular || null,
        cliente.email || null, cliente.cep || null, cliente.rua || null,
        cliente.numero || null, cliente.bairro || null, cliente.cidade || null,
        cliente.estado || null, cliente.observacoes || null,
        dataHoraPJParaMySQL(new Date().toISOString()), id
      ]
    );
    return res.redirect('/clientes-pj?mensagem=Cliente%20atualizado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return renderizarFormularioClientePJ(res, { ...(req.body || {}), id }, 'Já existe outro cliente cadastrado com esse CNPJ.', 409);
    }
    req.log.error({ err }, 'Erro MySQL ao atualizar Cliente PJ');
    return renderizarFormularioClientePJ(res, { ...(req.body || {}), id }, 'Não foi possível atualizar o cliente.', 500);
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/clientes-pj/:id/excluir', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de cliente inválido.');

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [resultado] = await conn.execute('DELETE FROM clientes_pj WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Cliente não encontrado.');
    return res.redirect('/clientes-pj?mensagem=Cliente%20exclu%C3%ADdo%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir Cliente PJ');
    return res.status(500).send('Não foi possível excluir o cliente.');
  } finally {
    if (conn) await conn.end();
  }
});

module.exports = router;
