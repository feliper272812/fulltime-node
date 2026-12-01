/* =========================================================
   ARQUIVO: public/js/frenteDeCaixa.js
   Inicialização de layout e foco da Frente de Caixa (PDV)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
    const containerDireito = document.getElementById('carrinho-container');
    if (containerDireito) {
        containerDireito.style.setProperty('padding-bottom', '45px', 'important');
    }

    const containerEsquerdo = document.querySelector('.pdv-left');
    if (containerEsquerdo) {
        containerEsquerdo.style.setProperty('padding-bottom', '45px', 'important');
    }

    const inputBusca = document.getElementById('busca');
    if (inputBusca) {
        inputBusca.focus();
    }
});
