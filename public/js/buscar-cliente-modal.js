/* =========================================================
   ARQUIVO: public/js/buscar-cliente-modal.js
   Modal unificado de busca de Clientes (PF/PJ) com opcao de cadastro rapido
   Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

(function () {
  let callbackSelecionar = null;
  let modalInstance = null;

  function garantirModalDOM() {
    if (document.getElementById('modalBuscaClienteUnificado')) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="modal fade" id="modalBuscaClienteUnificado" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header bg-success text-white">
              <h5 class="modal-title">🔍 Buscar Cliente (PF / PJ)</h5>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
              <div class="input-group mb-3">
                <input type="text" id="inputBuscaClienteModal" class="form-control" placeholder="Digite nome, razão social, CPF ou CNPJ...">
                <button type="button" id="btnExecutarBuscaClienteModal" class="btn btn-success">Buscar</button>
              </div>
              <div id="resultadoBuscaClienteModal"></div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper.firstElementChild);

    document.getElementById('btnExecutarBuscaClienteModal').addEventListener('click', () => {
      executarBusca(document.getElementById('inputBuscaClienteModal').value);
    });

    document.getElementById('inputBuscaClienteModal').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        executarBusca(e.target.value);
      }
    });
  }
  async function executarBusca(termo) {
    const box = document.getElementById('resultadoBuscaClienteModal');
    const q = String(termo || '').trim();
    box.innerHTML = '<div class="text-muted">Consultando base de clientes...</div>';

    try {
      const resp = await fetch('/api/clientes/buscar?q=' + encodeURIComponent(q));
      if (!resp.ok) throw new Error('Falha ao consultar clientes.');
      const dados = await resp.json();
      const lista = dados.clientes || [];

      if (lista.length === 0) {
        const qEnc = encodeURIComponent(q);
        box.innerHTML = `
          <div class="alert alert-warning mb-0">
            <p class="fw-semibold mb-2">Cliente não encontrado na base${q ? ` para "${q.replace(/</g, '&lt;')}"` : ''}.</p>
            <p class="mb-3">Deseja cadastrar agora? Escolha o tipo de cliente para abrir o formulário:</p>
            <div class="d-flex flex-wrap gap-2">
              <a class="btn btn-success btn-sm" href="/clientes/novo?tipo=PF&q=${qEnc}">👤 Pessoa Física (PF)</a>
              <a class="btn btn-primary btn-sm" href="/clientes/novo?tipo=PJ&q=${qEnc}">🏢 Pessoa Jurídica (PJ)</a>
            </div>
          </div>
        `;
        return;
      }

      const tabela = document.createElement('div');
      tabela.className = 'list-group';
      lista.forEach((c) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
        item.innerHTML = `
          <div>
            <span class="badge ${c.tipo === 'PJ' ? 'text-bg-primary' : 'text-bg-success'} me-2">${c.tipo}</span>
            <strong>${c.nomeRazao}</strong>
            <div class="small text-muted">${c.documentoFormatado || ''} ${c.celular || c.telefone ? '• ' + (c.celular || c.telefone) : ''}</div>
          </div>
          <span class="btn btn-sm btn-outline-success">Selecionar</span>
        `;
        item.addEventListener('click', () => {
          if (typeof callbackSelecionar === 'function') callbackSelecionar(c);
          if (modalInstance) modalInstance.hide();
        });
        tabela.appendChild(item);
      });
      box.innerHTML = '';
      box.appendChild(tabela);
    } catch (err) {
      box.innerHTML = `<div class="alert alert-danger mb-0">${err.message}</div>`;
    }
  }

  window.abrirBuscaCliente = function ({ termoInicial = '', onSelecionar } = {}) {
    garantirModalDOM();
    callbackSelecionar = onSelecionar || null;
    const input = document.getElementById('inputBuscaClienteModal');
    input.value = termoInicial;
    const el = document.getElementById('modalBuscaClienteUnificado');
    modalInstance = bootstrap.Modal.getOrCreateInstance(el);
    modalInstance.show();
    executarBusca(termoInicial);
    setTimeout(() => input.focus(), 250);
  };
})();
