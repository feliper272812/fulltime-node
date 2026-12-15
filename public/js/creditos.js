/* =========================================================
   ARQUIVO: fulltime-node/public/js/creditos.js
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
(() => {
  function vincularImagem(inputId, hiddenId, previewId, placeholderId) {
    const fileInput = document.getElementById(inputId);
    const hiddenInput = document.getElementById(hiddenId);
    const previewImg = document.getElementById(previewId);
    const placeholder = document.getElementById(placeholderId);
    if (!fileInput || !hiddenInput) return;

    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) { hiddenInput.value = ''; return; }
      if (file.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5 MB.');
        fileInput.value = '';
        hiddenInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        hiddenInput.value = reader.result;
        if (previewImg) { previewImg.src = reader.result; previewImg.classList.remove('d-none'); }
        if (placeholder) placeholder.classList.add('d-none');
      };
      reader.readAsDataURL(file);
    });
  }

  vincularImagem('novo-logo-file', 'novo-logo-dataurl', 'novo-logo-preview', 'novo-logo-placeholder');
  vincularImagem('editar-logo-file', 'editar-logo-dataurl', 'editar-logo-preview', 'editar-logo-placeholder');

  const modalEl = document.getElementById('modalEditarCredito');
  if (modalEl && window.bootstrap) {
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const form = document.getElementById('form-editar-credito');
    document.querySelectorAll('.btn-editar-credito').forEach(btn => {
      btn.addEventListener('click', () => {
        const { id, nome, descricao, logotipo, ordem } = btn.dataset;
        form.action = `/creditos/${id}/editar`;
        document.getElementById('editar-nome').value = nome || '';
        document.getElementById('editar-descricao').value = descricao || '';
        document.getElementById('editar-ordem').value = ordem || 0;
        document.getElementById('editar-logo-file').value = '';
        document.getElementById('editar-logo-dataurl').value = '';
        const prev = document.getElementById('editar-logo-preview');
        const place = document.getElementById('editar-logo-placeholder');
        if (logotipo) { prev.src = logotipo; prev.classList.remove('d-none'); place.classList.add('d-none'); }
        else { prev.src = ''; prev.classList.add('d-none'); place.classList.remove('d-none'); }
        modal.show();
      });
    });
  }
})();