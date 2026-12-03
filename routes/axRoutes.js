/* =========================================================
   ARQUIVO: routes/axRoutes.js
   Camada de Agent Experience (AX) - Endpoints semânticos JSON para Agentes de IA
   Suporta Sessão Web (express-session) ou Header X-Agent-Token (.env)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { pool, DB_NAME, exigirAutenticacao } = require('../private/js/shared');

// Middleware híbrido: aceita X-Agent-Token válido (para Continue/Cline) OU sessão autenticada no navegador
function autorizarAgenteOuSessao(req, res, next) {
  const tokenRecebido = req.get('X-Agent-Token');
  const tokenConfigurado = process.env.AX_AGENT_TOKEN;

  if (tokenRecebido) {
    if (!tokenConfigurado) {
      return res.status(503).json({
        erro: 'AX_AGENT_TOKEN não configurado no arquivo .env do servidor.',
      });
    }

    const bufRecebido = Buffer.from(tokenRecebido, 'utf8');
    const bufConfigurado = Buffer.from(tokenConfigurado, 'utf8');

    const valido =
      bufRecebido.length === bufConfigurado.length &&
      crypto.timingSafeEqual(bufRecebido, bufConfigurado);

    if (valido) {
      req.isAgentRequest = true;
      return next();
    }

    return res.status(401).json({
      erro: 'Token de agente inválido (header X-Agent-Token).',
    });
  }

  // Sem header X-Agent-Token: exige sessão web autenticada padrão do sistema
  return exigirAutenticacao(req, res, next);
}

// 1. Endpoint de saúde e telemetria do sistema (público para descoberta e monitoramento)
router.get('/status', async (req, res) => {
  const inicio = Date.now();
  let mysqlStatus = 'desconectado';
  let latenciaMs = null;
  let totalTabelas = 0;

  try {
    if (pool) {
      await pool.query('SELECT 1');
      latenciaMs = Date.now() - inicio;
      mysqlStatus = 'online';

      const [rows] = await pool.query(
        'SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = ?',
        [DB_NAME],
      );
      totalTabelas = rows[0]?.total || 0;
    }
  } catch (err) {
    mysqlStatus = `erro: ${err.message}`;
  }

  res.json({
    sistema: 'fulltime-node',
    empresa: 'FullTime Technology',
    status: 'online',
    timestamp: new Date().toISOString(),
    uptimeSegundos: Math.floor(process.uptime()),
    bancoDados: {
      engine: 'MySQL',
      database: DB_NAME || 'fulltime',
      status: mysqlStatus,
      latenciaMs,
      totalTabelas,
    },
    modulosAtivos: [
      { nome: 'VideoChat WebRTC', rota: '/video-chat', tipo: 'tempo-real' },
      { nome: 'Apresentador PiP', rota: '/apresentador', tipo: 'tempo-real' },
      { nome: 'PDV', rota: '/pdv', tipo: 'erp' },
      { nome: 'Ordens de Serviço', rota: '/os', tipo: 'erp' },
      { nome: 'Produtos e Orçamentos', rota: '/', tipo: 'erp' },
      { nome: 'Fornecedores', rota: '/fornecedores', tipo: 'erp' },
      { nome: 'Conversor WebM/MP4', rota: '/conversor-webm-mp4', tipo: 'utilitario' },
      { nome: 'Remover Fundo', rota: '/remover-fundo', tipo: 'utilitario' },
      { nome: 'JSON Reader 5', rota: '/jsonreader5', tipo: 'utilitario' },
    ],
  });
});

// 2. Manifesto de capacidades AX (contrato estruturado para Agentes de IA)
router.get('/manifest', (req, res) => {
  res.json({
    protocolo: 'AX-Manifest/1.0',
    sistema: 'fulltime-node',
    llmsTxt: '/llms.txt',
    autenticacao: {
      metodosAceitos: ['express-session', 'header:X-Agent-Token'],
      rotasPublicas: ['/llms.txt', '/api/ax/status', '/api/ax/manifest'],
      rotasProtegidas: ['/api/ax/schema'],
    },
    ferramentas: [
      {
        id: 'verificar_status_sistema',
        metodo: 'GET',
        endpoint: '/api/ax/status',
        autenticacaoNecessaria: false,
        descricao: 'Retorna disponibilidade do servidor Node.js, conexão MySQL e lista de módulos.',
      },
      {
        id: 'inspecionar_schema_mysql',
        metodo: 'GET',
        endpoint: '/api/ax/schema',
        autenticacaoNecessaria: true,
        headerAlternativo: 'X-Agent-Token',
        descricao: 'Lista tabelas e colunas do banco MySQL sem expor registros confidenciais.',
      },
    ],
  });
});

// 3. Introspecção estrutural segura do MySQL (protegida por X-Agent-Token ou sessão web)
router.get('/schema', autorizarAgenteOuSessao, async (req, res) => {
  try {
    const [colunas] = await pool.query(
      `SELECT TABLE_NAME AS tabela, COLUMN_NAME AS coluna, DATA_TYPE AS tipo, IS_NULLABLE AS nulo, COLUMN_KEY AS chave
       FROM information_schema.columns
       WHERE table_schema = ?
       ORDER BY TABLE_NAME, ORDINAL_POSITION`,
      [DB_NAME],
    );

    const esquema = {};
    for (const item of colunas) {
      if (!esquema[item.tabela]) {
        esquema[item.tabela] = [];
      }
      esquema[item.tabela].push({
        coluna: item.coluna,
        tipo: item.tipo,
        nulo: item.nulo === 'YES',
        chave: item.chave || null,
      });
    }

    res.json({
      database: DB_NAME,
      autenticadoVia: req.isAgentRequest ? 'X-Agent-Token' : 'express-session',
      totalTabelas: Object.keys(esquema).length,
      tabelas: esquema,
    });
  } catch (err) {
    res.status(500).json({ erro: 'Falha ao consultar schema do MySQL', detalhe: err.message });
  }
});

module.exports = router;
