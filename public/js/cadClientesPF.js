/* =========================================================
   ARQUIVO: public/js/cadClientesPF.js
   Lógica de frontend do Cadastro de Clientes PF (Máscara e Validação de CPF)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const formClientePF = document.getElementById('formClientePF');
const cpfInput = document.getElementById('cpf');

function mascararCPF() {
    let valor = cpfInput.value.replace(/\D/g, '').slice(0, 11);
    if (valor.length > 9) valor = valor.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
    else if (valor.length > 6) valor = valor.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
    else if (valor.length > 3) valor = valor.replace(/(\d{3})(\d{1,3})/, '$1.$2');
    cpfInput.value = valor;
}

function validarCPF(valor) {
    const cpf = valor.replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    let soma = 0;
    for (let i = 0; i < 9; i++) soma += Number(cpf.at(i)) * (10 - i);
    let resto = soma % 11;
    const primeiro = resto < 2 ? 0 : 11 - resto;
    soma = 0;
    for (let i = 0; i < 10; i++) soma += Number(cpf.at(i)) * (11 - i);
    resto = soma % 11;
    const segundo = resto < 2 ? 0 : 11 - resto;
    return primeiro === Number(cpf.at(9)) && segundo === Number(cpf.at(10));
}

cpfInput.addEventListener('input', mascararCPF);

formClientePF.addEventListener('submit', event => {
    if (!validarCPF(cpfInput.value)) {
        event.preventDefault();
        alert('Informe um CPF válido.');
    }
});
