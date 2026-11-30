/* =========================================================
   ARQUIVO: public/js/cadClientesPJ.js
   Lógica de frontend do Cadastro de Clientes PJ (Máscara e Validação CNPJ)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const cnpjInput = document.getElementById('cnpj');
const formClientePJ = document.getElementById('formClientePJ');

function normalizarCNPJ(valor) {
    return valor.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function validarCNPJ(valor) {
    const cnpj = normalizarCNPJ(valor);
    if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj) || /^([A-Z0-9])\1+$/.test(cnpj)) return false;
    const digito = (base, pesos) => {
        const soma = [...base].reduce((total, caractere, indice) => (
            total + (caractere.charCodeAt(0) - 48) * pesos.at(indice)
        ), 0);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };
    const pesos1 = Array.of(5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
    const pesos2 = Array.of(6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
    return digito(cnpj.slice(0, 12), pesos1) === Number(cnpj.at(12))
        && digito(cnpj.slice(0, 13), pesos2) === Number(cnpj.at(13));
}

function mascararCNPJ() {
    const cnpj = normalizarCNPJ(cnpjInput.value).slice(0, 14);
    cnpjInput.value = cnpj.length === 14
        ? `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`
        : cnpj;
}

cnpjInput.addEventListener('input', mascararCNPJ);

formClientePJ.addEventListener('submit', event => {
    const cnpj = normalizarCNPJ(cnpjInput.value);
    const original = normalizarCNPJ(cnpjInput.dataset.originalCnpj || '');
    if (!validarCNPJ(cnpj) && cnpj !== original) {
        event.preventDefault();
        alert('Informe um CNPJ válido. Um CNPJ legado inválido só pode ser mantido sem alteração.');
    }
});
