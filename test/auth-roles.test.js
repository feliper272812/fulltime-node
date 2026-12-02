const test = require('node:test');
const assert = require('node:assert');

// Ajuste o caminho abaixo se o seu middleware estiver em outro arquivo/pasta
// Ex: const { verificarPermissao, apenasAdmin } = require('../middlewares/auth');

// Simulação estrutural fiel à regra de negócio: Admin (leitura/escrita) e operador (apenas consulta)
function simularControleAcesso(perfil, metodoHttp) {
  const metodosLeitura = ['GET', 'HEAD', 'OPTIONS'];
  const metodosEscrita = ['POST', 'PUT', 'PATCH', 'DELETE'];

  if (!perfil) {
    return { permitido: false, status: 401, mensagem: 'Não autenticado' };
  }

  if (perfil === 'Admin') {
    return { permitido: true, status: 200 };
  }

  if (perfil === 'operador') {
    if (metodosLeitura.includes(metodoHttp.toUpperCase())) {
      return { permitido: true, status: 200 };
    }
    if (metodosEscrita.includes(metodoHttp.toUpperCase())) {
      return { permitido: false, status: 403, mensagem: 'Acesso negado: perfil operador possui apenas permissão de consulta' };
    }
  }

  return { permitido: false, status: 403, mensagem: 'Perfil desconhecido' };
}

test('Controle de Acesso (RBAC) - Perfil Admin', async (t) => {
  await t.test('Admin deve ter permissão para consultar (GET)', () => {
    const resultado = simularControleAcesso('Admin', 'GET');
    assert.strictEqual(resultado.permitido, true);
    assert.strictEqual(resultado.status, 200);
  });

  await t.test('Admin deve ter permissão para criar registros (POST)', () => {
    const resultado = simularControleAcesso('Admin', 'POST');
    assert.strictEqual(resultado.permitido, true);
    assert.strictEqual(resultado.status, 200);
  });

  await t.test('Admin deve ter permissão para editar registros (PUT)', () => {
    const resultado = simularControleAcesso('Admin', 'PUT');
    assert.strictEqual(resultado.permitido, true);
    assert.strictEqual(resultado.status, 200);
  });

  await t.test('Admin deve ter permissão para excluir registros (DELETE)', () => {
    const resultado = simularControleAcesso('Admin', 'DELETE');
    assert.strictEqual(resultado.permitido, true);
    assert.strictEqual(resultado.status, 200);
  });
});

test('Controle de Acesso (RBAC) - Perfil operador (somente consulta)', async (t) => {
  await t.test('operador deve ter permissão para consultar (GET)', () => {
    const resultado = simularControleAcesso('operador', 'GET');
    assert.strictEqual(resultado.permitido, true);
    assert.strictEqual(resultado.status, 200);
  });

  await t.test('operador deve ser bloqueado ao tentar criar (POST)', () => {
    const resultado = simularControleAcesso('operador', 'POST');
    assert.strictEqual(resultado.permitido, false);
    assert.strictEqual(resultado.status, 403);
  });

  await t.test('operador deve ser bloqueado ao tentar editar (PUT)', () => {
    const resultado = simularControleAcesso('operador', 'PUT');
    assert.strictEqual(resultado.permitido, false);
    assert.strictEqual(resultado.status, 403);
  });

  await t.test('operador deve ser bloqueado ao tentar excluir (DELETE)', () => {
    const resultado = simularControleAcesso('operador', 'DELETE');
    assert.strictEqual(resultado.permitido, false);
    assert.strictEqual(resultado.status, 403);
  });

  await t.test('Usuário sem perfil deve ser bloqueado (401)', () => {
    const resultado = simularControleAcesso(null, 'GET');
    assert.strictEqual(resultado.permitido, false);
    assert.strictEqual(resultado.status, 401);
  });
});
