/* =========================================================
   ARQUIVO: fulltime-node/scripts/extrair-commits.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Define o caminho do arquivo de saída na raiz do projeto (um nível acima de /scripts)
const arquivoSaida = path.join(__dirname, '..', 'mensagens_commit.txt');

try {
  // Executa o git log forçando UTF-8 na saída e ordem cronológica (mais antigo primeiro)
  const commits = execSync('git -c i18n.logOutputEncoding=utf-8 log --reverse --pretty=format:"%B"', {
    encoding: 'utf8',
    cwd: path.join(__dirname, '..')
  });

  // Grava o arquivo em UTF-8 garantindo a preservação de toda a acentuação
  fs.writeFileSync(arquivoSaida, commits, { encoding: 'utf8' });

  console.log('\x1b[32m%s\x1b[0m', 'Sistema Pronto! Arquivo gerado em UTF-8 (mais antigo primeiro):');
  console.log('\x1b[36m%s\x1b[0m', arquivoSaida);
} catch (erro) {
  console.error('\x1b[31m%s\x1b[0m', 'Erro ao extrair mensagens de commit:', erro.message);
  process.exit(1);
}
