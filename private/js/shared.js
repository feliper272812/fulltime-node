/* =========================================================
   ARQUIVO: private/js/shared.js
   Configurações de banco (Pool MySQL), middlewares e helpers compartilhados (Backend)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const path = require('path');
const { createRequire } = require('module');

function criarShared(rootDir) {
  const projectRequire = createRequire(path.join(rootDir, 'package.json'));
  const mysql = projectRequire('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  port: Number(process.env.DB_PORT || 3306)
};

const DB_NAME = process.env.DB_NAME || 'fulltime_db';

if (!Number.isInteger(dbConfig.port) || dbConfig.port < 1 || dbConfig.port > 65535) {
  throw new Error(`DB_PORT inválida: ${process.env.DB_PORT}`);
}

if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) {
  throw new Error('DB_NAME deve conter apenas letras, números e sublinhados.');
}

const pool = mysql.createPool({
  ...dbConfig,
  database: DB_NAME,
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0
});

// Obtém uma conexão do pool mantendo compatibilidade com chamadas legadas de conn.end()
async function obterConexao() {
  const conn = await pool.getConnection();
  conn.end = async () => {
    conn.release();
  };
  return conn;
}

function exigirAutenticacao(req, res, next) {
  if (req.session && req.session.usuario) {
    return next();
  }
  return res.redirect('/');
}

function exigirPerfil(...perfisPermitidos) {
  const permitidos = perfisPermitidos.flat().map(p => String(p).toLowerCase());
  return (req, res, next) => {
    if (!req.session || !req.session.usuario) {
      return res.redirect('/');
    }
    const perfilAtual = String(req.session.usuario.perfil || 'operador').toLowerCase();
    if (permitidos.includes(perfilAtual)) {
      return next();
    }
    if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
      return res.status(403).json({
        sucesso: false,
        mensagem: 'Acesso negado: seu perfil não possui permissão para esta ação.'
      });
    }
    const destinoVolta = JSON.stringify(req.get('Referer') || res.locals?.backoffice?.rota || '/administracao');
    return res.status(403).type('html').send(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body><script>alert('Acesso negado: seu perfil não possui permissão para acessar esta área.'); if (window.history.length > 1) { window.history.back(); } else { window.location.href = ${destinoVolta}; }</script></body></html>`);
  };
}

function idValido(valor) {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function escaparCampoCSV(valor) {
  let texto = valor == null ? '' : String(valor);
  if (/^[\t\r\n ]*[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

const ESTADOS = Array.of(
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
);

function textoCampo(dados, nomes, maximo, rotulo) {
  const lista = Array.isArray(nomes) ? nomes : Array.of(nomes);
  const nome = lista.find(chave => dados[chave] !== undefined);
  const valor = nome ? dados[nome] : '';
  if (valor !== null && typeof valor !== 'string' && typeof valor !== 'number') {
    throw new Error(`O campo ${rotulo} é inválido.`);
  }
  const texto = valor == null ? '' : String(valor).trim();
  if (texto.length > maximo) {
    throw new Error(`O campo ${rotulo} excede o limite permitido.`);
  }
  return texto;
}

function numeroCampo(dados, nomes, rotulo, minimo = 0) {
  const lista = Array.isArray(nomes) ? nomes : Array.of(nomes);
  const nome = lista.find(chave => dados[chave] !== undefined);
  const bruto = nome ? dados[nome] : '';
  if (bruto === '' || bruto === null || bruto === undefined) return 0;
  const texto = typeof bruto === 'number' ? String(bruto) : String(bruto).trim().replace(/\./g, '').replace(',', '.');
  const num = Number(texto);
  if (!Number.isFinite(num) || num < minimo) {
    throw new Error(`O campo ${rotulo} é inválido.`);
  }
  return Number(num.toFixed(2));
}

function dataISO(valor, rotulo, apenasData = false) {
  if (valor == null || valor === '') return null;
  if (typeof valor !== 'string') throw new Error(`O campo ${rotulo} é inválido.`);
  if (apenasData) {
    const data = /^(\d{4}-\d{2}-\d{2})/.exec(valor);
    if (!data) throw new Error(`O campo ${rotulo} contém uma data inválida.`);
    const dataUTC = new Date(`${data[1]}T00:00:00.000Z`);
    if (Number.isNaN(dataUTC.getTime()) || dataUTC.toISOString().slice(0, 10) !== data[1]) {
      throw new Error(`O campo ${rotulo} contém uma data inválida.`);
    }
    return data[1];
  }
  const texto = valor.trim();
  const dataComHoraMySQL = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(texto);
  const data = new Date(dataComHoraMySQL ? texto.replace(' ', 'T') + 'Z' : texto);
  if (Number.isNaN(data.getTime())) throw new Error(`O campo ${rotulo} contém uma data inválida.`);
  return data.toISOString();
}

function dataHoraParaMySQL(valor) {
  return new Date(valor).toISOString().slice(0, 23).replace('T', ' ');
}

function dataHoraDoMySQL(valor) {
  if (!valor) return '';
  const texto = String(valor);
  return texto.endsWith('Z') ? texto : `${texto.replace(' ', 'T')}Z`;
}

function formatarDataBR(valor) {
  if (!valor) return '—';
  const data = String(valor).slice(0, 10);
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : String(valor);
}

function formatarDataHoraBR(valor) {
  if (!valor) return '—';
  const data = new Date(dataHoraDoMySQL(valor));
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function normalizarDocumento(valor) {
  return String(valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function calcularDigitoCPF(base, pesoInicial) {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function validarCPF(valor) {
  const cpf = normalizarDocumento(valor);
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false;
  return calcularDigitoCPF(cpf.slice(0, 9), 10) === Number(cpf[9])
    && calcularDigitoCPF(cpf.slice(0, 10), 11) === Number(cpf[10]);
}

function calcularDigitoCNPJ(base, pesos) {
  const soma = [...base].reduce((total, c, i) => total + (c.charCodeAt(0) - 48) * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function validarCNPJ(valor) {
  const cnpj = normalizarDocumento(valor);
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj) || /^([A-Z0-9])\1+$/.test(cnpj)) return false;
  const p1 = Array.of(5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
  const p2 = Array.of(6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
  return calcularDigitoCNPJ(cnpj.slice(0, 12), p1) === Number(cnpj[12])
    && calcularDigitoCNPJ(cnpj.slice(0, 13), p2) === Number(cnpj[13]);
}

function formatarDocumento(valor) {
  const doc = normalizarDocumento(valor);
  if (/^\d{11}$/.test(doc)) return doc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (/^[A-Z0-9]{12}\d{2}$/.test(doc)) return `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}`;
  return String(valor || '');
}


function normalizarBusca(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function resolverCamposBusca(raw, defs) {
  const todas = defs.map(c => c.chave);
  if (!raw) return todas;
  const arr = (Array.isArray(raw) ? raw : String(raw).split(',')).map(s => s.trim()).filter(s => todas.includes(s));
  return arr.length ? [...new Set(arr)] : todas;
}
function normalizarDocBusca(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function filtrarComContadores(registros, busca, rawCampos, defs) {
  const sel = resolverCamposBusca(rawCampos, defs);
  const termo = normalizarBusca(busca).trim();
  const termoDoc = normalizarDocBusca(busca);
  const contadores = {};
  const filtrados = !termo ? registros : registros.filter(reg => {
    let bateu = false;
    for (const d of defs) {
      const valBruto = d.val(reg);
      const ok = d.padrao === 'documento' && termoDoc.length >= 2
        ? normalizarDocBusca(valBruto).includes(termoDoc)
        : normalizarBusca(valBruto).includes(termo);
      if (ok) contadores[d.chave] = (contadores[d.chave] || 0) + 1;
      if (ok && sel.includes(d.chave)) bateu = true;
    }
    return bateu;
  });
  const opcoes = defs.map(d => ({ chave: d.chave, rotulo: d.rotulo, padrao: d.padrao || 'texto', ativo: sel.includes(d.chave), qtd: termo ? (contadores[d.chave] || 0) : undefined }));
  return { itens: filtrados, camposSelecionados: sel, opcoesCamposBusca: opcoes };
}

  return {
    resolverCamposBusca, filtrarComContadores, ESTADOS, dbConfig, DB_NAME, pool, obterConexao,
    exigirAutenticacao, exigirPerfil, idValido, escaparCampoCSV, textoCampo, numeroCampo,
    dataISO, dataHoraParaMySQL, dataHoraDoMySQL, formatarDataBR, formatarDataHoraBR,
    formatarMoeda, normalizarDocumento, normalizarCPF: normalizarDocumento, normalizarCNPJ: normalizarDocumento,
    calcularDigitoCPF, validarCPF, calcularDigitoCNPJ, validarCNPJ,
    formatarDocumento, formatarCPF: formatarDocumento, formatarCNPJ: formatarDocumento
  };
}

module.exports = { criarShared };


