/* =========================================================
   ARQUIVO: public/js/cadFornecedores.js
   Lógica de frontend do Cadastro de Fornecedores (Máscaras e Validação CNPJ)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const cnpjInput = document.getElementById('cnpj');
const formFornecedor = document.getElementById('formFornecedor');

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
    if (cnpj.length > 12) {
        cnpjInput.value = `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
    } else if (cnpj.length > 8) {
        cnpjInput.value = `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8)}`;
    } else if (cnpj.length > 5) {
        cnpjInput.value = `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5)}`;
    } else if (cnpj.length > 2) {
        cnpjInput.value = `${cnpj.slice(0, 2)}.${cnpj.slice(2)}`;
    } else {
        cnpjInput.value = cnpj;
    }
}

function mascararIE() {
    let valor = document.getElementById('ie').value.replace(/\D/g, '').slice(0, 9);
    if (valor.length > 3) valor = `${valor.slice(0, 3)}/${valor.slice(3)}`;
    document.getElementById('ie').value = valor;
}

function mascararTelefone() {
    let valor = document.getElementById('telefone').value.replace(/\D/g, '').slice(0, 10);
    if (valor.length > 6) valor = `(${valor.slice(0, 2)}) ${valor.slice(2, 6)}-${valor.slice(6)}`;
    else if (valor.length > 2) valor = `(${valor.slice(0, 2)}) ${valor.slice(2)}`;
    else if (valor) valor = `(${valor}`;
    document.getElementById('telefone').value = valor;
}

function mascararCelular() {
    let valor = document.getElementById('celular').value.replace(/\D/g, '').slice(0, 11);
    if (valor.length > 7) valor = `(${valor.slice(0, 2)}) ${valor.slice(2, 7)}-${valor.slice(7)}`;
    else if (valor.length > 2) valor = `(${valor.slice(0, 2)}) ${valor.slice(2)}`;
    else if (valor) valor = `(${valor}`;
    document.getElementById('celular').value = valor;
}

function mascararCEP() {
    let valor = document.getElementById('cep').value.replace(/\D/g, '').slice(0, 8);
    if (valor.length > 5) valor = `${valor.slice(0, 5)}-${valor.slice(5)}`;
    document.getElementById('cep').value = valor;
}

cnpjInput.addEventListener('input', mascararCNPJ);
document.getElementById('ie').addEventListener('input', mascararIE);
document.getElementById('telefone').addEventListener('input', mascararTelefone);
document.getElementById('celular').addEventListener('input', mascararCelular);
document.getElementById('cep').addEventListener('input', mascararCEP);

formFornecedor.addEventListener('submit', event => {
    if (!validarCNPJ(cnpjInput.value)) {
        event.preventDefault();
        alert('Informe um CNPJ válido.');
    }
});
