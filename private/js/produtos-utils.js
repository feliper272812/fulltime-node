const _pathCore = require('path');
const _fsCore = require('fs');
const _satRoot = _pathCore.resolve(__dirname, '..', '..');
const _coreDir = _pathCore.resolve(_satRoot, '..', 'fulltime-core');
const _sharedMod = _fsCore.existsSync(_coreDir)
  ? require(_pathCore.join(_coreDir, 'private', 'js', 'shared'))
  : require('fulltime-core/utils/shared');
const _sharedCore = typeof _sharedMod.criarShared === 'function' ? _sharedMod.criarShared(_satRoot) : _sharedMod;
/* =========================================================
   ARQUIVO: private/js/produtos-utils.js
   Regras exclusivas de Produtos (Normalizacao e formatacao)
   Depende de: private/js/shared.js
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const { textoCampo: textoBase, dataISO } = _sharedCore;

function textoCampo(dados, nomes, maximo, rotulo, obrigatorio = false) {
  const texto = textoBase(dados, nomes, maximo, rotulo);
  if (obrigatorio && !texto) throw new Error(`Informe ${rotulo}.`);
  return texto;
}

function numeroCampo(valor, rotulo, casasDecimais) {
  if (valor === undefined || valor === null || valor === '') return 0;
  if (typeof valor !== 'number' && typeof valor !== 'string') {
    throw new Error(`O campo ${rotulo} é inválido.`);
  }
  const numero = Number(typeof valor === 'string' ? valor.replace(',', '.').trim() : valor);
  const limite = casasDecimais === 2 ? 9999999999.99 : 999999999.999;
  if (!Number.isFinite(numero) || numero < 0 || numero > limite) {
    throw new Error(`Informe um valor válido para ${rotulo}.`);
  }
  return Number(numero.toFixed(casasDecimais));
}

function normalizarProduto(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('Registro de produto inválido.');
  }

  let id = null;
  if (dados.id !== undefined && dados.id !== null && dados.id !== '') {
    id = Number(dados.id);
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('O ID do produto é inválido.');
  }

  const imagemBase64 = textoCampo(dados, Array.of('imagemBase64', 'imagem_base64'), 15 * 1024 * 1024, 'imagem');
  if (imagemBase64 && !/^data:image\/(?:png|jpe?g|gif|webp|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(imagemBase64)) {
    throw new Error('A imagem do produto deve estar em um formato válido.');
  }

  const agora = new Date().toISOString();
  return {
    id,
    codigo: textoCampo(dados, Array.of('codigo', 'Codigo'), 60, 'código', true),
    codigoBarras: textoCampo(dados, Array.of('codigoBarras', 'codBarras', 'codigo_barras'), 100, 'código de barras'),
    sku: textoCampo(dados, Array.of('sku', 'SKU'), 100, 'SKU'),
    nome: textoCampo(dados, Array.of('nome', 'nomeProduto', 'nome_produto'), 255, 'nome do produto', true),
    marca: textoCampo(dados, 'marca', 150, 'marca'),
    categoria: textoCampo(dados, 'categoria', 150, 'categoria'),
    unidade: textoCampo(dados, Array.of('unidade', 'unid'), 20, 'unidade') || 'UN',
    ncm: textoCampo(dados, 'ncm', 20, 'NCM'),
    cest: textoCampo(dados, 'cest', 20, 'CEST'),
    precoCusto: numeroCampo(dados.precoCusto ?? dados.preco_custo, 'preço de custo', 2),
    precoVenda: numeroCampo(dados.precoVenda ?? dados.preco_venda, 'preço de venda', 2),
    estoque: numeroCampo(dados.estoque, 'estoque', 3),
    estoqueMinimo: numeroCampo(dados.estoqueMinimo ?? dados.estoque_minimo, 'estoque mínimo', 3),
    status: textoCampo(dados, 'status', 20, 'status') || 'Ativo',
    descricao: textoCampo(dados, Array.of('descricao', 'descrição'), 10000, 'descrição'),
    imagemBase64,
    imagemNome: textoCampo(dados, Array.of('imagemNome', 'imagem_nome'), 255, 'nome da imagem'),
    local: textoCampo(dados, Array.of('local', 'localImagem', 'local_imagem'), 255, 'local da imagem'),
    nomeArquivoImagem: textoCampo(dados, Array.of('nomeArquivoImagem', 'nome_arquivo_imagem'), 255, 'arquivo da imagem'),
    dataCadastro: dataISO(dados.dataCadastro ?? dados.data_cadastro, 'data de cadastro') || agora,
    dataAlteracao: dataISO(dados.dataAlteracao ?? dados.data_alteracao, 'data de alteração') || agora
  };
}

function formatarMoeda(valor) {
  if (valor == null || valor === '') return '—';
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

module.exports = {
  normalizarProduto,
  formatarMoeda
};