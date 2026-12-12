/* =========================================================
   ARQUIVO: private/js/temas-schema.js
   DDL e semente padrão dos 4 temas base em `temas_sistema`
   ========================================================= */

function toRgb(hex) {
  const x = String(hex || '#0d6efd').replace('#', '');
  return `${parseInt(x.slice(0,2),16)}, ${parseInt(x.slice(2,4),16)}, ${parseInt(x.slice(4,6),16)}`;
}

function gerarTokens(bBg, bCol, emp, head, secBg, terBg, bord, pri, priEmph, priSub, link, linkHov) {
  const ehDark = emp === '#ffffff';
  const bColRgb = toRgb(bCol);
  return {
    '--bs-body-bg': bBg, '--bs-body-bg-rgb': toRgb(bBg),
    '--bs-body-color': bCol, '--bs-body-color-rgb': bColRgb,
    '--bs-emphasis-color': emp, '--bs-emphasis-color-rgb': toRgb(emp),
    '--bs-heading-color': head,
    '--bs-secondary-color': `rgba(${bColRgb}, 0.75)`, '--bs-secondary-color-rgb': bColRgb,
    '--bs-secondary-bg': secBg, '--bs-secondary-bg-rgb': toRgb(secBg),
    '--bs-tertiary-bg': terBg, '--bs-tertiary-bg-rgb': toRgb(terBg),
    '--bs-border-color': bord,
    '--bs-border-color-translucent': ehDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.175)',
    '--bs-primary': pri, '--bs-primary-rgb': toRgb(pri),
    '--bs-primary-text-emphasis': priEmph,
    '--bs-primary-bg-subtle': priSub,
    '--bs-secondary': '#6c757d', '--bs-secondary-rgb': '108, 117, 125',
    '--bs-success': '#198754', '--bs-success-rgb': '25, 135, 84',
    '--bs-success-text-emphasis': ehDark ? '#75b798' : '#0a3622',
    '--bs-success-bg-subtle': ehDark ? '#051b11' : '#d1e7dd',
    '--bs-info': '#0dcaf0', '--bs-info-rgb': '13, 202, 240',
    '--bs-warning': '#ffc107', '--bs-warning-rgb': '255, 193, 7',
    '--bs-danger': '#dc3545', '--bs-danger-rgb': '220, 53, 69',
    '--bs-link-color': link, '--bs-link-color-rgb': toRgb(link),
    '--bs-link-hover-color': linkHov, '--bs-link-hover-color-rgb': toRgb(linkHov)
  };
}

const TEMAS_PADRAO = Object.freeze([
  { slug: 'fulltime-light', nome: 'Tema FullTime Light', icone: '☀️', modoBase: 'light', ordem: 1, padraoSistema: 1, ativo: 1,
    variaveis: gerarTokens('#f5f7fb', '#212529', '#000000', '#198754', '#e9ecef', '#f8f9fa', '#dee2e6', '#198754', '#0a3622', '#d1e7dd', '#198754', '#146c43') },
  { slug: 'fulltime-dark', nome: 'Tema FullTime Dark', icone: '🌙', modoBase: 'dark', ordem: 2, padraoSistema: 1, ativo: 1,
    variaveis: gerarTokens('#121414', '#dee2e6', '#ffffff', '#75b798', '#343a40', '#2b3035', '#495057', '#198754', '#75b798', '#051b11', '#75b798', '#a3cfbb') },
  { slug: 'light', nome: 'Bootstrap Light', icone: '🌤️', modoBase: 'light', ordem: 3, padraoSistema: 1, ativo: 1,
    variaveis: gerarTokens('#ffffff', '#212529', '#000000', '#212529', '#e9ecef', '#f8f9fa', '#dee2e6', '#0d6efd', '#052c65', '#cfe2ff', '#0d6efd', '#0a58ca') },
  { slug: 'dark', nome: 'Bootstrap Dark', icone: '🌑', modoBase: 'dark', ordem: 4, padraoSistema: 1, ativo: 1,
    variaveis: gerarTokens('#212529', '#dee2e6', '#ffffff', '#dee2e6', '#343a40', '#2b3035', '#495057', '#0d6efd', '#6ea8fe', '#031633', '#6ea8fe', '#8bb9fe') }
]);

const CREATE_TEMAS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS temas_sistema (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(60) NOT NULL UNIQUE,
    nome VARCHAR(100) NOT NULL,
    icone VARCHAR(16) DEFAULT '🎨',
    modo_base ENUM('light', 'dark') NOT NULL DEFAULT 'light',
    variaveis_json JSON NOT NULL,
    ordem INT NOT NULL DEFAULT 10,
    padrao_sistema TINYINT(1) NOT NULL DEFAULT 0,
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function garantirTabelaTemas(conexao) {
  await conexao.query(CREATE_TEMAS_TABLE_SQL);
  for (const t of TEMAS_PADRAO) {
    await conexao.query(
      `INSERT INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         variaveis_json = IF(padrao_sistema = 1, VALUES(variaveis_json), variaveis_json)`,
      [t.slug, t.nome, t.icone, t.modoBase, JSON.stringify(t.variaveis), t.ordem, t.padraoSistema, t.ativo]
    );
  }
}

module.exports = { TEMAS_PADRAO, CREATE_TEMAS_TABLE_SQL, garantirTabelaTemas, gerarTokens };