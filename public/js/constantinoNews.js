/* =========================================================
   ARQUIVO: public/js/constantinoNews.js
   Lógica de frontend da Edição / Preview PDF (Constantino News)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

// Ajusta dinamicamente a margem superior para evitar sobreposição com o cabeçalho fixo
(() => {
    const cabecalho = document.getElementById('meu-cabecalho-top');
    const wrapper = document.querySelector('.main-wrapper');

    if (!cabecalho || !wrapper) return;

    const recalcularEspacoTopo = () => {
        const alturaCabecalho = cabecalho.offsetHeight;
        wrapper.style.marginTop = (alturaCabecalho + 10) + 'px';
    };

    window.addEventListener('load', recalcularEspacoTopo);
    window.addEventListener('resize', recalcularEspacoTopo);

    new MutationObserver(recalcularEspacoTopo).observe(cabecalho, { childList: true, subtree: true });

    recalcularEspacoTopo();
})();

// Reserva espaço no fim do conteúdo para o footer fixo não cobrir a última matéria
(() => {
    const footerBox = document.getElementById('footer-placeholder');
    const wrapper = document.querySelector('.main-wrapper');
    if (!footerBox || !wrapper) return;

    const recalcularEspacoFooter = () => {
        wrapper.style.paddingBottom = (footerBox.offsetHeight + 16) + 'px';
    };

    window.addEventListener('load', recalcularEspacoFooter);
    window.addEventListener('resize', recalcularEspacoFooter);

    if ('ResizeObserver' in window) {
        new ResizeObserver(recalcularEspacoFooter).observe(footerBox);
    } else {
        new MutationObserver(recalcularEspacoFooter).observe(footerBox, { childList: true, subtree: true });
    }

    recalcularEspacoFooter();
})();

// Botão Salvar PDF e disparo automático quando ?imprimir=1
const botaoPdf = document.getElementById('btnSalvarPdf');
if (botaoPdf) botaoPdf.addEventListener('click', () => window.print());

const parametros = new URLSearchParams(window.location.search);
if (parametros.get('imprimir') === '1') {
    window.addEventListener('load', () => setTimeout(() => window.print(), 400));
}
