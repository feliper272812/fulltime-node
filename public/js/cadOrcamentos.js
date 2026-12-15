/* =========================================================
   ARQUIVO: public/js/cadOrcamentos.js
   Lógica de frontend do Formulário de Orçamentos
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const orcamentoInicial = JSON.parse(document.getElementById('orcamentoInicial').textContent);
const formOrcamento = document.getElementById('formOrcamento');
let itensOrcamento = Array.isArray(orcamentoInicial.itens) ? orcamentoInicial.itens.map(item => ({ ...item })) : [];
let formularioAlterado = false;

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[caractere]);
}

function formatarValor(valor) {
    return Number(valor).toFixed(2).replace('.', ',');
}

function atualizarGradeInterface() {
    const tbody = document.getElementById('corpoTabelaItens');
    const totalDisplay = document.getElementById('valorTotalGeralDisplay');
    if (itensOrcamento.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhum item adicionado a este orçamento.</td></tr>';
        totalDisplay.value = '0,00';
        return;
    }

    let totalCentavos = 0;
    tbody.innerHTML = itensOrcamento.map((item, index) => {
        const subtotalCentavos = Math.round(Number(item.quantidade) * Math.round(Number(item.valorUnitario) * 100));
        totalCentavos += subtotalCentavos;
        return `
            <tr>
                <td>${index + 1}</td>
                <td class="text-start fw-medium">${escaparHTML(item.descricao)}</td>
                <td class="text-center">${Number(item.quantidade)}</td>
                <td class="text-end">R$ ${formatarValor(item.valorUnitario)}</td>
                <td class="text-end fw-bold text-success">R$ ${formatarValor(subtotalCentavos / 100)}</td>
                <td class="text-center btn-acao-tabela">
                    <button type="button" class="btn btn-sm text-danger border-0 p-0 fw-bold" data-ft-action="removerItemDaGrade" data-ft-arg="${index}" aria-label="Remover item ${index + 1}">✕</button>
                </td>
            </tr>`;
    }).join('');
    totalDisplay.value = formatarValor(totalCentavos / 100);
}

function adicionarItemNaGrade() {
    const descricaoEl = document.getElementById('itemDescricao');
    const quantidadeEl = document.getElementById('itemQuantidade');
    const valorEl = document.getElementById('itemValorUnitario');
    const descricao = descricaoEl.value.trim();
    const quantidade = Number(quantidadeEl.value);
    const valorUnitario = Number(valorEl.value);
    if (!descricao) {
        alert('Informe a descrição do item ou serviço.');
        descricaoEl.focus();
        return;
    }
    if (!Number.isSafeInteger(quantidade) || quantidade < 1) {
        alert('A quantidade deve ser um número inteiro maior que zero.');
        quantidadeEl.focus();
        return;
    }
    if (!Number.isFinite(valorUnitario) || valorUnitario <= 0) {
        alert('Informe um preço unitário válido.');
        valorEl.focus();
        return;
    }

    itensOrcamento.push({ descricao, quantidade, valorUnitario: Number(valorUnitario.toFixed(2)) });
    descricaoEl.value = '';
    quantidadeEl.value = '1';
    valorEl.value = '';
    formularioAlterado = true;
    atualizarGradeInterface();
    descricaoEl.focus();
}

function removerItemDaGrade(indice) {
    itensOrcamento.splice(indice, 1);
    formularioAlterado = true;
    atualizarGradeInterface();
}
function limparFormulario() {
    if (formularioAlterado && !confirm('Descartar as alterações atuais?')) return;
    formOrcamento.dataset.editId = '';
    document.getElementById('orcamentoIdDisplay').value = '(auto)';
    document.getElementById('cliente').value = '';
    document.getElementById('itemDescricao').value = '';
    document.getElementById('itemQuantidade').value = '1';
    document.getElementById('itemValorUnitario').value = '';
    itensOrcamento = [];
    formularioAlterado = false;
    atualizarGradeInterface();
    document.getElementById('cliente').focus();
}

function novoOrcamento() {
    if (formularioAlterado && !confirm('Descartar as alterações atuais e iniciar um novo orçamento?')) return;
    window.location.href = '/orcamentos/novo';
}

function voltarTabela() {
    if (formularioAlterado && !confirm('Há alterações não salvas. Deseja sair mesmo assim?')) return;
    formularioAlterado = false;
    window.location.href = '/orcamentos';
}

async function salvarOrcamento(event) {
    if (event) event.preventDefault();
    const cliente = document.getElementById('cliente').value.trim();
    if (!cliente) {
        alert('Informe o cliente do orçamento.');
        document.getElementById('cliente').focus();
        return;
    }
    if (itensOrcamento.length === 0) {
        alert('Adicione ao menos um item ao orçamento antes de salvar.');
        return;
    }
    if (!confirm('Deseja salvar este orçamento?')) return;

    const editId = formOrcamento.dataset.editId;
    const destino = editId ? `/orcamentos/${encodeURIComponent(editId)}` : '/orcamentos';
    try {
        formularioAlterado = false;
        const resposta = await fetch(destino, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ cliente, itens: itensOrcamento })
        });
        if (resposta.redirected) {
            window.location.href = '/';
            return;
        }
        const resultado = await resposta.json();
        if (!resposta.ok) throw new Error(resultado.erro || 'Não foi possível salvar o orçamento.');
        window.location.href = resultado.redirect;
    } catch (erro) {
        formularioAlterado = true;
        alert(erro.message);
    }
}

function baixarJSON() {
    window.location.href = '/orcamentos/exportar.json';
}

function exportarParaCSV() {
    window.location.href = '/orcamentos/exportar.csv';
}

async function pesquisarOrcamento(event) {
    if (event) event.preventDefault();
    const termo = document.getElementById('inputOrcamentoNav').value.trim();
    if (!termo) {
        alert('Digite o nome do cliente para pesquisar.');
        return;
    }
    try {
        const resposta = await fetch(`/api/orcamentos?q=${encodeURIComponent(termo)}`);
        if (resposta.redirected) {
            window.location.href = '/';
            return;
        }
        if (!resposta.ok) throw new Error('Não foi possível pesquisar os orçamentos.');
        const resultados = await resposta.json();
        const primeiro = resultados.at(0);
        if (!primeiro) {
            alert('Nenhum orçamento encontrado para o cliente informado.');
            return;
        }
        window.location.href = `/orcamentos/${encodeURIComponent(primeiro.id)}/editar`;
    } catch (erro) {
        alert(erro.message);
    }
}

formOrcamento.querySelector('#cliente').addEventListener('input', () => { formularioAlterado = true; });
document.getElementById('itemDescricao').addEventListener('input', () => { formularioAlterado = true; });
document.getElementById('itemQuantidade').addEventListener('input', () => { formularioAlterado = true; });
document.getElementById('itemValorUnitario').addEventListener('input', () => { formularioAlterado = true; });

window.addEventListener('DOMContentLoaded', () => {
    atualizarGradeInterface();
    document.getElementById('cliente').focus();
});

window.addEventListener('beforeunload', event => {
    if (formularioAlterado) {
        event.preventDefault();
        event.returnValue = '';
    }
});

window.buscarClienteOrcamento = () => abrirBuscaCliente({ termoInicial: document.getElementById('cliente')?.value || '', onSelecionar: c => { const el = document.getElementById('cliente'); if (el) el.value = c.nomeRazao; } });
