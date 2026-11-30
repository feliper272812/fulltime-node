/* =========================================================
   ARQUIVO: routes/usuarios.js
   Rotas de CRUD e exportação CSV de Usuários
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const mysql = require('mysql2/promise');
const { hashPassword } = require('../private/js/password-utils');
const {
  dbConfig,
  DB_NAME,
  exigirAutenticacao,
  idValido,
  escaparCampoCSV
} = require('../private/js/shared');

const router = express.Router();

function textoFormulario(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function imagemFormulario(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return null;
  const imagem = valor.trim();
  return /^data:image\/(?:png|jpe?g|gif|webp|bmp);base64,/i.test(imagem) ? imagem : false;
}

async function consultarUsuarios(conn, busca) {
  const filtro = `%${busca}%`;
  const [usuarios] = await conn.execute(
    `SELECT id, usuario, departamento
     FROM usuarios
     WHERE usuario LIKE ? OR departamento LIKE ?
     ORDER BY id DESC`,
    [filtro, filtro]
  );
  return usuarios;
}

router.get('/', exigirAutenticacao, async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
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

router.get('/exportar.csv', exigirAutenticacao, async (req, res) => {
  let conn;
  const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const usuarios = await consultarUsuarios(conn, busca);
    const linhas = [
      ['ID', 'Usuário', 'Departamento'].map(escaparCampoCSV).join(';'),
      ...usuarios.map(item => [item.id, item.usuario, item.departamento].map(escaparCampoCSV).join(';'))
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

router.get('/novo', exigirAutenticacao, (req, res) => {
  res.render('usuarios/usuarios-form', {
    usuario: { id: null, usuario: '', departamento: '', imagem: null },
    busca: '',
    mensagem: ''
  });
});

router.get('/:id/editar', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de usuário inválido.');

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [usuarios] = await conn.execute(
      'SELECT id, usuario, departamento, imagem FROM usuarios WHERE id = ? LIMIT 1',
      [id]
    );
    const usuarioEncontrado = usuarios.at(0);
    if (!usuarioEncontrado) return res.status(404).send('Usuário não encontrado.');
    res.render('usuarios/usuarios-form', { usuario: usuarioEncontrado, busca: '', mensagem: '' });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL ao carregar edição de usuário');
    res.status(500).send('Não foi possível carregar o usuário.');
  } finally {
    if (conn) await conn.end();
  }
});
router.post('/', exigirAutenticacao, async (req, res) => {
  const dados = {
    id: null,
    usuario: textoFormulario(req.body.usuario),
    senha: textoFormulario(req.body.senha),
    departamento: textoFormulario(req.body.departamento),
    imagem: imagemFormulario(req.body.imagem)
  };
  const mensagem = !dados.usuario ? 'Informe o usuário.'
    : !dados.senha ? 'Informe a senha.'
      : !dados.departamento ? 'Informe o departamento.'
        : dados.imagem === false ? 'A imagem enviada não é válida.' : '';

  if (mensagem) {
    if (dados.imagem === false) dados.imagem = null;
    return res.status(400).render('usuarios/usuarios-form', { usuario: { ...dados, senha: '' }, busca: '', mensagem });
  }

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    await conn.execute(
      'INSERT INTO usuarios (usuario, senha_hash, departamento, imagem) VALUES (?, ?, ?, ?)',
      [dados.usuario, await hashPassword(dados.senha), dados.departamento, dados.imagem]
    );
    res.redirect('/usuarios?mensagem=Usu%C3%A1rio%20cadastrado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('usuarios/usuarios-form', {
        usuario: { ...dados, senha: '' },
        busca: '',
        mensagem: 'Já existe um usuário com esse nome.'
      });
    }
    req.log.error({ err }, 'Erro MySQL ao criar usuário');
    res.status(500).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      busca: '',
      mensagem: 'Não foi possível salvar o usuário.'
    });
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de usuário inválido.');

  const dados = {
    id,
    usuario: textoFormulario(req.body.usuario),
    senha: textoFormulario(req.body.senha),
    departamento: textoFormulario(req.body.departamento),
    imagem: imagemFormulario(req.body.imagem)
  };
  const mensagem = !dados.usuario ? 'Informe o usuário.'
    : !dados.departamento ? 'Informe o departamento.'
      : dados.imagem === false ? 'A imagem enviada não é válida.' : '';

  if (mensagem) {
    if (dados.imagem === false) dados.imagem = null;
    return res.status(400).render('usuarios/usuarios-form', { usuario: { ...dados, senha: '' }, busca: '', mensagem });
  }

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [existentes] = await conn.execute('SELECT id FROM usuarios WHERE id = ? LIMIT 1', [id]);
    if (existentes.length === 0) return res.status(404).send('Usuário não encontrado.');

    if (dados.senha) {
      await conn.execute(
        'UPDATE usuarios SET usuario = ?, senha_hash = ?, departamento = ?, imagem = ? WHERE id = ?',
        [dados.usuario, await hashPassword(dados.senha), dados.departamento, dados.imagem, id]
      );
    } else {
      await conn.execute(
        'UPDATE usuarios SET usuario = ?, departamento = ?, imagem = ? WHERE id = ?',
        [dados.usuario, dados.departamento, dados.imagem, id]
      );
    }
    res.redirect('/usuarios?mensagem=Usu%C3%A1rio%20atualizado%20com%20sucesso');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('usuarios/usuarios-form', {
        usuario: { ...dados, senha: '' },
        busca: '',
        mensagem: 'Já existe um usuário com esse nome.'
      });
    }
    req.log.error({ err }, 'Erro MySQL ao atualizar usuário');
    res.status(500).render('usuarios/usuarios-form', {
      usuario: { ...dados, senha: '' },
      busca: '',
      mensagem: 'Não foi possível atualizar o usuário.'
    });
  } finally {
    if (conn) await conn.end();
  }
});

router.post('/:id/excluir', exigirAutenticacao, async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).send('ID de usuário inválido.');
  if (Number(req.session.usuario.id) === id) {
    return res.status(400).send('Não é possível excluir o usuário da sessão atual.');
  }

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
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
