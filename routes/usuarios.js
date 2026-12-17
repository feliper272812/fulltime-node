/* =========================================================
   ARQUIVO: routes/usuarios.js

   ROTAS DE CRUD, PERFIS E MATRIZ DE PERMISSÕES POR DEPARTAMENTO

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
const { hashPassword } = require('../private/js/password-utils');
const {
  exigirAutenticacao,
  obterConexao,
  idValido,
  escaparCampoCSV
} = require('../private/js/shared');
const {
  DEPARTAMENTOS_SISTEMA,
  exigirPermissao
} = require('../middlewares/permissoesMiddleware');

const router = express.Router();
const PERFIS_VALIDOS = new Set(['admin', 'gerente', 'operador', 'custom']);

const LABELS_DEPARTAMENTOS = {
  clientes: 'Clientes',
  fornecedores: 'Fornecedores',
  produtos: 'Produtos',
  orcamentos: 'Orçamentos',
  ordens_servico: 'Ordens de Serviço',
  financeiro: 'Financeiro',
  administracao: 'Administração',
  usuarios: 'Usuários',
  empresa: 'Empresa',
  creditos: 'Créditos (Apoiadores)'
};

router.use(exigirAutenticacao);

function textoFormulario(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function perfilFormulario(valor) {
  const perfil = textoFormulario(valor).toLowerCase();
  if (perfil === 'consulta') return 'operador';
  return PERFIS_VALIDOS.has(perfil) ? perfil : 'operador';
}

function imagemFormulario(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return null;
  const imagem = valor.trim();
  return /^data:image\/(?:png|jpe?g|gif|webp|bmp);base64,/i.test(imagem) ? imagem : false;
}

function criarMatrizPadrao(perfil) {
  const matriz = {};
  DEPARTAMENTOS_SISTEMA.forEach((dep) => {
    if (perfil === 'admin') {
      matriz[dep] = { visualizar: true, criar: true, editar: true, excluir: true, exportar: true };
    } else if (perfil === 'gerente') {
      const restrito = dep === 'usuarios' || dep === 'empresa' || dep === 'creditos';
      matriz[dep] = {
        visualizar: !restrito,
        criar: !restrito,
        editar: !restrito,
        excluir: !restrito,
        exportar: !restrito
      };
    } else if (perfil === 'operador') {
      const restrito = dep === 'usuarios' || dep === 'empresa' || dep === 'creditos';
      matriz[dep] = {
        visualizar: !restrito,
        criar: false,
        editar: false,
        excluir: false,
        exportar: !restrito
      };
    } else {
      matriz[dep] = { visualizar: false, criar: false, editar: false, excluir: false, exportar: false };
    }
  });
  return matriz;
}

function extrairMatrizDoBody(body, perfil) {
  if (perfil === 'admin') {
    return criarMatrizPadrao('admin');
  }
  const permBody = (body && typeof body.permissoes === 'object' && body.permissoes) ? body.permissoes : {};
  const matriz = {};

  DEPARTAMENTOS_SISTEMA.forEach((dep) => {
    const item = permBody[dep] || {};
    const criar = Boolean(item.criar);
    const editar = Boolean(item.editar);
    const excluir = Boolean(item.excluir);
    const exportar = Boolean(item.exportar);
    const visualizar = Boolean(item.visualizar) || criar || editar || excluir || exportar;

    matriz[dep] = { visualizar, criar, editar, excluir, exportar };
  });

  return matriz;
}

async function carregarMatrizUsuario(conn, usuarioId, perfil) {
  const matriz = criarMatrizPadrao(perfil);
  if (!usuarioId || perfil === 'admin') return matriz;

  const [linhas] = await conn.execute(
    `SELECT departamento, pode_visualizar, pode_criar, pode_editar, pode_excluir, pode_exportar
     FROM usuario_permissoes
     WHERE usuario_id = ?`,
    [usuarioId]
  );

  if (linhas.length > 0) {
    DEPARTAMENTOS_SISTEMA.forEach((dep) => {
      matriz[dep] = { visualizar: false, criar: false, editar: false, excluir: false, exportar: false };
    });
    linhas.forEach((row) => {
      if (matriz[row.departamento]) {
        matriz[row.departamento] = {
          visualizar: Boolean(row.pode_visualizar),
          criar: Boolean(row.pode_criar),
          editar: Boolean(row.pode_editar),
          excluir: Boolean(row.pode_excluir),
          exportar: Boolean(row.pode_exportar)
        };
      }
    });
  }

  return matriz;
}

async function salvarMatrizUsuario(conn, usuarioId, matriz) {
  for (const dep of DEPARTAMENTOS_SISTEMA) {
    const p = matriz[dep] || { visualizar: false, criar: false, editar: false, excluir: false, exportar: false };
    await conn.execute(
      `INSERT INTO usuario_permissoes (
        usuario_id, departamento, pode_visualizar, pode_criar, pode_editar, pode_excluir, pode_exportar
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        pode_visualizar = VALUES(pode_visualizar),
        pode_criar = VALUES(pode_criar),
        pode_editar = VALUES(pode_editar),
        pode_excluir = VALUES(pode_excluir),
        pode_exportar = VALUES(pode_exportar)`,
      [
        usuarioId,
        dep,
        p.visualizar ? 1 : 0,
        p.criar ? 1 : 0,
        p.editar ? 1 : 0,
        p.excluir ? 1 : 0,
        p.exportar ? 1 : 0
      ]
    );
  }
}

async function consultarUsuarios(conn, busca) {
  const filtro = `%${busca}%`;
  const [usuarios] = await conn.execute(
    `SELECT id, usuario, departamento, perfil
     FROM usuarios
     WHERE usuario LIKE ? OR departamento LIKE ? OR perfil LIKE ?
     ORDER BY id DESC`,
    [filtro, filtro, filtro]
  );
  return usuarios;
}

router.get('/', exigirPermissao('usuarios', 'visualizar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const usuarios = await consultarUsuarios(conn, busca);
    const mensagem = typeof req.query.mensagem === 'string' ? req.query.mensagem : '';
    res.render('usuarios/usuarios-index', { usuarios, busca, mensagem });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /usuarios');
    res.status(500).send('Não foi possível carregar os usuários.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/exportar.csv', exigirPermissao('usuarios', 'exportar'), async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await obterConexao();
    const usuarios = await consultarUsuarios(conn, busca);
    const linhas = [
      ['ID', 'Usuário', 'Departamento', 'Perfil'].map(escaparCampoCSV).join(';'),
      ...usuarios.map(item => [item.id, item.usuario, item.departamento, item.perfil || 'operador'].map(escaparCampoCSV).join(';'))
    ];
    const data = new Date().toISOString().slice(0, 10);
    res.attachment(`usuarios_${data}.csv`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${linhas.join('\r\n')}`);
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao exportar usuários para CSV');
    res.status(500).send('Não foi possível exportar os usuários.');
  } finally {
    if (conn) await conn.end();
  }
});

router.get('/novo', exigirPermissao('usuarios', 'criar'), (req, res) => {
  const perfilInicial = 'operador';
  res.render('usuarios/usuarios-form', {
    usuario: { id: null, usuario: '', departamento: '', perfil: perfilInicial, imagem: null },
    departamentosSistema: DEPARTAMENTOS_SISTEMA,
    labelsDepartamentos: LABELS_DEPARTAMENTOS,
    permissoesUsuario: criarMatrizPadrao(perfilInicial),
    busca: '',
    mensagem: ''
  });
});

router.get('/perfil', async (req, res) => {
  const idSessao = idValido(req.session?.usuario?.id);
  if (!idSessao) return res.redirect('/');
  return res.redirect(`/usuarios/${idSessao}/editar`);
});

router.get('/:id/editar', exigirPermissao('usuarios', 'visualizar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de usuário inválido.');

  let conn;
  try {
    conn = await obterConexao();
    const [usuarios] = await conn.execute(
      'SELECT id, usuario, departamento, perfil, imagem FROM usuarios WHERE id = ? LIMIT 1',
      [id]
    );
    const usuarioEncontrado = usuarios.at(0);
    if (!usuarioEncontrado) return res.status(404).send('Usuário não encontrado.');

    const perfilNormalizado = perfilFormulario(usuarioEncontrado.perfil);
    usuarioEncontrado.perfil = perfilNormalizado;
    const permissoesUsuario = await carregarMatrizUsuario(conn, id, perfilNormalizado);

    res.render('usuarios/usuarios-form', {
      usuario: usuarioEncontrado,
      departamentosSistema: DEPARTAMENTOS_SISTEMA,
      labelsDepartamentos: LABELS_DEPARTAMENTOS,
      permissoesUsuario,
      busca: '',
      mensagem: ''
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de usuário');
    res.status(500).send('Não foi possível carregar o usuário.');
  } finally {
    if (conn) await conn.end();
  }
});
router.post('/', exigirPermissao('usuarios', 'criar'), async (req, res) => {
  const perfil = perfilFormulario(req.body.perfil);
  const matrizPermissoes = extrairMatrizDoBody(req.body, perfil);
  const dados = {
    id: null,
    usuario: textoFormulario(req.body.usuario),
    senha: textoFormulario(req.body.senha),
    departamento: textoFormulario(req.body.departamento),
    perfil,
    imagem: imagemFormulario(req.body.imagem)
  };
  const mensagem = !dados.usuario ? 'Informe o usuário.'
    : !dados.senha ? 'Informe a senha.'
      : !dados.departamento ? 'Informe o departamento.'
        : dados.imagem === false ? 'A imagem enviada não é válida.' : '';

  if (mensagem) {
    if (dados.imagem === false) dados.imagem = null;
    return res.status(400).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      departamentosSistema: DEPARTAMENTOS_SISTEMA,
      labelsDepartamentos: LABELS_DEPARTAMENTOS,
      permissoesUsuario: matrizPermissoes,
      busca: '',
      mensagem
    });
  }

  let conn;
  try {
    conn = await obterConexao();
    await conn.beginTransaction();

    const [resultado] = await conn.execute(
      'INSERT INTO usuarios (usuario, senha_hash, departamento, perfil, imagem) VALUES (?, ?, ?, ?, ?)',
      [dados.usuario, await hashPassword(dados.senha), dados.departamento, dados.perfil, dados.imagem]
    );

    await salvarMatrizUsuario(conn, resultado.insertId, matrizPermissoes);
    await conn.commit();

    res.redirect('/usuarios?mensagem=Usu%C3%A1rio%20cadastrado%20com%20sucesso');
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('usuarios/usuarios-form', {
        usuario: { ...dados, senha: '' },
        departamentosSistema: DEPARTAMENTOS_SISTEMA,
        labelsDepartamentos: LABELS_DEPARTAMENTOS,
        permissoesUsuario: matrizPermissoes,
        busca: '',
        mensagem: 'Já existe um usuário com esse nome.'
      });
    }
    req.log.error({ err }, 'Erro MySQL ao criar usuário');
    res.status(500).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      departamentosSistema: DEPARTAMENTOS_SISTEMA,
      labelsDepartamentos: LABELS_DEPARTAMENTOS,
      permissoesUsuario: matrizPermissoes,
      busca: '',
      mensagem: 'Não foi possível salvar o usuário.'
    });
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id', exigirPermissao('usuarios', 'editar'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de usuário inválido.');

  const perfil = perfilFormulario(req.body.perfil);
  const matrizPermissoes = extrairMatrizDoBody(req.body, perfil);
  const dados = {
    id,
    usuario: textoFormulario(req.body.usuario),
    senha: textoFormulario(req.body.senha),
    departamento: textoFormulario(req.body.departamento),
    perfil,
    imagem: imagemFormulario(req.body.imagem)
  };

  if (Number(req.session.usuario.id) === id && dados.perfil !== 'admin') {
    return res.status(400).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      departamentosSistema: DEPARTAMENTOS_SISTEMA,
      labelsDepartamentos: LABELS_DEPARTAMENTOS,
      permissoesUsuario: matrizPermissoes,
      busca: '',
      mensagem: 'Não é permitido remover o perfil Administrador do usuário atualmente logado.'
    });
  }

  const mensagem = !dados.usuario ? 'Informe o usuário.'
    : !dados.departamento ? 'Informe o departamento.'
      : dados.imagem === false ? 'A imagem enviada não é válida.' : '';

  if (mensagem) {
    if (dados.imagem === false) dados.imagem = null;
    return res.status(400).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      departamentosSistema: DEPARTAMENTOS_SISTEMA,
      labelsDepartamentos: LABELS_DEPARTAMENTOS,
      permissoesUsuario: matrizPermissoes,
      busca: '',
      mensagem
    });
  }

  let conn;
  try {
    conn = await obterConexao();
    await conn.beginTransaction();

    const [existentes] = await conn.execute('SELECT id FROM usuarios WHERE id = ? LIMIT 1', [id]);
    if (existentes.length === 0) {
      await conn.rollback();
      return res.status(404).send('Usuário não encontrado.');
    }

    if (dados.senha) {
      await conn.execute(
        'UPDATE usuarios SET usuario = ?, senha_hash = ?, departamento = ?, perfil = ?, imagem = ? WHERE id = ?',
        [dados.usuario, await hashPassword(dados.senha), dados.departamento, dados.perfil, dados.imagem, id]
      );
    } else {
      await conn.execute(
        'UPDATE usuarios SET usuario = ?, departamento = ?, perfil = ?, imagem = ? WHERE id = ?',
        [dados.usuario, dados.departamento, dados.perfil, dados.imagem, id]
      );
    }

    await salvarMatrizUsuario(conn, id, matrizPermissoes);
    await conn.commit();

    if (Number(req.session.usuario.id) === id) {
      req.session.usuario.usuario = dados.usuario;
      req.session.usuario.departamento = dados.departamento;
      req.session.usuario.perfil = dados.perfil;
    }

    res.redirect('/usuarios?mensagem=Usu%C3%A1rio%20atualizado%20com%20sucesso');
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('usuarios/usuarios-form', {
        usuario: { ...dados, senha: '' },
        departamentosSistema: DEPARTAMENTOS_SISTEMA,
        labelsDepartamentos: LABELS_DEPARTAMENTOS,
        permissoesUsuario: matrizPermissoes,
        busca: '',
        mensagem: 'Já existe um usuário com esse nome.'
      });
    }
    req.log.error({ err }, 'Erro MySQL ao atualizar usuário');
    res.status(500).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      departamentosSistema: DEPARTAMENTOS_SISTEMA,
      labelsDepartamentos: LABELS_DEPARTAMENTOS,
      permissoesUsuario: matrizPermissoes,
      busca: '',
      mensagem: 'Não foi possível atualizar o usuário.'
    });
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id/excluir', exigirPermissao('usuarios', 'excluir'), async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de usuário inválido.');
  if (Number(req.session.usuario.id) === id) {
    return res.status(400).send('Não é possível excluir o usuário da sessão atual.');
  }

  let conn;
  try {
    conn = await obterConexao();
    const [resultado] = await conn.execute('DELETE FROM usuarios WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) return res.status(404).send('Usuário não encontrado.');
    res.redirect('/usuarios?mensagem=Usu%C3%A1rio%20exclu%C3%ADdo%20com%20sucesso');
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao excluir usuário');
    res.status(500).send('Não foi possível excluir o usuário.');
  } finally {
    if (conn) await conn.end();
  }
});

module.exports = router;

