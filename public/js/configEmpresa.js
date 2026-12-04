/* =========================================================
   ARQUIVO: public/js/configEmpresa.js
   Logica exclusiva da tela Configuracoes da Empresa
   Depende de: public/js/utils.js (FTUtils)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const { mascararCNPJ, mascararTelefone } = window.FTUtils;
  const inputCnpj = document.getElementById('cnpj');
  const inputTelefone = document.getElementById('telefone');
  const inputUf = document.getElementById('uf');

  if (inputCnpj) {
    inputCnpj.value = mascararCNPJ(inputCnpj.value);
    inputCnpj.addEventListener('input', () => {
      inputCnpj.value = mascararCNPJ(inputCnpj.value);
    });
  }

  if (inputTelefone) {
    inputTelefone.value = mascararTelefone(inputTelefone.value);
    inputTelefone.addEventListener('input', () => {
      inputTelefone.value = mascararTelefone(inputTelefone.value);
    });
  }

  if (inputUf) {
    inputUf.addEventListener('input', () => {
      inputUf.value = String(inputUf.value || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 2);
    });
  }
});