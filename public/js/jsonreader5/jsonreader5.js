/* =========================================================
   ARQUIVO: public/js/jsonreader5.js
   Lógica de frontend do Editor JSON Hierárquico e Layout Dinâmico
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

(function () {
    const raiz = document.documentElement.style;

    function medirLayout() {
        const nav = document.querySelector('#nav-sistema-placeholder nav, #nav-sistema-placeholder .navbar');
        const rodape = document.querySelector('#footer-placeholder footer, #footer-placeholder > *');

        if (nav) {
            const fixo = getComputedStyle(nav).position === 'fixed';
            raiz.setProperty('--nav-h', fixo ? Math.ceil(nav.getBoundingClientRect().bottom) + 'px' : '0px');
        }
        if (rodape) {
            const fixo = getComputedStyle(rodape).position === 'fixed';
            raiz.setProperty('--footer-h', fixo ? Math.ceil(window.innerHeight - rodape.getBoundingClientRect().top) + 'px' : '0px');
        }
    }

    let agendado = false;
    function agendarMedicao() {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(() => { agendado = false; medirLayout(); });
    }

    Array.of('nav-sistema-placeholder', 'footer-placeholder').forEach(id => {
        const el = document.getElementById(id);
        if (el) new MutationObserver(agendarMedicao).observe(el, { childList: true, subtree: true });
    });

    window.addEventListener('resize', agendarMedicao);
    window.addEventListener('load', agendarMedicao);
    document.addEventListener('DOMContentLoaded', agendarMedicao);
})();

let jsonData = {};
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');

function getType(value) {
    if (Array.isArray(value)) return 'array';
    return typeof value;
}

function updatePreview() {
    preview.value = JSON.stringify(jsonData, null, 4);
}

function renderEditor() {
    editor.innerHTML = '';
    renderObject(jsonData, editor, 0);
    updatePreview();
}
function renderObject(obj, parent, level) {
    Object.keys(obj).forEach(key => {
        const value = obj[key];

        const node = document.createElement('div');
        node.className = 'json-node';

        const header = document.createElement('div');
        header.className = 'node-header';

        const title = document.createElement('div');
        title.className = 'node-title';
        title.innerHTML = `Hierarquia: <span class="badge bg-secondary badge-level">Nível ${level}</span>`;

        const row = document.createElement('div');
        row.className = 'row g-3 align-items-end';

        const colCampo = document.createElement('div');
        colCampo.className = 'col-md-3';
        colCampo.innerHTML = '<label class="form-label">Campo</label>';

        const campoInput = document.createElement('input');
        campoInput.type = 'text';
        campoInput.className = 'form-control';
        campoInput.value = key;
        colCampo.appendChild(campoInput);

        const colTipo = document.createElement('div');
        colTipo.className = 'col-md-2';
        colTipo.innerHTML = '<label class="form-label">Tipo</label>';

        const tipoSelect = document.createElement('select');
        tipoSelect.className = 'form-select';
        Array.of('string', 'number', 'boolean', 'object', 'array').forEach(type => {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = type;
            if (getType(value) === type) option.selected = true;
            tipoSelect.appendChild(option);
        });
        colTipo.appendChild(tipoSelect);

        const colValor = document.createElement('div');
        colValor.className = 'col-md-4';
        colValor.innerHTML = '<label class="form-label">Valor</label>';

        const valorInput = document.createElement('input');
        valorInput.type = 'text';
        valorInput.className = 'form-control';
        if (typeof value !== 'object' || value === null) {
            valorInput.value = value;
        } else {
            valorInput.value = JSON.stringify(value);
            valorInput.disabled = true;
        }
        colValor.appendChild(valorInput);

        const colAcoes = document.createElement('div');
        colAcoes.className = 'col-md-3';
        const actions = document.createElement('div');
        actions.className = 'd-flex gap-2';

        const btnAdd = document.createElement('button');
        btnAdd.className = 'btn btn-success w-100';
        btnAdd.innerHTML = '+ Filho';

        const btnDelete = document.createElement('button');
        btnDelete.className = 'btn btn-danger w-100';
        btnDelete.innerHTML = 'Excluir';

        actions.appendChild(btnAdd);
        actions.appendChild(btnDelete);
        colAcoes.appendChild(actions);

        row.appendChild(colCampo);
        row.appendChild(colTipo);
        row.appendChild(colValor);
        row.appendChild(colAcoes);

        header.appendChild(title);
        header.appendChild(row);
        node.appendChild(header);

        campoInput.addEventListener('change', () => {
            if (campoInput.value === key) return;
            obj[campoInput.value] = obj[key];
            delete obj[key];
            renderEditor();
        });

        tipoSelect.addEventListener('change', () => {
            switch (tipoSelect.value) {
                case 'string': obj[key] = ''; break;
                case 'number': obj[key] = 0; break;
                case 'boolean': obj[key] = true; break;
                case 'object': obj[key] = {}; break;
                case 'array': obj[key] = []; break;
            }
            renderEditor();
        });

        valorInput.addEventListener('input', () => {
            switch (tipoSelect.value) {
                case 'string': obj[key] = valorInput.value; break;
                case 'number': obj[key] = Number(valorInput.value); break;
                case 'boolean': obj[key] = valorInput.value === 'true'; break;
            }
            updatePreview();
        });

        btnAdd.addEventListener('click', () => {
            if (typeof obj[key] !== 'object' || obj[key] === null) {
                alert('Somente objetos e arrays podem receber filhos.');
                return;
            }
            if (Array.isArray(obj[key])) obj[key].push({ novoCampo: '' });
            else obj[key]['novoCampo'] = '';
            renderEditor();
        });

        btnDelete.addEventListener('click', () => {
            delete obj[key];
            renderEditor();
        });
        if (typeof value === 'object' && value !== null) {
            const children = document.createElement('div');
            children.className = 'children';

            if (Array.isArray(value)) {
                value.forEach((item, index) => {
                    const arr = document.createElement('div');
                    arr.className = 'json-node';
                    arr.innerHTML = `<div class="alert alert-info py-2">Array índice: <strong>${index}</strong></div>`;

                    if (typeof item === 'object' && item !== null) {
                        renderObject(item, arr, level + 1);
                    }
                    children.appendChild(arr);
                });
            } else {
                renderObject(value, children, level + 1);
            }

            node.appendChild(children);
        }

        parent.appendChild(node);
    });
}

document.getElementById('btnNovo').addEventListener('click', () => {
    jsonData = {};
    renderEditor();
});

document.getElementById('btnAdicionarRaiz').addEventListener('click', () => {
    jsonData['novoCampo'] = '';
    renderEditor();
});

document.getElementById('fileInput').addEventListener('change', e => {
    const file = e.target.files.at(0);
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        try {
            jsonData = JSON.parse(event.target.result);
            renderEditor();
        } catch (error) {
            alert('JSON inválido.');
            console.error(error);
        }
    };
    reader.readAsText(file);
});

document.getElementById('btnExportar').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(jsonData, null, 4)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dados.json';
    a.click();
    URL.revokeObjectURL(url);
});

renderEditor();
