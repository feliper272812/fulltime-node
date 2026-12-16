/* =========================================================
  ARQUIVO: private/js/creditos-schema.js

  SCHEMA MYSQL E CARGA INICIAL DO MÓDULO DE CRÉDITOS E APOIADORES

  Tecnologias:
- Node.js
- MySQL 8.0+ / MariaDB (mysql2/promise)

  Tema:
- Não aplicável

  Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const CREATE_TABLE_CREDITOS_SQL = `
CREATE TABLE IF NOT EXISTS creditos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  descricao TEXT NOT NULL,
  logotipo VARCHAR(255) DEFAULT NULL,
  ordem INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const APOIADORES_INICIAIS = [
  {
    nome: 'FullTime Technology',
    descricao: 'Idealizadora, mantenedora e desenvolvedora principal da arquitetura modular portável e das soluções de gestão, comunicação e produtividade do ecossistema FullTime.',
    logotipo: '/images/Logotipos/logo-fulltime.png',
    ordem: 1
  },
  {
    nome: 'ASL - Associação Software Livre',
    descricao: 'Entidade referência na promoção, difusão e fortalecimento da cultura do Software Livre, incentivando o desenvolvimento colaborativo, o conhecimento aberto e a liberdade tecnológica.',
    logotipo: '/images/Logotipos/asl.png',
    ordem: 2
  },
  {
    nome: 'SESC',
    descricao: 'Serviço Social do Comércio — instituição dedicada ao bem-estar social, educação, cultura, saúde e lazer, contribuindo para o desenvolvimento humano e comunitário.',
    logotipo: '',
    ordem: 3
  },
  {
    nome: 'SENAC',
    descricao: 'Serviço Nacional de Aprendizagem Comercial — referência nacional em educação profissional e capacitação tecnológica, formando talentos e impulsionando a inovação.',
    logotipo: '',
    ordem: 4
  }
];

async function inicializarTabelaCreditos(pool) {
  await pool.query(CREATE_TABLE_CREDITOS_SQL);
  const [rows] = await pool.query('SELECT COUNT(*) AS total FROM creditos');
  if (rows[0].total === 0) {
    for (const item of APOIADORES_INICIAIS) {
      await pool.query(
        'INSERT INTO creditos (nome, descricao, logotipo, ordem) VALUES (?, ?, ?, ?)',
        [item.nome, item.descricao, item.logotipo || null, item.ordem]
      );
    }
  }
}

module.exports = {
  CREATE_TABLE_CREDITOS_SQL,
  inicializarTabelaCreditos
};