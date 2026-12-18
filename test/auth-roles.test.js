/* =========================================================
   ARQUIVO: fulltime-node/test/auth-roles.test.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const test = require('node:test');
const assert = require('node:assert');
const { exigirPerfil } = require('@fulltime/core/private/js/shared');

// Helper para simular req, res e next do Express exatamente como o shared.js espera
function criarMockExpress({ perfil = null, acceptsJson = false, originalUrl = '/clientes/pf/novo' } = {}) {
  const req = {
    originalUrl,
    headers: acceptsJson ? { accept: 'application/json' } : { accept: 'text/html' },
    session: perfil ? { usuario: { id: 1, usuario: 'teste', perfil } } : {},
    accepts(tipo) {
      if (tipo === 'json' && acceptsJson) return 'json';
      if (tipo === 'html' && !acceptsJson) return 'html';
      return false;
    },
    get(header) {
      return this.headers[header.toLowerCase()] || '';
    }
  };

  let statusCode = 200;
  let contentType = null;
  let payload = null;
  let nextChamado = false;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    type(tipo) {
      contentType = tipo;
      return this;
    },
    json(data) {
      contentType = 'json';
      payload = data;
      return this;
    },
    send(data) {
      payload = data;
      return this;
    },
    redirect(url) {
      statusCode = 302;
      payload = url;
      return this;
    }
  };

  const next = () => {
    nextChamado = true;
  };

  return {
    req,
    res,
    next,
    resultado: () => ({ statusCode, contentType, payload, nextChamado })
  };
}

test('Middleware Real exigirPerfil (private/js/shared.js) - Perfil admin', async (t) => {
  await t.test('admin deve passar (next) em rotas exclusivas de admin', () => {
    const middleware = exigirPerfil('admin');
    const mock = criarMockExpress({ perfil: 'admin' });

    middleware(mock.req, mock.res, mock.next);
    const res = mock.resultado();

    assert.strictEqual(res.nextChamado, true);
    assert.strictEqual(res.statusCode, 200);
  });

  await t.test('admin deve passar (next) em rotas compartilhadas (admin, operador)', () => {
    const middleware = exigirPerfil('admin', 'operador');
    const mock = criarMockExpress({ perfil: 'admin' });

    middleware(mock.req, mock.res, mock.next);
    const res = mock.resultado();

    assert.strictEqual(res.nextChamado, true);
    assert.strictEqual(res.statusCode, 200);
  });
});

test('Middleware Real exigirPerfil (private/js/shared.js) - Perfil operador (consulta)', async (t) => {
  await t.test('operador deve passar (next) em rotas de consulta (admin, operador)', () => {
    const middleware = exigirPerfil('admin', 'operador');
    const mock = criarMockExpress({ perfil: 'operador', originalUrl: '/clientes/pf' });

    middleware(mock.req, mock.res, mock.next);
    const res = mock.resultado();

    assert.strictEqual(res.nextChamado, true);
    assert.strictEqual(res.statusCode, 200);
  });

  await t.test('operador deve ser bloqueado com status 403 HTML ao tentar acessar rota exclusiva de admin', () => {
    const middleware = exigirPerfil('admin');
    const mock = criarMockExpress({ perfil: 'operador', acceptsJson: false, originalUrl: '/clientes/pf/novo' });

    middleware(mock.req, mock.res, mock.next);
    const res = mock.resultado();

    assert.strictEqual(res.nextChamado, false);
    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.contentType, 'html');
    assert.ok(String(res.payload).includes('Acesso negado'));
  });

  await t.test('operador deve ser bloqueado com status 403 JSON em requisições de API', () => {
    const middleware = exigirPerfil('admin');
    const mock = criarMockExpress({ perfil: 'operador', acceptsJson: true, originalUrl: '/api/produtos' });

    middleware(mock.req, mock.res, mock.next);
    const res = mock.resultado();

    assert.strictEqual(res.nextChamado, false);
    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.contentType, 'json');
    assert.strictEqual(res.payload.mensagem, 'Acesso negado: seu perfil não possui permissão para esta ação.');
  });
});
