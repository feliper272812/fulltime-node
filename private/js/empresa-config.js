/* =========================================================
   ARQUIVO: fulltime-node/private/js/empresa-config.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
/* =========================================================
   ARQUIVO: private/js/empresa-config.js
   Leitura/gravação de empresas no MySQL e sincronização com .env
   ========================================================= */

const fs = require('fs');
const path = require('path');
const { EMPRESA_FULLTIME_PADRAO, garantirTabelaEmpresas } = require('./empresa-schema');

const DEFAULT_ENV_PATH = path.resolve(__dirname, '..', '..', '.env');
const CACHE_TTL_MS = 3000;

let cacheEmpresa = null;
let cacheExpiraEm = 0;

function limparCacheEmpresa() {
  cacheEmpresa = null;
  cacheExpiraEm = 0;
}

function sanitizarCaminhoLogotipo(valor, padrao) {
  const txt = String(valor || '').trim();
  if (!txt) return padrao;
  if (/^(\/images\/|https?:\/\/)/i.test(txt)) return txt.slice(0, 255);
  return padrao;
}

function normalizarLinhaEmpresa(row) {
  if (!row) {
    return {
      ...EMPRESA_FULLTIME_PADRAO,
      ativa: true
    };
  }
  return {
    id: Number(row.id) || 1,
    razaoSocial: String(row.razao_social || row.razaoSocial || EMPRESA_FULLTIME_PADRAO.razaoSocial).trim(),
    nomeFantasia: String(row.nome_fantasia || row.nomeFantasia || EMPRESA_FULLTIME_PADRAO.nomeFantasia).trim(),
    cnpj: String(row.cnpj || EMPRESA_FULLTIME_PADRAO.cnpj).trim(),
    telefone: String(row.telefone || '').trim(),
    email: String(row.email || '').trim(),
    cidade: String(row.cidade || '').trim(),
    uf: String(row.uf || '').trim().toUpperCase().slice(0, 2),
    logotipoSistema: sanitizarCaminhoLogotipo(row.logotipo_sistema || row.logotipoSistema, EMPRESA_FULLTIME_PADRAO.logotipoSistema),
    logotipoTerra: sanitizarCaminhoLogotipo(row.logotipo_terra || row.logotipoTerra, EMPRESA_FULLTIME_PADRAO.logotipoTerra),
    ativa: Boolean(Number(row.ativa))
  };
}

function obterFallbackEnv() {
  return {
    id: 1,
    razaoSocial: process.env.EMPRESA_RAZAO_SOCIAL || EMPRESA_FULLTIME_PADRAO.razaoSocial,
    nomeFantasia: process.env.EMPRESA_NOME_FANTASIA || EMPRESA_FULLTIME_PADRAO.nomeFantasia,
    cnpj: process.env.EMPRESA_CNPJ || EMPRESA_FULLTIME_PADRAO.cnpj,
    telefone: process.env.EMPRESA_TELEFONE || EMPRESA_FULLTIME_PADRAO.telefone,
    email: process.env.EMPRESA_EMAIL || EMPRESA_FULLTIME_PADRAO.email,
    cidade: process.env.EMPRESA_CIDADE || EMPRESA_FULLTIME_PADRAO.cidade,
    uf: process.env.EMPRESA_UF || EMPRESA_FULLTIME_PADRAO.uf,
    logotipoSistema: sanitizarCaminhoLogotipo(process.env.EMPRESA_LOGOTIPO_SISTEMA, EMPRESA_FULLTIME_PADRAO.logotipoSistema),
    logotipoTerra: sanitizarCaminhoLogotipo(process.env.EMPRESA_LOGOTIPO_TERRA, EMPRESA_FULLTIME_PADRAO.logotipoTerra),
    ativa: true
  };
}

function sincronizarEnvEmpresa(empresa, envFilePath = DEFAULT_ENV_PATH) {
  const dados = normalizarLinhaEmpresa(empresa);
  const mapaChaves = {
    EMPRESA_RAZAO_SOCIAL: dados.razaoSocial,
    EMPRESA_NOME_FANTASIA: dados.nomeFantasia,
    EMPRESA_CNPJ: dados.cnpj,
    EMPRESA_TELEFONE: dados.telefone,
    EMPRESA_EMAIL: dados.email,
    EMPRESA_CIDADE: dados.cidade,
    EMPRESA_UF: dados.uf,
    EMPRESA_LOGOTIPO_SISTEMA: dados.logotipoSistema,
    EMPRESA_LOGOTIPO_TERRA: dados.logotipoTerra
  };

  Object.assign(process.env, mapaChaves);

  let conteudoAtual = '';
  if (fs.existsSync(envFilePath)) {
    conteudoAtual = fs.readFileSync(envFilePath, 'utf8');
  }

  const linhas = conteudoAtual ? conteudoAtual.split(/\r?\n/) : [];
  const chavesAtualizadas = new Set();

  const novasLinhas = linhas.map((linha) => {
    const match = linha.match(/^\s*(EMPRESA_[A-Z_]+)\s*=/);
    if (match && Object.prototype.hasOwnProperty.call(mapaChaves, match[1])) {
      chavesAtualizadas.add(match[1]);
      return `${match[1]}=${mapaChaves[match[1]]}`;
    }
    return linha;
  });

  const faltantes = Object.keys(mapaChaves).filter((chave) => !chavesAtualizadas.has(chave));
  if (faltantes.length > 0) {
    if (novasLinhas.length > 0 && novasLinhas[novasLinhas.length - 1].trim() !== '') {
      novasLinhas.push('');
    }
    novasLinhas.push('# --- DADOS DA EMPRESA / INSTALACAO (WHITE-LABEL) ---');
    for (const chave of faltantes) {
      novasLinhas.push(`${chave}=${mapaChaves[chave]}`);
    }
  }

  let textoFinal = novasLinhas.join('\r\n');
  if (!textoFinal.endsWith('\r\n')) {
    textoFinal += '\r\n';
  }

  fs.writeFileSync(envFilePath, textoFinal, 'utf8');
  return dados;
}

async function obterEmpresaAtiva(conexao, options = {}) {
  const ignorarCache = Boolean(options.ignorarCache);
  const agora = Date.now();

  if (!ignorarCache && cacheEmpresa && agora < cacheExpiraEm) {
    return cacheEmpresa;
  }

  if (!conexao) {
    return obterFallbackEnv();
  }

  try {
    await garantirTabelaEmpresas(conexao);
    const [rows] = await conexao.query(
      'SELECT * FROM empresas WHERE ativa = 1 ORDER BY id ASC LIMIT 1'
    );
    const empresa = normalizarLinhaEmpresa(rows[0] || null);
    cacheEmpresa = empresa;
    cacheExpiraEm = agora + CACHE_TTL_MS;
    return empresa;
  } catch (err) {
    return obterFallbackEnv();
  }
}

async function listarEmpresas(conexao) {
  await garantirTabelaEmpresas(conexao);
  const [rows] = await conexao.query('SELECT * FROM empresas ORDER BY id ASC');
  return rows.map(normalizarLinhaEmpresa);
}

async function ativarEmpresaPorId(conexao, id, envFilePath = DEFAULT_ENV_PATH) {
  const idNum = Number(id);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new Error('ID de empresa inválido.');
  }

  await garantirTabelaEmpresas(conexao);
  const [rows] = await conexao.query('SELECT * FROM empresas WHERE id = ? LIMIT 1', [idNum]);
  if (!rows.length) {
    throw new Error('Empresa não encontrada.');
  }

  await conexao.query('UPDATE empresas SET ativa = CASE WHEN id = ? THEN 1 ELSE 0 END', [idNum]);
  limparCacheEmpresa();

  const empresaAtiva = normalizarLinhaEmpresa({ ...rows[0], ativa: 1 });
  sincronizarEnvEmpresa(empresaAtiva, envFilePath);
  return empresaAtiva;
}

async function salvarEmpresa(conexao, dadosEntrada, envFilePath = DEFAULT_ENV_PATH) {
  await garantirTabelaEmpresas(conexao);

  const idNum = dadosEntrada.id ? Number(dadosEntrada.id) : null;
  const razaoSocial = String(dadosEntrada.razaoSocial || '').trim();
  const nomeFantasia = String(dadosEntrada.nomeFantasia || '').trim();
  const cnpj = String(dadosEntrada.cnpj || '').trim();
  const telefone = String(dadosEntrada.telefone || '').trim();
  const email = String(dadosEntrada.email || '').trim();
  const cidade = String(dadosEntrada.cidade || '').trim();
  const uf = String(dadosEntrada.uf || '').trim().toUpperCase().slice(0, 2);
  const logotipoSistema = sanitizarCaminhoLogotipo(dadosEntrada.logotipoSistema, EMPRESA_FULLTIME_PADRAO.logotipoSistema);
  const logotipoTerra = sanitizarCaminhoLogotipo(dadosEntrada.logotipoTerra, EMPRESA_FULLTIME_PADRAO.logotipoTerra);
  const definirAtiva = dadosEntrada.ativa !== false;

  if (!razaoSocial || !nomeFantasia || !cnpj) {
    throw new Error('Razão Social, Nome Fantasia e CNPJ são obrigatórios.');
  }

  let empresaId = idNum;

  if (empresaId && Number.isInteger(empresaId) && empresaId > 0) {
    await conexao.query(
      `UPDATE empresas
          SET razao_social = ?, nome_fantasia = ?, cnpj = ?, telefone = ?, email = ?, cidade = ?, uf = ?,
              logotipo_sistema = ?, logotipo_terra = ?
        WHERE id = ?`,
      [razaoSocial, nomeFantasia, cnpj, telefone, email, cidade, uf, logotipoSistema, logotipoTerra, empresaId]
    );
  } else {
    const [resultado] = await conexao.query(
      `INSERT INTO empresas (razao_social, nome_fantasia, cnpj, telefone, email, cidade, uf, logotipo_sistema, logotipo_terra, ativa)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [razaoSocial, nomeFantasia, cnpj, telefone, email, cidade, uf, logotipoSistema, logotipoTerra]
    );
    empresaId = Number(resultado.insertId);
  }

  if (definirAtiva) {
    return ativarEmpresaPorId(conexao, empresaId, envFilePath);
  }

  limparCacheEmpresa();
  const [rows] = await conexao.query('SELECT * FROM empresas WHERE id = ? LIMIT 1', [empresaId]);
  return normalizarLinhaEmpresa(rows[0]);
}

module.exports = {
  limparCacheEmpresa,
  normalizarLinhaEmpresa,
  obterFallbackEnv,
  sincronizarEnvEmpresa,
  obterEmpresaAtiva,
  listarEmpresas,
  ativarEmpresaPorId,
  salvarEmpresa
};