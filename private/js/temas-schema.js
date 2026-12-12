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
      '--bs-emphasis-color': '#000000',
      '--bs-emphasis-color-rgb': '0, 0, 0',
      '--bs-heading-color': '#198754',
      '--bs-secondary-color': 'rgba(33, 37, 41, 0.75)',
      '--bs-secondary-color-rgb': '33, 37, 41',
      '--bs-secondary-bg': '#e9ecef',
      '--bs-secondary-bg-rgb': '233, 236, 239',
      '--bs-tertiary-bg': '#f8f9fa',
      '--bs-tertiary-bg-rgb': '248, 249, 250',
      '--bs-border-color': '#dee2e6',
      '--bs-border-color-translucent': 'rgba(0, 0, 0, 0.175)',
      '--bs-primary': '#0d6efd',
      '--bs-primary-rgb': '13, 110, 253',
      '--bs-secondary': '#6c757d',
      '--bs-secondary-rgb': '108, 117, 125',
      '--bs-success': '#198754',
      '--bs-success-rgb': '25, 135, 84',
      '--bs-success-text-emphasis': '#0a3622',
      '--bs-success-bg-subtle': '#d1e7dd',
      '--bs-success-border-subtle': '#a3cfbb',
      '--bs-info': '#0dcaf0',
      '--bs-info-rgb': '13, 202, 240',
      '--bs-warning': '#ffc107',
      '--bs-warning-rgb': '255, 193, 7',
      '--bs-danger': '#dc3545',
      '--bs-danger-rgb': '220, 53, 69',
      '--bs-link-color': '#198754',
      '--bs-link-color-rgb': '25, 135, 84',
      '--bs-link-hover-color': '#146c43',
      '--bs-link-hover-color-rgb': '20, 108, 67'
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
      '--bs-emphasis-color': '#ffffff',
      '--bs-emphasis-color-rgb': '255, 255, 255',
      '--bs-heading-color': '#75b798',
      '--bs-secondary-color': 'rgba(222, 226, 230, 0.75)',
      '--bs-secondary-color-rgb': '222, 226, 230',
      '--bs-secondary-bg': '#343a40',
      '--bs-secondary-bg-rgb': '52, 58, 64',
      '--bs-tertiary-bg': '#2b3035',
      '--bs-tertiary-bg-rgb': '43, 48, 53',
      '--bs-border-color': '#495057',
      '--bs-border-color-translucent': 'rgba(255, 255, 255, 0.15)',
      '--bs-primary': '#0d6efd',
      '--bs-primary-rgb': '13, 110, 253',
      '--bs-secondary': '#6c757d',
      '--bs-secondary-rgb': '108, 117, 125',
      '--bs-success': '#198754',
      '--bs-success-rgb': '25, 135, 84',
      '--bs-success-text-emphasis': '#75b798',
      '--bs-success-bg-subtle': '#051b11',
      '--bs-success-border-subtle': '#0f5132',
      '--bs-info': '#0dcaf0',
      '--bs-info-rgb': '13, 202, 240',
      '--bs-warning': '#ffc107',
      '--bs-warning-rgb': '255, 193, 7',
      '--bs-danger': '#dc3545',
      '--bs-danger-rgb': '220, 53, 69',
      '--bs-link-color': '#75b798',
      '--bs-link-color-rgb': '117, 183, 152',
      '--bs-link-hover-color': '#a3cfbb',
      '--bs-link-hover-color-rgb': '163, 207, 187'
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
      `INSERT INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         nome = IF(padrao_sistema = 1, VALUES(nome), nome),
         variaveis_json = IF(padrao_sistema = 1, VALUES(variaveis_json), variaveis_json)`,
      [t.slug, t.nome, t.icone, t.modoBase, JSON.stringify(t.variaveis), t.ordem, t.padraoSistema, t.ativo]
    );
  }
}

module.exports = {
  TEMAS_PADRAO,
  CREATE_TEMAS_TABLE_SQL,
  garantirTabelaTemas
};