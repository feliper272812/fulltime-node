/* =========================================================
   ARQUIVO: public/js/clientes.js
   Logica exclusiva da tela de Clientes (Deteccao CPF/CNPJ e DOM PF/PJ)
   Depende de: public/js/utils.js (FTUtils)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

(function () {
    const utils = window.FTUtils || {};
    const normalizarDocumento = utils.normalizarDocumento || (v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    const validarCPF = utils.validarCPF || (() => false);
    const validarCNPJ = utils.validarCNPJ || (() => false);
    const mascararDocumentoValor = utils.mascararDocumentoValor || (v => String(v || ''));
    const mascararIE = utils.mascararIE || (v => String(v || ''));
    const mascararTelefone = utils.mascararTelefone || (v => String(v || ''));
    const mascararCEP = utils.mascararCEP || (v => String(v || ''));

    const formCliente = document.getElementById('formCliente');
    const documentoInput = document.getElementById('documento');
    const tipoBadge = document.getElementById('badgeTipoCliente');
    const blocoPF = document.getElementById('blocoPF');
    const blocoPJ = document.getElementById('blocoPJ');
    const seletorTipo = document.getElementById('tipoCliente');
    const labelTelefone = document.getElementById('labelTelefone');

    function analisarDocumento(valor) {
        const doc = normalizarDocumento(valor);
        const contemLetras = /[A-Z]/.test(doc);

        if (/^\d{11}$/.test(doc)) {
            return {
                tipo: 'PF',
                provavelTipo: 'PF',
                documento: doc,
                mascarado: mascararDocumentoValor(doc),
                valido: validarCPF(doc)
            };
        }

        if (/^[A-Z0-9]{12}\d{2}$/.test(doc)) {
            return {
                tipo: 'PJ',
                provavelTipo: 'PJ',
                documento: doc,
                mascarado: mascararDocumentoValor(doc),
                valido: validarCNPJ(doc)
            };
        }

        return {
            tipo: null,
            provavelTipo: (contemLetras || doc.length > 11) ? 'PJ' : 'PF',
            documento: doc,
            mascarado: mascararDocumentoValor(doc),
            valido: false
        };
    }

    function alternarEstadoBloco(container, ativo) {
        if (!container) return;
        if (ativo) {
            container.classList.remove('d-none');
            container.style.display = '';
        } else {
            container.classList.add('d-none');
            container.style.display = 'none';
        }
        container.querySelectorAll('input, select, textarea').forEach(campo => {
            campo.disabled = !ativo;
        });
    }

    function atualizarInterfacePorTipo(tipo) {
        const isPJ = String(tipo || '').toUpperCase() === 'PJ';
        const tipoFinal = isPJ ? 'PJ' : 'PF';

        alternarEstadoBloco(blocoPF, !isPJ);
        alternarEstadoBloco(blocoPJ, isPJ);

        if (seletorTipo && seletorTipo.value !== tipoFinal) {
            seletorTipo.value = tipoFinal;
        }

        if (tipoBadge) {
            tipoBadge.textContent = isPJ ? '🏢 Pessoa Jurídica (CNPJ)' : '👤 Pessoa Física (CPF)';
            tipoBadge.className = isPJ ? 'badge text-bg-primary fs-6' : 'badge text-bg-success fs-6';
        }

        if (labelTelefone) {
            labelTelefone.textContent = isPJ ? 'Telefone Comercial' : 'Telefone Residencial';
        }
    }

    function inicializarEstadoFormulario() {
        if (!documentoInput) return;
        const analiseInicial = analisarDocumento(documentoInput.value);
        if (documentoInput.value) {
            documentoInput.value = analiseInicial.mascarado;
        }
        const tipoInicial = (seletorTipo && seletorTipo.value)
            ? seletorTipo.value
            : analiseInicial.provavelTipo;
        atualizarInterfacePorTipo(tipoInicial);
    }

    if (documentoInput) {
        documentoInput.addEventListener('input', () => {
            const analise = analisarDocumento(documentoInput.value);
            documentoInput.value = analise.mascarado;
            if (analise.documento.length > 0) {
                atualizarInterfacePorTipo(analise.provavelTipo);
            }
        });
    }

    if (seletorTipo) {
        seletorTipo.addEventListener('change', () => {
            atualizarInterfacePorTipo(seletorTipo.value);
        });
    }

    const ieInput = document.getElementById('ie');
    if (ieInput) ieInput.addEventListener('input', () => { ieInput.value = mascararIE(ieInput.value); });

    ['telefone', 'celular'].forEach(id => {
        const campo = document.getElementById(id);
        if (campo) campo.addEventListener('input', () => { campo.value = mascararTelefone(campo.value); });
    });

    const cepInput = document.getElementById('cep');
    if (cepInput) cepInput.addEventListener('input', () => { cepInput.value = mascararCEP(cepInput.value); });

    if (formCliente && documentoInput) {
        formCliente.addEventListener('submit', event => {
            const analise = analisarDocumento(documentoInput.value);
            const original = normalizarDocumento(documentoInput.dataset.originalDocumento || '');

            if (!analise.tipo) {
                event.preventDefault();
                alert('Informe um CPF (11 dígitos) ou CNPJ (14 caracteres) completo.');
                documentoInput.focus();
                return;
            }

            if (!analise.valido && analise.documento !== original) {
                event.preventDefault();
                alert(
                    analise.tipo === 'PF'
                        ? 'Informe um CPF válido.'
                        : 'Informe um CNPJ válido. Um CNPJ legado inválido só pode ser mantido sem alteração.'
                );
                documentoInput.focus();
            }
        });
    }

    // Executa imediatamente (DOM ja esta carregado no final do body)
    inicializarEstadoFormulario();
})();