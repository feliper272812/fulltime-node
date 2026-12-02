/* =========================================================
   ARQUIVO: scripts/selecionar-empresa.js
   Seleção/cadastro interativo da empresa ativa na inicialização
   Uso:
     node scripts/selecionar-empresa.js           (modo normal)
     node scripts/selecionar-empresa.js --novo    (nova instalação)
   ========================================================= */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const projectDir = path.resolve(__dirname, '..');
const envPath = path.join(projectDir, '.env');

if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const mysql = require('mysql2/promise');
const {
  listarEmpresas,
  ativarEmpresaPorId,
  salvarEmpresa,
  obterEmpresaAtiva
} = require('../private/js/empresa-config');

const isNovo = process.argv.includes('--novo');

function perguntar(rl, texto) {
  return new Promise((resolve) => {
    rl.question(texto, (resposta) => resolve(String(resposta || '').trim()));
  });
}

function perguntarComTimeout(rl, texto, timeoutMs = 6000) {
  return new Promise((resolve) => {
    let finalizado = false;
    const timer = setTimeout(() => {
      if (!finalizado) {
        finalizado = true;
        process.stdout.write('\n');
        resolve('');
      }
    }, timeoutMs);

    rl.question(texto, (resposta) => {
      if (!finalizado) {
        finalizado = true;
        clearTimeout(timer);
        resolve(String(resposta || '').trim());
      }
    });
  });
}

async function main() {
  const dbName = process.env.DB_NAME || 'fulltime_db';
  const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  };

  let conexao;
  try {
    conexao = await mysql.createConnection(dbConfig);
    await conexao.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conexao.changeUser({ database: dbName });

    if (isNovo) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      console.log('');
      console.log('============================================================');
      console.log(' CONFIGURACAO DE EMPRESA - NOVA INSTALACAO');
      console.log(' Registro 1 garantido: FullTime Technology (padrao)');
      console.log('============================================================');

      const opcao = await perguntar(
        rl,
        'Deseja cadastrar uma nova empresa agora? [S] Sim / [N] Usar FullTime Technology (padrao N): '
      );

      if (opcao.toUpperCase() === 'S') {
        const razaoSocial = await perguntar(rl, 'Razao Social da Empresa: ');
        const nomeFantasia = await perguntar(rl, 'Nome Fantasia: ');
        const cnpj = await perguntar(rl, 'CNPJ (ex: 45.723.174/0001-10): ');
        const telefone = await perguntar(rl, 'Telefone (opcional): ');
        const email = await perguntar(rl, 'E-mail (opcional): ');
        const cidade = await perguntar(rl, 'Cidade (ex: Canoas): ');
        const uf = await perguntar(rl, 'UF (ex: RS): ');

        if (razaoSocial && nomeFantasia && cnpj) {
          const salva = await salvarEmpresa(
            conexao,
            {
              razaoSocial,
              nomeFantasia,
              cnpj,
              telefone,
              email,
              cidade,
              uf,
              ativa: true
            },
            envPath
          );
          console.log(`[OK] Empresa #${salva.id} (${salva.nomeFantasia}) salva no MySQL, ativada e gravada no .env!`);
        } else {
          const padrao = await ativarEmpresaPorId(conexao, 1, envPath);
          console.log(`[AVISO] Campos obrigatorios vazios. Mantida empresa #1 (${padrao.nomeFantasia}) no MySQL e .env.`);
        }
      } else {
        const padrao = await ativarEmpresaPorId(conexao, 1, envPath);
        console.log(`[OK] Empresa #1 (${padrao.nomeFantasia}) ativada no MySQL e gravada no .env.`);
      }

      rl.close();
      await conexao.end();
      return;
    }

    // Modo normal de inicialização
    const empresas = await listarEmpresas(conexao);
    const ativaAtual = await obterEmpresaAtiva(conexao, { ignorarCache: true });

    if (empresas.length <= 1) {
      await ativarEmpresaPorId(conexao, ativaAtual.id, envPath);
      console.log(`[OK] Empresa ativa: #${ativaAtual.id} - ${ativaAtual.nomeFantasia} (CNPJ: ${ativaAtual.cnpj})`);
      await conexao.end();
      return;
    }

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log('');
    console.log('============================================================');
    console.log(' SELECIONE A EMPRESA PARA ESTA INICIALIZACAO');
    console.log('============================================================');
    for (const emp of empresas) {
      const marca = emp.ativa ? ' [ATIVA]' : '';
      console.log(`  [${emp.id}] ${emp.nomeFantasia} (${emp.razaoSocial} - CNPJ: ${emp.cnpj})${marca}`);
    }
    console.log('------------------------------------------------------------');

    const escolha = await perguntarComTimeout(
      rl,
      `Digite o numero da empresa ou Enter para manter [${ativaAtual.id} - ${ativaAtual.nomeFantasia}] (6s): `,
      6000
    );

    rl.close();

    const idEscolhido = Number(escolha);
    if (escolha && Number.isInteger(idEscolhido) && empresas.some((e) => e.id === idEscolhido)) {
      const ativada = await ativarEmpresaPorId(conexao, idEscolhido, envPath);
      console.log(`[OK] Empresa alterada para #${ativada.id} - ${ativada.nomeFantasia} e sincronizada no .env!`);
    } else {
      await ativarEmpresaPorId(conexao, ativaAtual.id, envPath);
      console.log(`[OK] Mantida empresa #${ativaAtual.id} - ${ativaAtual.nomeFantasia}.`);
    }

    await conexao.end();
  } catch (err) {
    console.error(`[AVISO] Nao foi possivel consultar empresas no MySQL na inicializacao: ${err.message}`);
    if (conexao) {
      try { await conexao.end(); } catch (_) {}
    }
  }
}

main();