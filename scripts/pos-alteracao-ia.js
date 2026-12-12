/* =========================================================
  ARQUIVO: scripts/pos-alteracao-ia.js
  GATILHO PÓS-ALTERAÇÃO PARA AGENTES IA, SKILLS E MCPS
  Tecnologias: Node.js
  Tema: Não aplicável
  Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const raiz = path.resolve(__dirname, '..');
const nodeBin = process.execPath;

function rodar(cmd, args) {
  return execFileSync(cmd, args, { cwd: raiz, encoding: 'utf8', stdio: 'pipe' });
}

const status = rodar('git', ['status', '--porcelain']).split(/\r?\n/).filter(Boolean);
const alterados = status.map((l) => l.slice(3).trim().replace(/^"|"$/g, ''));

let alterouIA = false;
let alterouEstrutura = false;
let alterouReadme = false;

for (const rel of alterados) {
  const abs = path.join(raiz, rel);
  if (rel.endsWith('.js') && fs.existsSync(abs)) {
    execFileSync(nodeBin, ['--check', abs], { stdio: 'inherit' });
    console.log(`[OK] Sintaxe validada: ${rel}`);
  }
  if (rel.startsWith('.github/skills') || rel.startsWith('.vscode/mcp.json') || rel === '.clinerules') {
    alterouIA = true;
    alterouEstrutura = true;
  }
  if (rel.startsWith('routes/') || rel.startsWith('scripts/') || rel.startsWith('private/js/')) {
    alterouEstrutura = true;
  }
  if (rel.toLowerCase().endsWith('readme.md')) {
    alterouReadme = true;
  }
}

const scriptManual = path.join(__dirname, 'atualizar-manual-ia.js');
if (alterouIA && fs.existsSync(scriptManual)) {
  execFileSync(nodeBin, [scriptManual], { cwd: raiz, stdio: 'inherit' });
}

if (alterouEstrutura && !alterouReadme) {
  console.log('[LEMBRETE] Houve alteracoes estruturais/IA. Deseja atualizar os README.md no host (C:\\Projetos), no pendrive (D:\\dev) e no GitHub?');
}

const scriptCommits = path.join(__dirname, 'extrair-commits.js');
if (process.argv.includes('--commits') && fs.existsSync(scriptCommits)) {
  execFileSync(nodeBin, [scriptCommits], { cwd: raiz, stdio: 'inherit' });
}

console.log('[OK] Gatilho pos-alteracao concluido com sucesso.');