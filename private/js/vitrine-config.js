/* =========================================================
   ARQUIVO: private/js/vitrine-config.js
   Configuracao dinamica de dimensoes e formato por item (MySQL)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const { obterConexao } = require('./shared');

const VITRINE_PADRAO = {
  about: {
    slug: 'about',
    titulo: 'Sobre a FullTime Technology',
    imagemUrl: '/images/Logotipos/logob-2-fundo-preto.png',
    formato: 'redondo',
    larguraPx: 300,
    alturaPx: 300,
    escalaPercentual: 100
  },
    constantino: {
    slug: 'constantino',
    titulo: 'Constantino',
    imagemUrl: '/images/Logotipos/Logo-GC-2.png',
    formato: 'quadrado',
    larguraPx: 760,
    alturaPx: 760,
    escalaPercentual: 120
  },
    sesc: {
    slug: 'sesc',
    titulo: 'SESC - RS',
    imagemUrl: '/images/Logotipos/sesc-transparente.png',
    formato: 'retangular',
    larguraPx: 420,
    alturaPx: 260,
    escalaPercentual: 160
  },
    pt: {
    slug: 'pt',
    titulo: 'Partido dos Trabalhadores',
    imagemUrl: '/images/Logotipos/Estrela_pt-letras-brancas.png',
    formato: 'quadrado',
    larguraPx: 600,
    alturaPx: 600,
    escalaPercentual: 77
  },
    felipe: {
    slug: 'felipe',
    titulo: 'Felipe Rodrigues',
    imagemUrl: '/images/Usuarios/Felipe.jpg',
    formato: 'redondo',
    larguraPx: 300,
    alturaPx: 300,
    escalaPercentual: 100
  },
  'gabriel-constantino': {
    slug: 'gabriel-constantino',
    titulo: 'Gabriel Constantino',
    imagemUrl: '/images/Usuarios/Gabriel2.png',
    formato: 'redondo',
    larguraPx: 300,
    alturaPx: 300,
    escalaPercentual: 100
  }
};

let tabelaGarantida = false;

async function garantirTabelaVitrine(conn) {
  if (tabelaGarantida) return;
  await conn.execute(`
    CREATE TABLE IF NOT EXISTS vitrine_paginas (
      slug VARCHAR(60) PRIMARY KEY,
      titulo VARCHAR(150) NOT NULL,
      imagem_url VARCHAR(255) NOT NULL,
      formato ENUM('redondo', 'quadrado', 'retangular') NOT NULL DEFAULT 'redondo',
      largura_px INT NOT NULL DEFAULT 320,
      altura_px INT NOT NULL DEFAULT 320,
      escala_percentual INT NOT NULL DEFAULT 100,
      atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  for (const item of Object.values(VITRINE_PADRAO)) {
    await conn.execute(
      `INSERT IGNORE INTO vitrine_paginas
       (slug, titulo, imagem_url, formato, largura_px, altura_px, escala_percentual)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [item.slug, item.titulo, item.imagemUrl, item.formato, item.larguraPx, item.alturaPx, item.escalaPercentual]
    );
  }
  tabelaGarantida = true;
}

function formatarEstiloVitrine(cfg) {
  const radius = cfg.formato === 'redondo' ? '50%' : (cfg.formato === 'quadrado' ? '16px' : '0px');
  const escala = (Number(cfg.escalaPercentual) || 100) / 100;
  return `--coin-w: ${Number(cfg.larguraPx) || 320}px; --coin-h: ${Number(cfg.alturaPx) || 320}px; --coin-scale: ${escala}; --coin-radius: ${radius};`;
}

async function obterVitrinePorSlug(slug) {
  const padrao = VITRINE_PADRAO[slug] || {
    slug,
    titulo: slug,
    imagemUrl: '/images/Logotipos/logob-2-fundo-preto.png',
    formato: 'redondo',
    larguraPx: 320,
    alturaPx: 320,
    escalaPercentual: 100
  };

  let conn;
  try {
    conn = await obterConexao();
    await garantirTabelaVitrine(conn);
    const [rows] = await conn.execute('SELECT * FROM vitrine_paginas WHERE slug = ? LIMIT 1', [slug]);
    const row = rows[0];
    const cfg = row ? {
      slug: row.slug,
      titulo: row.titulo,
      imagemUrl: row.imagem_url,
      formato: row.formato,
      larguraPx: Number(row.largura_px),
      alturaPx: Number(row.altura_px),
      escalaPercentual: Number(row.escala_percentual)
    } : padrao;

    return { ...cfg, styleVars: formatarEstiloVitrine(cfg) };
  } catch {
    return { ...padrao, styleVars: formatarEstiloVitrine(padrao) };
  } finally {
    if (conn) await conn.end();
  }
}

module.exports = { obterVitrinePorSlug, VITRINE_PADRAO };