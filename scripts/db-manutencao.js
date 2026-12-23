/* =========================================================
   ARQUIVO: fulltime-node/scripts/db-manutencao.js
   DESCRIÃ‡ÃƒO: CLI de Reset Operacional (ProduÃ§Ã£o) e Seed
              AutomÃ¡tico de Tabelas Vazias usando @fulltime/core.
   TECNOLOGIAS: Node.js (CommonJS), MySQL2/Promise, @fulltime/core
   AUTOR: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const path = require('path');

const satRoot = path.resolve(__dirname, '..');
const coreDir = path.resolve(satRoot, '..', 'fulltime-core');
const sharedMod = require(path.join(coreDir, 'private', 'js', 'shared'));
const shared = typeof sharedMod.criarShared === 'function' ? sharedMod.criarShared(satRoot) : sharedMod;
const { resetarTabelasOperacionais, validarEPopularVazias } = require(path.join(coreDir, 'private', 'js', 'db-lifecycle'));
const impCoreDir = path.join(coreDir, 'scripts', 'importers');

const TABELAS_OPERACIONAIS = [
  'orcamento_itens',
  'orcamentos',
  'ordens_servico',
  'clientes',
  'fornecedores',
  'produtos'
];

const MANIFESTO_SEEDS = [
  { tabela: 'clientes', script: path.join(impCoreDir, 'import-clientes-json.js') },
  { tabela: 'fornecedores', script: path.join(impCoreDir, 'import-fornecedores-json.js') },
  { tabela: 'produtos', script: path.join(impCoreDir, 'import-produtos-json.js') },
  { tabela: 'orcamentos', script: path.join(impCoreDir, 'import-orcamentos-json.js') },
  { tabela: 'ordens_servico', script: path.join(impCoreDir, 'import-ordens-servico-json.js') }
];

async function main() {
  const modo = process.argv[2] || 'validar-seed';
  const confirmar = process.argv.includes('--confirmar-limpeza');

  if (modo === 'reset-producao') {
    console.log('\n=== RESET OPERACIONAL DE PRODUÃ‡ÃƒO (PRESERVANDO NÃšCLEO/CONFIGURAÃ‡Ã•ES) ===');
    await resetarTabelasOperacionais(shared, TABELAS_OPERACIONAIS, { confirmar });
    console.log('\n[OK] Reset operacional concluÃ­do! Empresas, usuÃ¡rios e configuraÃ§Ãµes intactos.\n');
  } else if (modo === 'validar-seed') {
    console.log('\n=== VALIDAÃ‡ÃƒO E SEED AUTOMÃTICO DE TABELAS VAZIAS (AMBIENTE DE TESTES) ===');
    await validarEPopularVazias(shared, MANIFESTO_SEEDS);
    console.log('\n[OK] ValidaÃ§Ã£o e seed concluÃ­dos!\n');
  } else {
    throw new Error(`Modo desconhecido: "${modo}". Use "validar-seed" ou "reset-producao --confirmar-limpeza".`);
  }
}

main()
  .catch(err => { console.error('\n[ERRO]:', err.message); process.exitCode = 1; })
  .finally(async () => { if (shared.pool) await shared.pool.end(); });