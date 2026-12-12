/* =========================================================
   ARQUIVO: private/js/temas-schema.js
   DDL e semente padrão da tabela `temas_sistema` no MySQL
   ========================================================= */

const TEMAS_PADRAO = Object.freeze([
  {
    slug: 'fulltime-light',
    nome: 'Tema FullTime Light',
    icone: '☀️',
    modoBase: 'light',
    ordem: 1,
    padraoSistema: 1,
    ativo: 1,
    variaveis: {
      '--bs-body-bg': '#f5f7fb',
      '--bs-body-bg-rgb': '245, 247, 251',
      '--bs-body-color': '#212529',
      '--bs-body-color-rgb': '33, 37, 41',
      '--bs-heading-color': '#198754',
      '--bs-secondary-color': '#5c636a',
      '--bs-tertiary-bg': '#ffffff',
      '--bs-secondary-bg': '#e9ecef',
      '--bs-border-color': '#dee2e6',
      '--bs-primary': '#0d6efd',
      '--bs-primary-rgb': '13, 110, 253',
      '--bs-secondary': '#6c757d',
      '--bs-success': '#198754',
      '--bs-success-rgb': '25, 135, 84',
      '--bs-info': '#0dcaf0',
      '--bs-warning': '#ffc107',
      '--bs-danger': '#dc3545',
      '--bs-link-color': '#198754',
      '--bs-link-hover-color': '#146c43'
    }
  },
  {
    slug: 'fulltime-dark',
    nome: 'Tema FullTime Dark',
    icone: '🌙',
    modoBase: 'dark',
    ordem: 2,
    padraoSistema: 1,
    ativo: 1,
    variaveis: {
      '--bs-body-bg': '#121414',
      '--bs-body-bg-rgb': '18, 20, 20',
      '--bs-body-color': '#dee2e6',
      '--bs-body-color-rgb': '222, 226, 230',
      '--bs-heading-color': '#75b798',
      '--bs-secondary-color': '#adb5bd',
      '--bs-tertiary-bg': '#1a1d1d',
      '--bs-secondary-bg': '#242828',
      '--bs-border-color': '#343a40',
      '--bs-primary': '#3d8bfd',
      '--bs-primary-rgb': '61, 139, 253',
      '--bs-secondary': '#6c757d',
      '--bs-success': '#20c997',
      '--bs-success-rgb': '32, 201, 151',
      '--bs-info': '#3dd5f3',
      '--bs-warning': '#ffcd39',
      '--bs-danger': '#ea868f',
      '--bs-link-color': '#75b798',
      '--bs-link-hover-color': '#a3cfbb'
    }
  }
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
      `INSERT IGNORE INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [t.slug, t.nome, t.icone, t.modoBase, JSON.stringify(t.variaveis), t.ordem, t.padraoSistema, t.ativo]
    );
  }
}

module.exports = {
  TEMAS_PADRAO,
  CREATE_TEMAS_TABLE_SQL,
  garantirTabelaTemas
};