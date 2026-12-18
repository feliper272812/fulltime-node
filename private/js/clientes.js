const _pathCore = require('path');
const _fsCore = require('fs');
const _satRoot = _pathCore.resolve(__dirname, '..', '..');
const _coreDir = _pathCore.resolve(_satRoot, '..', 'fulltime-core');
const _sharedMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'private', 'js', 'shared'))
  : require('fulltime-core/utils/shared');
const _sharedCore = typeof _sharedMod.criarShared === 'function' ? _sharedMod.criarShared(_satRoot) : _sharedMod;
/* =========================================================
   ARQUIVO: private/js/clientes.js
   Regras exclusivas de Clientes (Deteccao CPF/CNPJ e Normalizacao PF/PJ)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const shared = _sharedCore;
const {
  ESTADOS,
  textoCampo,
  dataISO,
  normalizarDocumento,
  validarCPF,
  validarCNPJ,
  formatarDocumento,
  dataHoraParaMySQL,
  dataHoraDoMySQL,
  formatarDataBR
} = shared;

function analisarDocumento(valor) {
  const doc = normalizarDocumento(valor);

  if (/^\d{11}$/.test(doc)) {
    return {
      tipo: 'PF',
      documento: doc,
      documentoFormatado: formatarDocumento(doc),
      valido: validarCPF(doc)
    };
  }

  if (/^[A-Z0-9]{12}\d{2}$/.test(doc)) {
    return {
      tipo: 'PJ',
      documento: doc,
      documentoFormatado: formatarDocumento(doc),
      valido: validarCNPJ(doc)
    };
  }

  return {
    tipo: null,
    documento: doc,
    documentoFormatado: String(valor || ''),
    valido: false
  };
}

function normalizarCliente(dados, opcoes = {}) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('Registro de cliente inválido.');
  }

  const docBruto = textoCampo(dados, Array.of('documento', 'cpf', 'cnpj'), 20, 'CPF/CNPJ');
  const analise = analisarDocumento(docBruto);

  if (!analise.tipo) {
    throw new Error('Informe um CPF (11 dígitos) ou CNPJ (14 caracteres) válido.');
  }

  const documentoLegadoPermitido = opcoes.documentoLegadoPermitido
    ? normalizarDocumento(opcoes.documentoLegadoPermitido) === analise.documento
    : false;

  if (!analise.valido && !opcoes.permitirDocumentoInvalido && !documentoLegadoPermitido) {
    throw new Error(analise.tipo === 'PF' ? 'Informe um CPF válido.' : 'Informe um CNPJ válido.');
  }

  const isPF = analise.tipo === 'PF';
  const nomeRazao = textoCampo(
    dados,
    isPF ? Array.of('nomeRazao', 'nomeCompleto', 'nome') : Array.of('nomeRazao', 'razaoSocial', 'razao', 'nome'),
    200,
    isPF ? 'nome completo' : 'razão social'
  );

  if (!nomeRazao) {
    throw new Error(isPF ? 'Informe o nome completo.' : 'Informe a razão social.');
  }

  let id = null;
  if (dados.id !== undefined && dados.id !== null && dados.id !== '') {
    id = Number(dados.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new Error('O ID do cliente é inválido.');
    }
  }

  const estado = textoCampo(dados, 'estado', 2, 'estado').toUpperCase();
  if (estado && !ESTADOS.includes(estado)) {
    throw new Error('Informe uma UF válida.');
  }

  const agora = new Date().toISOString();

  return {
    id,
    tipo: analise.tipo,
    documento: analise.documento,
    documentoValido: analise.valido,
    nomeRazao,
    nomeFantasia: isPF ? '' : textoCampo(dados, Array.of('nomeFantasia', 'fantasia'), 200, 'nome fantasia'),
    dataNascimento: isPF
      ? dataISO(textoCampo(dados, Array.of('dataNascimento', 'dataNasc'), 40, 'data de nascimento'), 'data de nascimento', true)
      : null,
    rg: isPF ? textoCampo(dados, 'rg', 30, 'RG') : '',
    sexo: isPF ? textoCampo(dados, 'sexo', 20, 'sexo') : '',
    ie: isPF ? '' : textoCampo(dados, Array.of('ie', 'inscricaoEstadual'), 30, 'inscrição estadual'),
    dataAbertura: isPF
      ? null
      : dataISO(textoCampo(dados, 'dataAbertura', 40, 'data de abertura'), 'data de abertura', true),
    porte: isPF ? '' : textoCampo(dados, 'porte', 60, 'porte'),
    regimeTributario: isPF ? '' : textoCampo(dados, 'regimeTributario', 80, 'regime tributário'),
    nomeResponsavel: isPF ? '' : textoCampo(dados, Array.of('nomeResponsavel', 'responsavel'), 200, 'responsável'),
    cargo: isPF ? '' : textoCampo(dados, 'cargo', 100, 'cargo'),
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

function normalizarClientePJ(dados, opcoes = {}) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('Registro de pessoa jurídica inválido.');
  }
  const cnpj = normalizarDocumento(dados.cnpj ?? dados.documento);
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj)) {
    throw new Error('Informe um CNPJ válido.');
  }
  const res = normalizarCliente(
    { ...dados, documento: cnpj, nomeRazao: dados.razaoSocial ?? dados.nomeRazao },
    opcoes
  );
  return {
    ...res,
    cnpj: res.documento,
    cnpjValido: res.documentoValido,
    razaoSocial: res.nomeRazao
  };
}

module.exports = {
  ...shared,
  analisarDocumento,
  normalizarCliente,
  normalizarClientePJ
};