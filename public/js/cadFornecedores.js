/* =========================================================
   ARQUIVO: public/js/cadFornecedores.js
   Logica exclusiva do Cadastro de Fornecedores
   Depende de: public/js/utils.js (FTUtils)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const { validarCNPJ, mascararCNPJ, mascararIE, mascararTelefone, mascararCEP } = window.FTUtils;

const cnpjInput = document.getElementById('cnpj');
const formFornecedor = document.getElementById('formFornecedor');

if (cnpjInput) {
    cnpjInput.addEventListener('input', () => { cnpjInput.value = mascararCNPJ(cnpjInput.value); });
}

const ieInput = document.getElementById('ie');
if (ieInput) {
    ieInput.addEventListener('input', () => { ieInput.value = mascararIE(ieInput.value); });
}

['telefone', 'celular'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => { el.value = mascararTelefone(el.value); });
});

const cepInput = document.getElementById('cep');
if (cepInput) {
    cepInput.addEventListener('input', () => { cepInput.value = mascararCEP(cepInput.value); });
}

if (formFornecedor && cnpjInput) {
    formFornecedor.addEventListener('submit', event => {
        if (!validarCNPJ(cnpjInput.value)) {
            event.preventDefault();
            alert('Informe um CNPJ válido.');
        }
    });
}