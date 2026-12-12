/* =========================================================
   ARQUIVO: public/js/color-modes.js
   Controlador de Temas Dinâmicos Bootstrap 5.3 (MySQL + LocalStorage)
   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
   ========================================================= */
(() => {
  'use strict';

  const mediaQueryTema = window.matchMedia('(prefers-color-scheme: dark)');

  const normalizarSlugTema = (valor) => {
    const raw = String(valor || '').trim();
    if (!raw || raw === 'auto') return 'auto';
    if (raw === 'light') return 'fulltime-light';
    if (raw === 'dark') return 'fulltime-dark';
    return raw;
  };

  const resolverTemaEfetivo = (temaEscolhido) => {
    const slug = normalizarSlugTema(temaEscolhido);
    if (slug === 'auto') {
      return mediaQueryTema.matches ? 'fulltime-dark' : 'fulltime-light';
    }
    return slug;
  };

  const aplicarTemaAtivo = (temaEscolhido) => {
    const slugEscolhido = normalizarSlugTema(temaEscolhido);
    const temaEfetivo = resolverTemaEfetivo(slugEscolhido);
    document.documentElement.setAttribute('data-bs-theme', temaEfetivo);

    document.querySelectorAll('[data-theme-value]').forEach((btn) => {
      const ativo = btn.getAttribute('data-theme-value') === slugEscolhido;
      btn.classList.toggle('active', ativo);
      btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    });
  };

  window.definirTemaSistema = (tema) => {
    const slug = normalizarSlugTema(tema);
    localStorage.setItem('theme', slug);
    aplicarTemaAtivo(slug);
  };

  aplicarTemaAtivo(localStorage.getItem('theme') || 'auto');

  mediaQueryTema.addEventListener('change', () => {
    if (normalizarSlugTema(localStorage.getItem('theme')) === 'auto') {
      aplicarTemaAtivo('auto');
    }
  });

  window.addEventListener('DOMContentLoaded', () => {
    aplicarTemaAtivo(localStorage.getItem('theme') || 'auto');
  });
})();