const _pathCore = require('path');
const _fsCore = require('fs');
const _satRoot = _pathCore.resolve(__dirname, '..', '..');
const _coreDir = _pathCore.resolve(_satRoot, '..', 'fulltime-core');
const _sharedMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'private', 'js', 'shared'))
  : require('fulltime-core/utils/shared');
const _sharedCore = typeof _sharedMod.criarShared === 'function' ? _sharedMod.criarShared(_satRoot) : _sharedMod;
/* =========================================================
   ARQUIVO: private/js/fornecedores-utils.js
   Regras exclusivas de Fornecedores (Normalizacao e CNPJ Ficticio)
   Depende de: private/js/shared.js
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const {
  ESTADOS,
  textoCampo,
  dataISO,
  normalizarCNPJ,
  calcularDigitoCNPJ,
  validarCNPJ,
  formatarCNPJ
} = _sharedCore;

function normalizarFornecedor(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('Registro de fornecedor inválido.');
  }

  const cnpj = normalizarCNPJ(textoCampo(dados, Array.of('cnpj', 'documento'), 20, 'CNPJ'));
  if (!validarCNPJ(cnpj)) {
    throw new Error('Informe um CNPJ válido.');
  }

  const razaoSocial = textoCampo(dados, Array.of('razaoSocial', 'nomeRazao', 'razao'), 200, 'razão social');
  if (!razaoSocial) {
    throw new Error('Informe a razão social.');
  }

  let id = null;
  if (dados.id !== undefined && dados.id !== null && dados.id !== '') {
    id = Number(dados.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new Error('O ID do fornecedor é inválido.');
    }
  }

  const estado = textoCampo(dados, 'estado', 2, 'estado').toUpperCase();
  if (estado && !ESTADOS.includes(estado)) {
    throw new Error('Informe uma UF válida.');
  }

  const agora = new Date().toISOString();

  return {
    id,
    razaoSocial,
    cnpj,
    cnpjValido: true,
    nomeFantasia: textoCampo(dados, Array.of('nomeFantasia', 'fantasia'), 200, 'nome fantasia'),
    ie: textoCampo(dados, Array.of('ie', 'inscricaoEstadual'), 30, 'inscrição estadual'),
    dataAbertura: dataISO(textoCampo(dados, 'dataAbertura', 40, 'data de abertura'), 'data de abertura', true),
    porte: textoCampo(dados, 'porte', 60, 'porte'),
    regimeTributario: textoCampo(dados, 'regimeTributario', 80, 'regime tributário'),
    nomeResponsavel: textoCampo(dados, Array.of('nomeResponsavel', 'responsavel'), 200, 'responsável'),
    cargo: textoCampo(dados, 'cargo', 100, 'cargo'),
    telefone: textoCampo(dados, 'telefone', 30, 'telefone'),
    celular: textoCampo(dados, 'celular', 30, 'celular'),
    email: textoCampo(dados, 'email', 254, 'e-mail'),
    cep: textoCampo(dados, 'cep', 9, 'CEP'),
    rua: textoCampo(dados, Array.of('rua', 'endereco'), 255, 'rua'),
    numero: textoCampo(dados, 'numero', 40, 'número'),
    bairro: textoCampo(dados, 'bairro', 150, 'bairro'),
    cidade: textoCampo(dados, 'cidade', 150, 'cidade'),
    estado,
    observacoes: textoCampo(dados, Array.of('observacoes', 'obs'), 10000, 'observações'),
    dataCadastro: dataISO(dados.dataCadastro, 'data de cadastro') || agora,
    dataAlteracao: dataISO(dados.dataAlteracao, 'data de alteração') || agora
  };
}

function gerarCNPJFicticio(ocupados = new Set()) {
  const p1 = Array.of(5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
  const p2 = Array.of(6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
  for (let sequencia = 1; sequencia <= 999999; sequencia++) {
    const base = `FTFORN${String(sequencia).padStart(6, '0')}`;
    const primeiroDigito = calcularDigitoCNPJ(base, p1);
    const segundoDigito = calcularDigitoCNPJ(`${base}${primeiroDigito}`, p2);
    const cnpj = `${base}${primeiroDigito}${segundoDigito}`;
    if (!ocupados.has(cnpj) && validarCNPJ(cnpj)) return cnpj;
  }
  throw new Error('Não foi possível gerar um CNPJ fictício exclusivo.');
}

module.exports = {
  normalizarFornecedor,
  gerarCNPJFicticio,
  normalizarCNPJ,
  validarCNPJ,
  formatarCNPJ
};