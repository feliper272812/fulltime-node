/* =========================================================
   ARQUIVO: test/ax-routes.test.js
   Testes automatizados das rotas Agent Experience (AX)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const http = require('node:http');
const { pool } = require('@fulltime/core/private/js/shared');

describe('Rotas Agent Experience (/api/ax)', () => {
  let server;
  let baseUrl;
  const tokenTeste = 'token-teste-ax-123456';
  let tokenAnterior;

  before(async () => {
    tokenAnterior = process.env.AX_AGENT_TOKEN;
    process.env.AX_AGENT_TOKEN = tokenTeste;

    const axRoutes = require('@fulltime/core/routes/axRoutes');
    const app = express();
    app.use('/api/ax', axRoutes);

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (tokenAnterior === undefined) {
      delete process.env.AX_AGENT_TOKEN;
    } else {
      process.env.AX_AGENT_TOKEN = tokenAnterior;
    }

    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }

    if (pool && typeof pool.end === 'function') {
      await Promise.race([
        pool.end().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 200)),
      ]);
    }
  });

  it('GET /api/ax/status deve retornar status online e lista de módulos', async () => {
    const res = await fetch(`${baseUrl}/api/ax/status`, {
      headers: { Connection: 'close' },
    });
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.sistema, 'fulltime-node');
    assert.equal(body.status, 'online');
    assert.ok(Array.isArray(body.modulosAtivos));
    assert.ok(body.modulosAtivos.length > 0);
  });

  it('GET /api/ax/manifest deve retornar contrato AX-Manifest/1.0', async () => {
    const res = await fetch(`${baseUrl}/api/ax/manifest`, {
      headers: { Connection: 'close' },
    });
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.protocolo, 'AX-Manifest/1.0');
    assert.equal(body.llmsTxt, '/llms.txt');
    assert.ok(Array.isArray(body.ferramentas));
  });

  it('GET /api/ax/schema deve rejeitar X-Agent-Token inválido com HTTP 401', async () => {
    const res = await fetch(`${baseUrl}/api/ax/schema`, {
      headers: { 'X-Agent-Token': 'token-errado', Connection: 'close' },
    });
    assert.equal(res.status, 401);

    const body = await res.json();
    assert.ok(body.erro);
  });

  it('GET /api/ax/schema deve rejeitar acesso anônimo sem token e sem sessão', async () => {
    const res = await fetch(`${baseUrl}/api/ax/schema`, {
      headers: { Connection: 'close' },
      redirect: 'manual',
    });
    assert.ok([302, 401, 403].includes(res.status));
  });
});
