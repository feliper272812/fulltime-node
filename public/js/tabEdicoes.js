/* =========================================================
   ARQUIVO: public/js/tabEdicoes.js
   Lógica de frontend da Tabela e Modal de Edições (Constantino News)
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const modalEdicao = document.getElementById('modalEdicao');
const formEdicao = document.getElementById('formEdicao');
const campoEdId = document.getElementById('edId');
const campoNumero = document.getElementById('edNumero');
const campoData = document.getElementById('edData');
const campoTitulo = document.getElementById('edTitulo');
const campoResponsavel = document.getElementById('edResponsavel');
const campoObservacao = document.getElementById('edObservacao');
const maxNumero = Number(modalEdicao.dataset.maxNumero) || 1;
const deveAbrirModal = modalEdicao.dataset.abrirModal === 'true';

function atualizarNomeArquivo() {
    const data = campoData.value;
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
    document.getElementById('edArquivo').textContent = partes
        ? `edicao-${partes.at(3)}${partes.at(2)}${partes.at(1)}.html`
        : '—';
}

function abrirNovaEdicao(event) {
    if (event) event.preventDefault();
    formEdicao.action = '/edicoes';
    campoEdId.value = '';
    campoNumero.value = maxNumero;
    campoData.value = new Date().toISOString().slice(0, 10);
    campoTitulo.value = '';
    campoResponsavel.value = '';
    campoObservacao.value = '';
    document.getElementById('tituloModalEdicao').textContent = 'Nova edição';
    atualizarNomeArquivo();
    bootstrap.Modal.getOrCreateInstance(modalEdicao).show();
}

document.getElementById('btnNovaEdicao').addEventListener('click', abrirNovaEdicao);
const linkCriarPrimeira = document.getElementById('linkCriarPrimeira');
if (linkCriarPrimeira) linkCriarPrimeira.addEventListener('click', abrirNovaEdicao);

document.querySelectorAll('[data-edicao-editar]').forEach(botao => {
    botao.addEventListener('click', () => {
        campoEdId.value = botao.dataset.id;
        campoNumero.value = botao.dataset.numero;
        campoData.value = botao.dataset.data;
        campoTitulo.value = botao.dataset.titulo;
        campoResponsavel.value = botao.dataset.responsavel;
        campoObservacao.value = botao.dataset.observacao;
        formEdicao.action = `/edicoes/${encodeURIComponent(botao.dataset.id)}`;
        document.getElementById('tituloModalEdicao').textContent = 'Dados da edição';
        atualizarNomeArquivo();
        bootstrap.Modal.getOrCreateInstance(modalEdicao).show();
    });
});

document.querySelectorAll('[data-fechar-edicao]').forEach(form => {
    form.addEventListener('submit', event => {
        const avisos = [];
        if (form.dataset.temManchete !== 'true') avisos.push('Nenhuma manchete principal ativa.');
        Array.of(1, 2, 3).forEach(coluna => {
            if (Number(form.getAttribute(`data-coluna-${coluna}`)) === 0) {
                avisos.push(`Coluna ${coluna} sem matérias ativas.`);
            }
        });
        const mensagem = 'Fechar esta edição? Ela precisa ter ao menos uma matéria ativa.' +
            (avisos.length ? `\n\nAtenção:\n- ${avisos.join('\n- ')}` : '');
        if (!window.confirm(mensagem)) event.preventDefault();
    });
});

campoData.addEventListener('input', atualizarNomeArquivo);
atualizarNomeArquivo();

if (deveAbrirModal) {
    bootstrap.Modal.getOrCreateInstance(modalEdicao).show();
}
