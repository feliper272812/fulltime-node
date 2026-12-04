/* =========================================================
   ARQUIVO: public/js/utils.js
   Biblioteca global de mascaras, validacoes e formatacoes (Frontend)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

function normalizarDocumento(valor) {
    return String(valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function validarCPF(valor) {
    const cpf = normalizarDocumento(valor);
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false;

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

function validarCNPJ(valor) {
    const cnpj = normalizarDocumento(valor);
    if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj) || /^([A-Z0-9])\1+$/.test(cnpj)) return false;

    const digito = (base, pesos) => {
        const soma = [...base].reduce((total, c, i) => total + (c.charCodeAt(0) - 48) * pesos.at(i), 0);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const p1 = Array.of(5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
    const p2 = Array.of(6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2);
    return digito(cnpj.slice(0, 12), p1) === Number(cnpj.at(12))
        && digito(cnpj.slice(0, 13), p2) === Number(cnpj.at(13));
}

function mascararDocumentoValor(valor) {
    const doc = normalizarDocumento(valor).slice(0, 14);
    const contemLetras = /[A-Z]/.test(doc);

    if (!contemLetras && doc.length <= 11) {
        if (doc.length > 9) return doc.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
        if (doc.length > 6) return doc.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
        if (doc.length > 3) return doc.replace(/(\d{3})(\d{1,3})/, '$1.$2');
        return doc;
    }

    if (doc.length > 12) return `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}`;
    if (doc.length > 8) return `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8)}`;
    if (doc.length > 5) return `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5)}`;
    if (doc.length > 2) return `${doc.slice(0, 2)}.${doc.slice(2)}`;
    return doc;
}

function mascararCPF(valor) {
    const cpf = String(valor || '').replace(/\D/g, '').slice(0, 11);
    if (cpf.length > 9) return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
    if (cpf.length > 6) return cpf.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
    if (cpf.length > 3) return cpf.replace(/(\d{3})(\d{1,3})/, '$1.$2');
    return cpf;
}

function mascararCNPJ(valor) {
    const cnpj = normalizarDocumento(valor).slice(0, 14);
    if (cnpj.length > 12) return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
    if (cnpj.length > 8) return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8)}`;
    if (cnpj.length > 5) return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5)}`;
    if (cnpj.length > 2) return `${cnpj.slice(0, 2)}.${cnpj.slice(2)}`;
    return cnpj;
}

function mascararTelefone(valor) {
    const tel = String(valor || '').replace(/\D/g, '').slice(0, 11);
    if (tel.length > 10) return tel.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3');
    if (tel.length > 6) return tel.replace(/(\d{2})(\d{4})(\d{1,4})/, '($1) $2-$3');
    if (tel.length > 2) return tel.replace(/(\d{2})(\d{1,5})/, '($1) $2');
    return tel;
}

function mascararCEP(valor) {
    const cep = String(valor || '').replace(/\D/g, '').slice(0, 8);
    return cep.length > 5 ? cep.replace(/(\d{5})(\d{1,3})/, '$1-$2') : cep;
}

function formatarMoedaBR(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function escaparHTML(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function mascararIE(valor) {
    const limpo = String(valor || '').replace(/\D/g, '').slice(0, 9);
    return limpo.length > 3 ? `${limpo.slice(0, 3)}/${limpo.slice(3)}` : limpo;
}

function iniciarMoeda3D(idElemento = 'coinLogo') {
    const coin = document.getElementById(idElemento);
    if (!coin) return null;
    coin.addEventListener('click', () => coin.classList.toggle('pausada'));
    return coin;
}

window.FTUtils = {
    normalizarDocumento,
    normalizarCNPJ: normalizarDocumento,
    validarCPF,
    validarCNPJ,
    mascararDocumentoValor,
    mascararCPF,
    mascararCNPJ,
    mascararIE,
    mascararTelefone,
    mascararCelular: mascararTelefone,
    mascararCEP,
    formatarMoedaBR,
    escaparHTML,
    iniciarMoeda3D
};