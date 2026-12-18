/* =========================================================
   ARQUIVO: test/empresa-config.test.js
   Testes de persistência MySQL e sincronização .env das empresas
   ========================================================= */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { EMPRESA_FULLTIME_PADRAO } = require('@fulltime/core/private/js/empresa-schema');
const {
  sincronizarEnvEmpresa,
  obterEmpresaAtiva,
  listarEmpresas,
  salvarEmpresa,
  ativarEmpresaPorId,
  limparCacheEmpresa
} = require('@fulltime/core/private/js/empresa-config');

test('sincronizarEnvEmpresa atualiza apenas as chaves EMPRESA_* preservando o restante do .env', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fulltime-env-'));
  const envTemp = path.join(tempDir, '.env');

  fs.writeFileSync(
    envTemp,
    'NODE_ENV=production\r\nSESSION_SECRET=segredo123\r\nEMPRESA_NOME_FANTASIA=Antiga\r\nDB_NAME=fulltime_db\r\n',
    'utf8'
  );

  sincronizarEnvEmpresa(
    {
      id: 2,
      razaoSocial: 'Cliente Teste Ltda',
      nomeFantasia: 'Cliente Teste',
      cnpj: '45.723.174/0001-10',
      telefone: '(51) 99999-0000',
      email: 'teste@cliente.com.br',
      cidade: 'Porto Alegre',
      uf: 'RS'
    },
    envTemp
  );

  const resultado = fs.readFileSync(envTemp, 'utf8');
  assert.match(resultado, /SESSION_SECRET=segredo123/);
  assert.match(resultado, /DB_NAME=fulltime_db/);
  assert.match(resultado, /EMPRESA_NOME_FANTASIA=Cliente Teste/);
  assert.match(resultado, /EMPRESA_RAZAO_SOCIAL=Cliente Teste Ltda/);
  assert.match(resultado, /EMPRESA_CNPJ=45\.723\.174\/0001-10/);
  assert.match(resultado, /EMPRESA_CIDADE=Porto Alegre/);
});

test('empresa-config garante registro #1 FullTime Technology, permite cadastrar e alternar empresa ativa', async () => {
  const tabelaMock = [];
  let autoInc = 1;

  const conexaoMock = {
    async query(sql, params = []) {
      const q = String(sql).trim();
      if (q.startsWith('CREATE TABLE')) {
        return [[]];
      }
      if (q.startsWith('SELECT id FROM empresas WHERE id = 1')) {
        return [tabelaMock.filter((r) => r.id === 1)];
      }
      if (q.startsWith('INSERT INTO empresas (id,')) {
        tabelaMock.push({
          id: 1,
          razao_social: params[0],
          nome_fantasia: params[1],
          cnpj: params[2],
          telefone: params[3],
          email: params[4],
          cidade: params[5],
          uf: params[6],
          ativa: 1
        });
        autoInc = 2;
        return [{ insertId: 1 }];
      }
      if (q.startsWith('SELECT id FROM empresas WHERE ativa = 1')) {
        return [tabelaMock.filter((r) => r.ativa === 1)];
      }
      if (q.startsWith('UPDATE empresas SET ativa = CASE WHEN id = ?')) {
        const alvoId = Number(params[0]);
        for (const row of tabelaMock) {
          row.ativa = row.id === alvoId ? 1 : 0;
        }
        return [{ affectedRows: tabelaMock.length }];
      }
      if (q.startsWith('UPDATE empresas SET ativa = CASE WHEN id = 1')) {
        for (const row of tabelaMock) {
          row.ativa = row.id === 1 ? 1 : 0;
        }
        return [{ affectedRows: tabelaMock.length }];
      }
      if (q.startsWith('SELECT * FROM empresas WHERE ativa = 1')) {
        return [tabelaMock.filter((r) => r.ativa === 1)];
      }
      if (q.startsWith('SELECT * FROM empresas ORDER BY id ASC')) {
        return [[...tabelaMock].sort((a, b) => a.id - b.id)];
      }
      if (q.startsWith('SELECT * FROM empresas WHERE id = ?')) {
        return [tabelaMock.filter((r) => r.id === Number(params[0]))];
      }
      if (q.startsWith('INSERT INTO empresas (razao_social,')) {
        const novoId = autoInc++;
        tabelaMock.push({
          id: novoId,
          razao_social: params[0],
          nome_fantasia: params[1],
          cnpj: params[2],
          telefone: params[3],
          email: params[4],
          cidade: params[5],
          uf: params[6],
          ativa: 0
        });
        return [{ insertId: novoId }];
      }
      throw new Error(`Query não tratada no mock: ${q}`);
    }
  };

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fulltime-emp-'));
  const envTemp = path.join(tempDir, '.env');
  fs.writeFileSync(envTemp, 'NODE_ENV=test\r\n', 'utf8');

  delete process.env.EMPRESA_NOME_FANTASIA; delete process.env.EMPRESA_RAZAO_SOCIAL; delete process.env.EMPRESA_CNPJ; limparCacheEmpresa();

  // 1. Garante semente padrão #1 (FullTime Technology)
  const padrao = await obterEmpresaAtiva(conexaoMock, { ignorarCache: true });
  assert.equal(padrao.id, 1);
  assert.equal(padrao.nomeFantasia, EMPRESA_FULLTIME_PADRAO.nomeFantasia);

  // 2. Cadastra e ativa empresa #2
  const nova = await salvarEmpresa(
    conexaoMock,
    {
      razaoSocial: 'Mercado Modelo Ltda',
      nomeFantasia: 'Mercado Modelo',
      cnpj: '45.723.174/0001-10',
      telefone: '(51) 3344-5566',
      email: 'contato@mercadomodelo.com.br',
      cidade: 'Canoas',
      uf: 'RS',
      ativa: true
    },
    envTemp
  );
  assert.equal(nova.id, 2);
  assert.equal(nova.ativa, true);

  const lista = await listarEmpresas(conexaoMock);
  assert.equal(lista.length, 2);

  const envConteudo = fs.readFileSync(envTemp, 'utf8');
  assert.match(envConteudo, /EMPRESA_NOME_FANTASIA=Mercado Modelo/);

  // 3. Alterna de volta para empresa #1 (FullTime Technology)
  const reativada = await ativarEmpresaPorId(conexaoMock, 1, envTemp);
  assert.equal(reativada.id, 1);
  assert.equal(reativada.nomeFantasia, 'FullTime Technology');
});