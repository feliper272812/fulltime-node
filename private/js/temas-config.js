/* =========================================================
   ARQUIVO: private/js/temas-config.js
   Leitura em cache dos temas MySQL e geração de CSS Bootstrap 5.3
   ========================================================= */

const { TEMAS_PADRAO, garantirTabelaTemas } = require('./temas-schema');

const CACHE_TTL_MS = 5000;
let cacheTemas = null;
let cacheExpiraEm = 0;

function limparCacheTemas() {
  cacheTemas = null;
  cacheExpiraEm = 0;
}

function normalizarTema(row) {
  let vars = {};
  if (row && row.variaveis_json) {
    vars = typeof row.variaveis_json === 'string' ? JSON.parse(row.variaveis_json) : row.variaveis_json;
  } else if (row && row.variaveis) {
    vars = row.variaveis;
  }
  return {
    slug: String(row.slug || 'fulltime-light').trim(),
    nome: String(row.nome || 'Tema FullTime Light').trim(),
    icone: String(row.icone || '🎨').trim(),
    modoBase: row.modo_base === 'dark' || row.modoBase === 'dark' ? 'dark' : 'light',
    ordem: Number(row.ordem) || 10,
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
  if (cacheTemas && agora < cacheExpiraEm) {
    return cacheTemas;
  }
  const fallback = TEMAS_PADRAO.map(normalizarTema);
  if (!conexao) {
    return { lista: fallback, css: gerarCssTemas(fallback) };
  }
  try {
    await garantirTabelaTemas(conexao);
    const [rows] = await conexao.query(
      'SELECT slug, nome, icone, modo_base, variaveis_json, ordem FROM temas_sistema WHERE ativo = 1 ORDER BY ordem ASC, id ASC'
    );
    const lista = rows.length ? rows.map(normalizarTema) : fallback;
    const resultado = { lista, css: gerarCssTemas(lista) };
    cacheTemas = resultado;
    cacheExpiraEm = agora + CACHE_TTL_MS;
    return resultado;
  } catch (_) {
    return { lista: fallback, css: gerarCssTemas(fallback) };
  }
}

module.exports = {
  limparCacheTemas,
  gerarCssTemas,
  obterTemasAtivos
};