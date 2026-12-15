/* =========================================================
   ARQUIVO: fulltime-node/test/clientes-routes.test.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');

const caminhoRotasClientes = path.join(__dirname, '..', 'routes', 'clientes', 'index.js');

test('Estrutura e carregamento das rotas unificadas de clientes', async (t) => {
  await t.test('O arquivo routes/clientes/index.js deve existir', () => {
    const existe = fs.existsSync(caminhoRotasClientes);
    assert.strictEqual(existe, true, 'Arquivo routes/clientes/index.js não encontrado');
  });

  await t.test('O módulo routes/clientes/index.js deve exportar um Router válido do Express', () => {
    const clientesRouter = require(caminhoRotasClientes);
    assert.ok(clientesRouter, 'O router exportado não pode ser nulo ou indefinido');
    assert.strictEqual(typeof clientesRouter, 'function', 'O router do Express deve ser uma função middleware');
    assert.ok(Array.isArray(clientesRouter.stack), 'O router deve possuir uma pilha (stack) de rotas');
  });

  await t.test('O router unificado deve conter rotas registradas', () => {
    const clientesRouter = require(caminhoRotasClientes);
    assert.ok(clientesRouter.stack.length > 0, 'Nenhuma rota foi registrada no router de clientes');
  });
});
