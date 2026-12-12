/* =========================================================
   ARQUIVO: public/js/configEmpresa.js
   Logica exclusiva da tela Configuracoes da Empresa
   Depende de: public/js/utils.js (FTUtils)
   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const { mascararCNPJ, mascararTelefone } = window.FTUtils || {};
  const inputCnpj = document.getElementById('cnpj');
  const inputTelefone = document.getElementById('telefone');

  if (inputCnpj && typeof mascararCNPJ === 'function') {
    inputCnpj.value = mascararCNPJ(inputCnpj.value);
    inputCnpj.addEventListener('input', () => {
      inputCnpj.value = mascararCNPJ(inputCnpj.value);
    });
  }

  if (inputTelefone && typeof mascararTelefone === 'function') {
    inputTelefone.value = mascararTelefone(inputTelefone.value);
    inputTelefone.addEventListener('input', () => {
      inputTelefone.value = mascararTelefone(inputTelefone.value);
    });
  }

  const modalEl = document.getElementById('modalImagemEmpresa');
  if (!modalEl) return;

  const previewModal = document.getElementById('previewModalLogoEmpresa');
  const inputUpload = document.getElementById('inputUploadLogoEmpresa');
  const statusUpload = document.getElementById('statusUploadLogoEmpresa');
  const inputUrl = document.getElementById('inputUrlLogoEmpresa');
  const btnAplicarUrl = document.getElementById('btnAplicarUrlLogoEmpresa');
  const btnConfirmar = document.getElementById('btnConfirmarLogoEmpresa');

  let campoAlvoId = 'logotipoSistema';
  let urlSelecionada = '';

  modalEl.addEventListener('show.bs.modal', (ev) => {
    const gatilho = ev.relatedTarget;
    campoAlvoId = gatilho?.getAttribute('data-alvo') || 'logotipoSistema';
    const campoHidden = document.getElementById(campoAlvoId);
    urlSelecionada = campoHidden ? campoHidden.value : '';
    if (previewModal) previewModal.src = urlSelecionada;
    if (inputUrl) inputUrl.value = urlSelecionada;
    if (statusUpload) statusUpload.textContent = '';
    if (inputUpload) inputUpload.value = '';
  });

  document.querySelectorAll('.btn-escolher-logo-host').forEach((btn) => {
    btn.addEventListener('click', () => {
      urlSelecionada = btn.getAttribute('data-url') || '';
      if (previewModal) previewModal.src = urlSelecionada;
      if (inputUrl) inputUrl.value = urlSelecionada;
    });
  });

  if (btnAplicarUrl && inputUrl) {
    btnAplicarUrl.addEventListener('click', () => {
      const val = inputUrl.value.trim();
      if (!val) return;
      urlSelecionada = val;
      if (previewModal) previewModal.src = urlSelecionada;
    });
  }

  if (inputUpload) {
    inputUpload.addEventListener('change', () => {
      const arquivo = inputUpload.files?.[0];
      if (!arquivo) return;
      if (statusUpload) {
        statusUpload.className = 'small mt-2 text-info';
        statusUpload.textContent = 'Enviando imagem para o servidor...';
      }
      const leitor = new FileReader();
      leitor.onload = async () => {
        try {
          const resp = await fetch('/empresa/upload-logotipo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl: leitor.result, nomeArquivo: arquivo.name })
          });
          const dados = await resp.json();
          if (!resp.ok || !dados.sucesso) {
            throw new Error(dados.mensagem || 'Falha no upload.');
          }
          urlSelecionada = dados.url;
          if (previewModal) previewModal.src = urlSelecionada;
          if (inputUrl) inputUrl.value = urlSelecionada;
          if (statusUpload) {
            statusUpload.className = 'small mt-2 text-success fw-semibold';
            statusUpload.textContent = `Imagem salva: ${dados.nome}`;
          }
        } catch (err) {
          if (statusUpload) {
            statusUpload.className = 'small mt-2 text-danger';
            statusUpload.textContent = err.message;
          }
        }
      };
      leitor.readAsDataURL(arquivo);
    });
  }

  if (btnConfirmar) {
    btnConfirmar.addEventListener('click', () => {
      if (!urlSelecionada) return;
      const campoHidden = document.getElementById(campoAlvoId);
      if (campoHidden) campoHidden.value = urlSelecionada;
      const previewId = campoAlvoId === 'logotipoTerra' ? 'previewLogotipoTerra' : 'previewLogotipoSistema';
      const imgPreview = document.getElementById(previewId);
      if (imgPreview) imgPreview.src = urlSelecionada;
    });
  }
});