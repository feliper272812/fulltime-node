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

  document.querySelectorAll('tr[data-preview-slug]').forEach((linha) => {
    linha.addEventListener('click', (ev) => {
      if (ev.target.closest('a, button, form')) return;
      const slug = linha.getAttribute('data-preview-slug');
      if (!slug) return;
      document.documentElement.setAttribute('data-bs-theme', slug);
      document.querySelectorAll('tr[data-preview-slug]').forEach((tr) => tr.classList.remove('table-active'));
      linha.classList.add('table-active');
    });
  });

  const painelEl = document.getElementById('painelImagemEmpresa');
  if (!painelEl) return;

  const tituloPainel = document.getElementById('tituloPainelLogoEmpresa');
  const previewModal = document.getElementById('previewModalLogoEmpresa');
  const inputUpload = document.getElementById('inputUploadLogoEmpresa');
  const statusUpload = document.getElementById('statusUploadLogoEmpresa');
  const inputUrl = document.getElementById('inputUrlLogoEmpresa');
  const btnAplicarUrl = document.getElementById('btnAplicarUrlLogoEmpresa');
  const btnConfirmar = document.getElementById('btnConfirmarLogoEmpresa');
  const btnCancelar = document.getElementById('btnCancelarLogoEmpresa');
  const btnFechar = document.getElementById('btnFecharPainelLogoEmpresa');

  let campoAlvoId = 'logotipoSistema';
  let urlSelecionada = '';

  const fecharPainel = () => {
    painelEl.classList.add('d-none');
  };

  document.querySelectorAll('[data-abrir-logo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      campoAlvoId = btn.getAttribute('data-abrir-logo') || 'logotipoSistema';
      const campoHidden = document.getElementById(campoAlvoId);
      urlSelecionada = campoHidden ? campoHidden.value : '';

      if (tituloPainel) {
        tituloPainel.textContent = campoAlvoId === 'logotipoTerra'
          ? '🌐 Editando: Imagem / Animação Tela Inicial'
          : '🖼️ Editando: Logotipo do Sistema / Marca';
      }
      if (previewModal) previewModal.src = urlSelecionada;
      if (inputUrl) inputUrl.value = urlSelecionada;
      if (statusUpload) statusUpload.textContent = '';
      if (inputUpload) inputUpload.value = '';

      painelEl.classList.remove('d-none');
      painelEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  [btnFechar, btnCancelar].forEach((b) => b?.addEventListener('click', fecharPainel));

  document.querySelectorAll('.btn-escolher-logo-host').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-escolher-logo-host').forEach((x) => x.classList.remove('active', 'border-success'));
      btn.classList.add('active', 'border-success');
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
      fecharPainel();
    });
  }

  const boxPrevTema = document.getElementById('boxPreviewTemaAoVivo');
  if (boxPrevTema) {
    const prevNav = document.getElementById('prevTemaNav');
    const prevTit = document.getElementById('prevTemaTitulo');
    const prevFoo = document.getElementById('prevTemaFooter');
    document.querySelectorAll('[data-preview-var]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const v = inp.getAttribute('data-preview-var');
        const c = inp.value;
        if (v === '--bs-body-bg') boxPrevTema.style.backgroundColor = c;
        if (v === '--bs-body-color') boxPrevTema.style.color = c;
        if (v === '--bs-border-color') boxPrevTema.style.setProperty('border-color', c, 'important');
        if (v === '--bs-success' && prevNav) prevNav.style.backgroundColor = c;
        if (v === '--bs-heading-color' && prevTit) prevTit.style.color = c;
        if (v === '--bs-tertiary-bg' && prevFoo) prevFoo.style.backgroundColor = c;
      });
    });
    }
});
