/* =========================================================
   ARQUIVO: routes/index.js
   Rotas principais, autenticação e telas gerais do sistema
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const mysql = require('mysql2/promise');
const { hashPassword, verifyPassword, isPasswordHash } = require('../private/js/password-utils');
const { dbConfig, DB_NAME, exigirAutenticacao } = require('../private/js/shared');

const router = express.Router();

async function importarListaUsuariosParaMySQL(conn, lista) {
  let importados = 0;
  for (const item of lista) {
    if (!item || !item.usuario) continue;
    const usuario = String(item.usuario).trim();
    let senhaHash;
    if (typeof item.senhaHash === 'string') {
      if (!isPasswordHash(item.senhaHash)) {
        throw new Error(`Hash de senha inválido para o usuário "${usuario}".`);
      }
      senhaHash = item.senhaHash;
    } else if (typeof item.senha === 'string' && item.senha.trim()) {
      senhaHash = await hashPassword(item.senha.trim());
    } else {
      continue;
    }
    const departamento = item.departamento ? String(item.departamento).trim() : 'Geral';
    const imagem = item.imagem ? String(item.imagem) : null;

    await conn.query(
      `INSERT INTO usuarios (usuario, senha_hash, departamento, imagem)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         senha_hash = VALUES(senha_hash),
         departamento = VALUES(departamento),
         imagem = COALESCE(VALUES(imagem), imagem)`,
      [usuario, senhaHash, departamento, imagem]
    );
    importados++;
  }
  return importados;
}

// Rota inicial (Tela Terra + Modal de Login conectado ao MySQL)
router.get('/', async (req, res) => {
  let totalUsuarios = 0;
  let dbConectado = false;

  try {
    const conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [rows] = await conn.query('SELECT COUNT(*) AS total FROM usuarios');
    const registroTotal = rows.at(0);
    totalUsuarios = registroTotal ? (registroTotal.total || 0) : 0;
    dbConectado = true;
    await conn.end();
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /');
  }

  res.render('index/index', {
    dbConectado,
    totalUsuarios
  });
});

// Rota de Autenticação (Login via MySQL)
router.post('/login', async (req, res) => {
  const { usuario, senha } = req.body;

  if (!usuario || !senha) {
    return res.status(400).json({ sucesso: false, mensagem: 'Informe usuário e senha.' });
  }

  let conn;
  try {
    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [rows] = await conn.execute(
      'SELECT id, usuario, departamento, imagem, senha_hash FROM usuarios WHERE usuario = ? LIMIT 1',
      [usuario.trim()]
    );

    const user = rows.at(0);
    if (!user || !(await verifyPassword(senha.toString().trim(), user.senha_hash))) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Falha na autenticação! Usuário ou senha incorretos.'
      });
    }

    req.session.usuario = {
      id: user.id,
      usuario: user.usuario,
      departamento: user.departamento,
      imagem: user.imagem
    };

    return res.json({
      sucesso: true,
      mensagem: `Bem-vindo, ${user.usuario}! Sistema liberado.`,
      usuario: req.session.usuario
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na autenticação');
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível autenticar neste momento.'
    });
  } finally {
    if (conn) await conn.end();
  }
});
// Rota para importar usuários de um arquivo JSON selecionado pelo usuário
router.post('/importar-usuarios', async (req, res) => {
  let conn;
  try {
    let { usuarios } = req.body;
    if (!usuarios) {
      return res.status(400).json({ sucesso: false, mensagem: 'Nenhum dado JSON enviado.' });
    }
    if (!Array.isArray(usuarios)) {
      usuarios = [usuarios];
    }

    conn = await mysql.createConnection({ ...dbConfig, database: DB_NAME });
    const [existentes] = await conn.query('SELECT COUNT(*) AS total FROM usuarios');
    const regExistentes = existentes.at(0);
    if (regExistentes && Number(regExistentes.total) > 0) {
      return res.status(409).json({
        sucesso: false,
        mensagem: 'A importação só é permitida quando não há usuários cadastrados.'
      });
    }

    const importados = await importarListaUsuariosParaMySQL(conn, usuarios);
    const [contagem] = await conn.query('SELECT COUNT(*) AS total FROM usuarios');
    const regContagem = contagem.at(0);

    return res.json({
      sucesso: true,
      mensagem: `${importados} usuário(s) importado(s) e sincronizado(s) com o MySQL!`,
      totalUsuarios: regContagem ? regContagem.total : 0
    });
  } catch (err) {
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Erro ao importar JSON para o MySQL: ' + err.message
    });
  } finally {
    if (conn) await conn.end();
  }
});

// Rotas de Logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ sucesso: true });
  });
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

// Rotas de telas gerais do sistema (apontando para views/index/)
router.get('/index-sistema', exigirAutenticacao, (req, res) => res.render('index/index-sistema'));
router.get('/retaguarda', exigirAutenticacao, (req, res) => res.render('index/retaguarda'));
router.get('/terra', exigirAutenticacao, (req, res) => res.render('index/index-terra'));
router.get('/fulltime', exigirAutenticacao, (req, res) => res.render('index/index-fulltime'));
router.get('/brasil', exigirAutenticacao, (req, res) => res.render('index/index-brasil'));
router.get('/rs', exigirAutenticacao, (req, res) => res.render('index/index-rs'));
router.get('/canoas', exigirAutenticacao, (req, res) => res.render('index/index-canoas'));
router.get('/sesc', exigirAutenticacao, (req, res) => res.render('index/index-sesc'));
router.get('/constantino', exigirAutenticacao, (req, res) => res.render('index/index-constantino'));
router.get('/pt', exigirAutenticacao, (req, res) => res.render('index/index-pt'));
router.get('/jsonreader5', exigirAutenticacao, (req, res) => res.render('index/jsonreader5'));
router.get('/remover-fundo', exigirAutenticacao, (req, res) => res.render('index/remover-fundo'));
router.get('/video-chat', exigirAutenticacao, (req, res) => res.render('index/webRTCvideoChat'));
router.get('/apresentador', exigirAutenticacao, (req, res) => res.render('index/apresentador'));
router.get('/conversor-webm-mp4', exigirAutenticacao, (req, res) => res.render('index/conversorWebm-MP4'));
router.get('/pdv', exigirAutenticacao, (req, res) => res.render('index/frenteDeCaixa'));

router.get('/sistema', exigirAutenticacao, (req, res) => {
  res.redirect('/index-sistema');
});

module.exports = router;
