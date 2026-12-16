/* =========================================================
  ARQUIVO: routes/creditos.js

  ROTAS CRUD DE CRÉDITOS E APOIADORES COM UPLOAD DE LOGOTIPO

  Tecnologias:
- Node.js
- Express.js
- MySQL 8.0+ / MariaDB
- EJS (Embedded JavaScript)

  Tema:
- Light
- Dark
- Auto

  Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { pool, exigirAutenticacao } = require('../private/js/shared');
const { exigirPermissao } = require('../middlewares/permissoesMiddleware');
const { inicializarTabelaCreditos } = require('../private/js/creditos-schema');

const router = express.Router();
const coreLogosDir = path.resolve(__dirname, '..', '..', 'fulltime-core', 'public', 'images', 'Logotipos'); const UPLOAD_DIR = require('fs').existsSync(coreLogosDir) ? coreLogosDir : path.resolve(__dirname, '..', 'public', 'images', 'Logotipos');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MIME_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg'
};

async function salvarLogotipoDataUrl(dataUrl, nomeOriginal = "") {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
  const match = /^data:(image\/(?:png|jpeg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(dataUrl);
  if (!match) throw new Error('Formato de imagem inválido. Utilize PNG, JPG, WebP, GIF ou SVG.');

  const mime = match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('O logotipo excede o tamanho máximo de 5 MB.');
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = MIME_EXT[mime] || '.png';
  const baseLimpa = path.basename(String(nomeOriginal || ""), path.extname(String(nomeOriginal || ""))).replace(/[^a-zA-Z0-9._-]/g, "_"); const fileName = baseLimpa ? `${baseLimpa}${ext}` : `apoiador-${Date.now()}${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `/images/Logotipos/${fileName}`;
}

async function removerArquivoLogotipo(caminhoWeb) {
  if (!caminhoWeb || !caminhoWeb.startsWith('/images/Logotipos/')) return;
  const fileName = path.basename(caminhoWeb);
  const fullPath = path.join(UPLOAD_DIR, fileName);
  await fs.unlink(fullPath).catch(() => {});
}

router.get('/apresentacao', async (req, res) => {
  try {
    await inicializarTabelaCreditos(pool);
    const [creditos] = await pool.query(
      'SELECT id, nome, descricao, logotipo, ordem FROM creditos ORDER BY ordem ASC, nome ASC'
    );
    return res.render('index/creditos-apresentacao', { creditos });
  } catch (error) {
    console.error('[ERRO ao carregar apresentação de Créditos]:', error);
    return res.status(500).send('Não foi possível carregar a apresentação de Créditos.');
  }
});

router.get('/', exigirAutenticacao, exigirPermissao('creditos', 'visualizar'), async (req, res) => {
  try {
    await inicializarTabelaCreditos(pool);
    const [creditos] = await pool.query(
      'SELECT id, nome, descricao, logotipo, ordem FROM creditos ORDER BY ordem ASC, nome ASC'
    );
    return res.render('index/creditos', {
      creditos,
      mensagem: req.query.msg || '',
      erro: req.query.erro || ''
    });
  } catch (error) {
    console.error('[ERRO ao carregar página de Créditos]:', error);
    return res.status(500).send('Não foi possível carregar a página de Créditos.');
  }
});

router.post('/', exigirAutenticacao, exigirPermissao('creditos', 'criar'), async (req, res) => {
  try {
    await inicializarTabelaCreditos(pool);
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    const descricao = typeof req.body?.descricao === 'string' ? req.body.descricao.trim() : '';
    const ordem = Number.parseInt(req.body?.ordem, 10) || 0;
    const logoDataUrl = req.body?.logoDataUrl || '';

    if (!nome || !descricao) {
      return res.redirect('/creditos?erro=' + encodeURIComponent('Preencha o nome e a descrição do apoiador.'));
    }

    const caminhoLogo = await salvarLogotipoDataUrl(logoDataUrl, req.body.logoNomeOriginal);
    await pool.query(
      'INSERT INTO creditos (nome, descricao, logotipo, ordem) VALUES (?, ?, ?, ?)',
      [nome, descricao, caminhoLogo, ordem]
    );

    return res.redirect('/creditos?msg=' + encodeURIComponent('Apoiador cadastrado com sucesso!'));
  } catch (error) {
    console.error('[ERRO ao cadastrar apoiador]:', error);
    return res.redirect('/creditos?erro=' + encodeURIComponent(error.message || 'Erro ao cadastrar apoiador.'));
  }
});

router.post('/:id/editar', exigirAutenticacao, exigirPermissao('creditos', 'editar'), async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    const descricao = typeof req.body?.descricao === 'string' ? req.body.descricao.trim() : '';
    const ordem = Number.parseInt(req.body?.ordem, 10) || 0;
    const logoDataUrl = req.body?.logoDataUrl || '';

    if (!id || !nome || !descricao) {
      return res.redirect('/creditos?erro=' + encodeURIComponent('Dados inválidos para edição.'));
    }

    const [rows] = await pool.query('SELECT logotipo FROM creditos WHERE id = ?', [id]);
    if (!rows.length) {
      return res.redirect('/creditos?erro=' + encodeURIComponent('Apoiador não encontrado.'));
    }

    let caminhoLogo = rows[0].logotipo;
    if (logoDataUrl && logoDataUrl.startsWith('data:image/')) {
      const novoLogo = await salvarLogotipoDataUrl(logoDataUrl, req.body.logoNomeOriginal);
      await removerArquivoLogotipo(caminhoLogo);
      caminhoLogo = novoLogo;
    }

    await pool.query(
      'UPDATE creditos SET nome = ?, descricao = ?, logotipo = ?, ordem = ? WHERE id = ?',
      [nome, descricao, caminhoLogo, ordem, id]
    );

    return res.redirect('/creditos?msg=' + encodeURIComponent('Apoiador atualizado com sucesso!'));
  } catch (error) {
    console.error('[ERRO ao editar apoiador]:', error);
    return res.redirect('/creditos?erro=' + encodeURIComponent(error.message || 'Erro ao editar apoiador.'));
  }
});

router.post('/:id/excluir', exigirAutenticacao, exigirPermissao('creditos', 'excluir'), async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!id) return res.redirect('/creditos');

    const [rows] = await pool.query('SELECT logotipo FROM creditos WHERE id = ?', [id]);
    if (rows.length) {
      await removerArquivoLogotipo(rows[0].logotipo);
      await pool.query('DELETE FROM creditos WHERE id = ?', [id]);
    }

    return res.redirect('/creditos?msg=' + encodeURIComponent('Apoiador removido com sucesso!'));
  } catch (error) {
    console.error('[ERRO ao excluir apoiador]:', error);
    return res.redirect('/creditos?erro=' + encodeURIComponent('Não foi possível excluir o apoiador.'));
  }
});

module.exports = router;