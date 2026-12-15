/* =========================================================
   ARQUIVO: fulltime-node/private/js/temas-config.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
/* =========================================================
   ARQUIVO: private/js/temas-config.js
   CRUD, cache e gerador de variáveis Bootstrap 5.3 para `temas_sistema`
   ========================================================= */

const { TEMAS_PADRAO, garantirTabelaTemas, gerarTokens } = require('./temas-schema');

const CACHE_TTL_MS = 5000;
let cacheTemas = null;
let cacheExpiraEm = 0;

function limparCacheTemas() {
  cacheTemas = null;
  cacheExpiraEm = 0;
}

function sanitizarHex(val, padrao) {
  const txt = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(txt) ? txt.toLowerCase() : padrao;
}

function hexParaRgb(hex, padrao = '25, 135, 84') {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0,2),16)}, ${parseInt(h.slice(2,4),16)}, ${parseInt(h.slice(4,6),16)}`;
}

function montarVariaveisBootstrap(cores = {}, modoBase = 'light') {
  const ehDark = modoBase === 'dark';
  const bodyBg = sanitizarHex(cores.bodyBg, ehDark ? '#121414' : '#f5f7fb');
  const bodyColor = sanitizarHex(cores.bodyColor, ehDark ? '#dee2e6' : '#212529');
  const headingColor = sanitizarHex(cores.headingColor, ehDark ? '#75b798' : '#198754');
  const primary = sanitizarHex(cores.primary, '#0d6efd');
  const success = sanitizarHex(cores.success, '#198754');
  const tertiaryBg = sanitizarHex(cores.tertiaryBg, ehDark ? '#2b3035' : '#f8f9fa');
  const secondaryBg = sanitizarHex(cores.secondaryBg, ehDark ? '#343a40' : '#e9ecef');
  const borderColor = sanitizarHex(cores.borderColor, ehDark ? '#495057' : '#dee2e6');
  const linkColor = sanitizarHex(cores.linkColor, ehDark ? '#75b798' : '#198754');

  const base = gerarTokens(bodyBg, bodyColor, ehDark ? '#ffffff' : '#000000', headingColor, secondaryBg, tertiaryBg, borderColor, primary, ehDark ? headingColor : primary, ehDark ? '#031633' : '#cfe2ff', linkColor, headingColor);
  base['--bs-primary'] = primary;
  base['--bs-primary-rgb'] = hexParaRgb(primary);
  base['--bs-success'] = success;
  base['--bs-success-rgb'] = hexParaRgb(success);
  return base;
}

function normalizarTema(row) {
  let vars = {};
  if (row && row.variaveis_json) {
    vars = typeof row.variaveis_json === 'string' ? JSON.parse(row.variaveis_json) : row.variaveis_json;
  } else if (row && row.variaveis) {
    vars = row.variaveis;
  }
  return {
    id: Number(row.id) || 0,
    slug: String(row.slug || 'fulltime-light').trim(),
    nome: String(row.nome || 'Tema FullTime Light').trim(),
    icone: String(row.icone || '🎨').trim(),
    modoBase: row.modo_base === 'dark' || row.modoBase === 'dark' ? 'dark' : 'light',
    ordem: Number(row.ordem) || 10,
    padraoSistema: Boolean(Number(row.padrao_sistema ?? row.padraoSistema ?? 0)),
    ativo: Boolean(Number(row.ativo ?? 1)),
    variaveis: vars
  };
}

function gerarCssTemas(listaTemas) {
  const temas = Array.isArray(listaTemas) && listaTemas.length ? listaTemas : TEMAS_PADRAO.map(normalizarTema);
  return temas.map((t) => {
    const linhas = Object.entries(t.variaveis || {})
      .filter(([k, v]) => /^--bs-[a-z0-9-]+$/i.test(k) && typeof v === 'string')
      .map(([k, v]) => `  ${k}: ${v.replace(/[;{}<>]/g, '')};`);
    linhas.unshift(`  color-scheme: ${t.modoBase};`);
    return `[data-bs-theme="${t.slug}"] {\n${linhas.join('\n')}\n}`;
  }).join('\n');
}

async function obterTemasAtivos(conexao) {
  const agora = Date.now();
  if (cacheTemas && agora < cacheExpiraEm) return cacheTemas;
  const fallback = TEMAS_PADRAO.map(normalizarTema);
  if (!conexao) return { lista: fallback, css: gerarCssTemas(fallback) };
  try {
    await garantirTabelaTemas(conexao);
    const [rows] = await conexao.query('SELECT * FROM temas_sistema WHERE ativo = 1 ORDER BY ordem ASC, id ASC');
    const lista = rows.length ? rows.map(normalizarTema) : fallback;
    cacheTemas = { lista, css: gerarCssTemas(lista) };
    cacheExpiraEm = agora + CACHE_TTL_MS;
    return cacheTemas;
  } catch (_) {
    return { lista: fallback, css: gerarCssTemas(fallback) };
  }
}

async function listarTodosTemas(conexao) {
  await garantirTabelaTemas(conexao);
  const [rows] = await conexao.query('SELECT * FROM temas_sistema ORDER BY ordem ASC, id ASC');
  return rows.map(normalizarTema);
}

function gerarSlugTema(nome) {
  return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || `tema-${Date.now()}`;
}

async function salvarTema(conexao, dados) {
  await garantirTabelaTemas(conexao);
  const idNum = dados.id ? Number(dados.id) : null;
  const nome = String(dados.nome || '').trim().slice(0, 100);
  const icone = String(dados.icone || '🎨').trim().slice(0, 16) || '🎨';
  const modoBase = dados.modoBase === 'dark' ? 'dark' : 'light';
  const ordem = Number.isFinite(Number(dados.ordem)) ? Number(dados.ordem) : 10;
  const ativo = dados.ativo !== false ? 1 : 0;
  if (!nome) throw new Error('Informe o nome do tema.');
  const variaveis = montarVariaveisBootstrap(dados.cores || {}, modoBase);

  if (idNum && Number.isInteger(idNum) && idNum > 0) {
    await conexao.query(
      'UPDATE temas_sistema SET nome = ?, icone = ?, modo_base = ?, variaveis_json = ?, ordem = ?, ativo = ? WHERE id = ?',
      [nome, icone, modoBase, JSON.stringify(variaveis), ordem, ativo, idNum]
    );
    limparCacheTemas();
    return idNum;
  }

  let slug = gerarSlugTema(dados.slug || nome);
  const [dup] = await conexao.query('SELECT id FROM temas_sistema WHERE slug = ? LIMIT 1', [slug]);
  if (dup.length) slug = `${slug}-${Date.now().toString().slice(-4)}`;
  const [res] = await conexao.query(
    'INSERT INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo) VALUES (?, ?, ?, ?, ?, ?, 0, ?)',
    [slug, nome, icone, modoBase, JSON.stringify(variaveis), ordem, ativo]
  );
  limparCacheTemas();
  return Number(res.insertId);
}

async function clonarTema(conexao, id) {
  await garantirTabelaTemas(conexao);
  const [rows] = await conexao.query('SELECT * FROM temas_sistema WHERE id = ? LIMIT 1', [Number(id)]);
  if (!rows.length) throw new Error('Tema base não encontrado.');
  const orig = normalizarTema(rows[0]);
  const novoSlug = `${gerarSlugTema(orig.slug)}-copia-${Date.now().toString().slice(-4)}`;
  const [res] = await conexao.query(
    'INSERT INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo) VALUES (?, ?, ?, ?, ?, ?, 0, 1)',
    [novoSlug, `${orig.nome} (Cópia)`.slice(0, 100), orig.icone, orig.modoBase, JSON.stringify(orig.variaveis), orig.ordem + 10]
  );
  limparCacheTemas();
  return Number(res.insertId);
}

async function restaurarTemaPadrao(conexao, id) {
  await garantirTabelaTemas(conexao);
  const [rows] = await conexao.query('SELECT slug FROM temas_sistema WHERE id = ? LIMIT 1', [Number(id)]);
  if (!rows.length) throw new Error('Tema não encontrado.');
  const def = TEMAS_PADRAO.find((t) => t.slug === rows[0].slug);
  if (!def) throw new Error('Apenas os 4 temas padrão do sistema podem ser restaurados.');
  await conexao.query(
    'UPDATE temas_sistema SET nome = ?, icone = ?, modo_base = ?, variaveis_json = ?, ordem = ?, ativo = 1 WHERE id = ?',
    [def.nome, def.icone, def.modoBase, JSON.stringify(def.variaveis), def.ordem, Number(id)]
  );
  limparCacheTemas();
}

async function excluirTema(conexao, id) {
  await garantirTabelaTemas(conexao);
  const [rows] = await conexao.query('SELECT padrao_sistema FROM temas_sistema WHERE id = ? LIMIT 1', [Number(id)]);
  if (!rows.length) throw new Error('Tema não encontrado.');
  if (Number(rows[0].padrao_sistema) === 1) {
    throw new Error('Os 4 temas padrão do sistema são protegidos e não podem ser excluídos.');
  }
  await conexao.query('DELETE FROM temas_sistema WHERE id = ? AND padrao_sistema = 0', [Number(id)]);
  limparCacheTemas();
}

module.exports = {
  limparCacheTemas, gerarCssTemas, obterTemasAtivos,
  listarTodosTemas, salvarTema, clonarTema, restaurarTemaPadrao, excluirTema
};