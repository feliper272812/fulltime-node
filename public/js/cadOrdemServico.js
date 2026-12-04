/* =========================================================
   ARQUIVO: public/js/cadOrdemServico.js
   Lógica de frontend do Formulário de Ordens de Serviço (Cálculo e Validação)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const formularioOS = document.getElementById('formOrdemServico');
const valorTotalOS = document.getElementById('valorTotal');
const erroDesconto = document.getElementById('erroDesconto');

function atualizarTotalOS() {
    const maoDeObra = Math.round(Number(document.getElementById('maoDeObra').value || 0) * 100);
    const pecas = Math.round(Number(document.getElementById('pecas').value || 0) * 100);
    const desconto = Math.round(Number(document.getElementById('desconto').value || 0) * 100);
    valorTotalOS.value = Math.max(0, maoDeObra + pecas - desconto) / 100;
    erroDesconto.classList.toggle('d-none', desconto <= maoDeObra + pecas);
}

document.querySelectorAll('.valor-os').forEach(campo => campo.addEventListener('input', atualizarTotalOS));

formularioOS.addEventListener('submit', event => {
    atualizarTotalOS();
    if (!formularioOS.reportValidity()) {
        event.preventDefault();
        return;
    }
    if (!erroDesconto.classList.contains('d-none')) {
        event.preventDefault();
        document.getElementById('desconto').focus();
    }
});

formularioOS.addEventListener('reset', () => window.setTimeout(atualizarTotalOS, 0));

atualizarTotalOS();

const telOsInput = document.getElementById('telefone');
if (telOsInput && window.FTUtils) { telOsInput.addEventListener('input', () => { telOsInput.value = window.FTUtils.mascararTelefone(telOsInput.value); }); }
