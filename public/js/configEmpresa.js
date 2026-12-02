/* =========================================================
   ARQUIVO: public/js/configEmpresa.js
   Máscaras e validações de frontend para Configurações da Empresa
   Autor: Felipe Rodrigues - FullTime Technology
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const inputCnpj = document.getElementById('cnpj');
  const inputTelefone = document.getElementById('telefone');
  const inputUf = document.getElementById('uf');

  function formatarMascaraCnpj(valor) {
    const limpo = String(valor || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase().slice(0, 14);
    if (limpo.length <= 2) return limpo;
    if (limpo.length <= 5) return `${limpo.slice(0, 2)}.${limpo.slice(2)}`;
    if (limpo.length <= 8) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5)}`;
    if (limpo.length <= 12) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8)}`;
    return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8, 12)}-${limpo.slice(12, 14)}`;
  }

  function formatarMascaraTelefone(valor) {
    const digitos = String(valor || '').replace(/\D/g, '').slice(0, 11);
    if (digitos.length <= 2) return digitos;
    if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7, 11)}`;
  }

  if (inputCnpj) {
    inputCnpj.value = formatarMascaraCnpj(inputCnpj.value);
    inputCnpj.addEventListener('input', () => {
      inputCnpj.value = formatarMascaraCnpj(inputCnpj.value);
    });
  }

  if (inputTelefone) {
    inputTelefone.value = formatarMascaraTelefone(inputTelefone.value);
    inputTelefone.addEventListener('input', () => {
      inputTelefone.value = formatarMascaraTelefone(inputTelefone.value);
    });
  }

  if (inputUf) {
    inputUf.addEventListener('input', () => {
      inputUf.value = String(inputUf.value || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 2);
    });
  }
});