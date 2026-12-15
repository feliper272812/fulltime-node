/* =========================================================
   ARQUIVO: fulltime-node/private/js/temas-schema.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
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

const CATALOGO_BOOTSWATCH = [
  ['cerulean', 'Cerulean', '💧', 'light', '#ffffff', '#212529', '#000000', '#2fa4e7', '#e9ecef', '#f8f9fa', '#dee2e6', '#2fa4e7', '#0d47a1', '#cfe2ff', '#2fa4e7', '#1d82bd'],
  ['cosmo', 'Cosmo', '🌌', 'light', '#ffffff', '#373a3c', '#000000', '#2780e3', '#e9ecef', '#f8f9fa', '#dee2e6', '#2780e3', '#0a3678', '#cfe2ff', '#2780e3', '#1967be'],
  ['cyborg', 'Cyborg', '🤖', 'dark', '#060606', '#adafae', '#ffffff', '#2a9fd6', '#222222', '#181818', '#282828', '#2a9fd6', '#77c3e8', '#082636', '#2a9fd6', '#55b5e2'],
  ['darkly', 'Darkly', '🦇', 'dark', '#222222', '#ffffff', '#ffffff', '#375a7f', '#303030', '#2b2b2b', '#444444', '#375a7f', '#8ab4f8', '#0d1b2a', '#00bc8c', '#00efb2'],
  ['flatly', 'Flatly', '📐', 'light', '#ffffff', '#212529', '#000000', '#2c3e50', '#ecf0f1', '#f8f9fa', '#dee2e6', '#2c3e50', '#1a252f', '#d5dbdb', '#18bc9c', '#128f76'],
  ['journal', 'Journal', '📰', 'light', '#ffffff', '#222222', '#000000', '#eb6864', '#eeeeee', '#f8f9fa', '#dee2e6', '#eb6864', '#8f2420', '#fadbd8', '#eb6864', '#d63a35'],
  ['litera', 'Litera', '📖', 'light', '#ffffff', '#343a40', '#000000', '#4582ec', '#e9ecef', '#f8f9fa', '#dee2e6', '#4582ec', '#163b7a', '#d6e4ff', '#4582ec', '#2163d4'],
  ['lumen', 'Lumen', '💡', 'light', '#ffffff', '#555555', '#000000', '#158cba', '#f0f0f0', '#f8f9fa', '#e2e2e2', '#158cba', '#0a465e', '#d0eef9', '#158cba', '#106a8c'],
  ['lux', 'Lux', '💎', 'light', '#ffffff', '#55595c', '#000000', '#1a1a1a', '#f7f7f9', '#f8f9fa', '#eceeef', '#1a1a1a', '#000000', '#e2e3e5', '#1a1a1a', '#000000'],
  ['materia', 'Materia', '🧱', 'light', '#ffffff', '#444444', '#000000', '#2196f3', '#eeeeee', '#f8f9fa', '#dddddd', '#2196f3', '#0b4778', '#d2ebfe', '#2196f3', '#0d8aee'],
  ['minty', 'Minty', '🌿', 'light', '#ffffff', '#5a5a5a', '#000000', '#78c2ad', '#f3f6f4', '#f8f9fa', '#dee2e6', '#78c2ad', '#2b594c', '#e1f3ee', '#78c2ad', '#56b197'],
  ['morph', 'Morph', '🫧', 'light', '#d9e3f1', '#485785', '#1e293b', '#378dfc', '#cbd7ea', '#e4ecf7', '#bccae0', '#378dfc', '#15437d', '#d7e8ff', '#378dfc', '#1b72e2'],
  ['pulse', 'Pulse', '💜', 'light', '#ffffff', '#444444', '#000000', '#593196', '#ededed', '#f9f8fc', '#dee2e6', '#593196', '#2c184b', '#e5dcf5', '#593196', '#442573'],
  ['quartz', 'Quartz', '🔮', 'dark', '#2d1b4e', '#f8f9fa', '#ffffff', '#e83e8c', '#3c2566', '#35205b', '#563d7c', '#e83e8c', '#f59bc4', '#4a122c', '#f59bc4', '#f9bdd8'],
  ['sandstone', 'Sandstone', '🏜️', 'light', '#ffffff', '#3e3f3a', '#000000', '#325d88', '#f8f5f0', '#f8f9fa', '#dfd7ca', '#325d88', '#192f44', '#d6e0ea', '#93c54b', '#75a333'],
  ['simplex', 'Simplex', '🎯', 'light', '#fcfcfc', '#212529', '#000000', '#d9230f', '#ececec', '#f8f9fa', '#dddddd', '#d9230f', '#6e1107', '#f8d3cf', '#d9230f', '#a91b0c'],
  ['sketchy', 'Sketchy', '✏️', 'light', '#ffffff', '#212529', '#000000', '#333333', '#f7f7f7', '#f8f9fa', '#333333', '#333333', '#000000', '#e2e2e2', '#333333', '#111111'],
  ['slate', 'Slate', '🪨', 'dark', '#272b30', '#aaa', '#ffffff', '#3a3f44', '#32383e', '#2e3338', '#495057', '#3a3f44', '#ffffff', '#1c1e22', '#ffffff', '#cccccc'],
  ['solar', 'Solar', '☀️', 'dark', '#002b36', '#839496', '#ffffff', '#b58900', '#073642', '#052f3b', '#2aa198', '#b58900', '#f0d78c', '#3d2e00', '#2aa198', '#58c9c1'],
  ['spacelab', 'Spacelab', '🚀', 'light', '#ffffff', '#444444', '#000000', '#446e9b', '#eeeeee', '#f8f9fa', '#dee2e6', '#446e9b', '#22374e', '#dae3ed', '#446e9b', '#335375'],
  ['superhero', 'Superhero', '🦸', 'dark', '#0f2537', '#ebebeb', '#ffffff', '#df691a', '#20374c', '#1a2f42', '#4e5d6c', '#df691a', '#f2a977', '#4a2208', '#df691a', '#eb8846'],
  ['united', 'United', '🟠', 'light', '#ffffff', '#333333', '#000000', '#e95420', '#f5f5f5', '#f8f9fa', '#dee2e6', '#e95420', '#772953', '#fbdcd0', '#e95420', '#c34113'],
  ['vapor', 'Vapor', '🕹️', 'dark', '#190831', '#32fbe2', '#ffffff', '#6f42c1', '#261046', '#210d3d', '#4c2a85', '#6f42c1', '#ea39b8', '#2a164f', '#32fbe2', '#82fdf0'],
  ['yeti', 'Yeti', '🏔️', 'light', '#ffffff', '#222222', '#000000', '#008cba', '#eeeeee', '#f8f9fa', '#dddddd', '#008cba', '#00465e', '#cce8f2', '#008cba', '#006687'],
  ['zephyr', 'Zephyr', '🍃', 'light', '#ffffff', '#495057', '#000000', '#3459e6', '#f1f3f5', '#f8f9fa', '#dee2e6', '#3459e6', '#172a73', '#d6defa', '#3459e6', '#1f42c7'],
  ['brite', 'Brite', '✨', 'light', '#ffffff', '#212529', '#000000', '#00b4d8', '#eef8fb', '#f8f9fa', '#cdeaf2', '#00b4d8', '#005a6c', '#ccf0f7', '#00b4d8', '#008ca8']
];

const TEMAS_BOOTSWATCH = CATALOGO_BOOTSWATCH.map((item, idx) => {
  const [slug, nome, icone, modoBase, ...cores] = item;
  return { slug, nome: `Bootswatch ${nome}`, icone, modoBase, ordem: 10 + idx, padraoSistema: 0, ativo: 1, variaveis: gerarTokens(...cores) };
});

async function garantirTabelaTemas(conexao) {
  await conexao.query(CREATE_TEMAS_TABLE_SQL);
  for (const t of TEMAS_PADRAO) {
    await conexao.query(
      `INSERT INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         ordem = VALUES(ordem), variaveis_json = IF(padrao_sistema = 1, VALUES(variaveis_json), variaveis_json)`,
      [t.slug, t.nome, t.icone, t.modoBase, JSON.stringify(t.variaveis), t.ordem, t.padraoSistema, t.ativo]
    );
  }
  for (const b of TEMAS_BOOTSWATCH) {
    await conexao.query(
      `INSERT IGNORE INTO temas_sistema (slug, nome, icone, modo_base, variaveis_json, ordem, padrao_sistema, ativo)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
      [b.slug, b.nome, b.icone, b.modoBase, JSON.stringify(b.variaveis), b.ordem]
    );
  }
}

module.exports = { TEMAS_PADRAO, CREATE_TEMAS_TABLE_SQL, garantirTabelaTemas, gerarTokens };