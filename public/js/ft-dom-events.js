/* =========================================================
   ARQUIVO: public/js/ft-dom-events.js
   BARRAMENTO CENTRAL DE EVENTOS HTML DOM (OOP ES6 + DELEGATION)
   Autor: Felipe Rodrigues - FullTime Technology (2026)
   ========================================================= */
(() => {
  'use strict';

  class FTDomPlugin {
    #nome;
    constructor(nome) { this.#nome = nome; }
    get nome() { return this.#nome; }
    handle(_evento, _alvo) {}
  }

  class MaskPlugin extends FTDomPlugin {
    constructor() { super('mask'); }
    handle(evento, alvo) {
      if (evento.type !== 'input') return;
      const tipo = String(alvo.getAttribute('data-ft-mask') || '').toLowerCase();
      const u = window.FTUtils || {};
      const mapas = { cnpj: u.mascararCNPJ, cpf: u.mascararCPF, documento: u.mascararDocumento, telefone: u.mascararTelefone, cep: u.mascararCEP };
      if (typeof mapas[tipo] === 'function') alvo.value = mapas[tipo](alvo.value);
    }
  }

  class ConfirmPlugin extends FTDomPlugin {
    constructor() { super('confirm'); }
    handle(evento, alvo) {
      const ehForm = alvo.tagName === 'FORM';
      if ((ehForm && evento.type !== 'submit') || (!ehForm && evento.type !== 'click')) return;
      const msg = alvo.getAttribute('data-ft-confirm') || 'Confirmar esta ação?';
      if (!window.confirm(msg)) {
        evento.preventDefault();
        evento.stopImmediatePropagation();
      }
    }
  }

  class CopyPlugin extends FTDomPlugin {
    constructor() { super('copy'); }
    async handle(evento, alvo) {
      if (evento.type !== 'click') return;
      const seletor = alvo.getAttribute('data-ft-copy');
      const origem = seletor ? document.querySelector(seletor) : null;
      const texto = origem ? ('value' in origem ? origem.value : origem.textContent) : (alvo.getAttribute('data-ft-copy-text') || '');
      if (!texto || !navigator.clipboard) return;
      await navigator.clipboard.writeText(texto.trim());
      const original = alvo.innerHTML;
      alvo.innerHTML = '✔ Copiado!';
      setTimeout(() => { alvo.innerHTML = original; }, 1600);
    }
  }

  class ActionPlugin extends FTDomPlugin {
    constructor() { super('action'); }
    handle(evento, alvo) {
      if (evento.type !== 'click') return;
      const acao = alvo.getAttribute('data-ft-action');
      if (!acao) return;

      if (acao === 'print') { window.print(); return; }
      if (acao === 'click-target') {
        const seletor = alvo.getAttribute('data-ft-target');
        const destino = seletor ? document.querySelector(seletor) : null;
        if (destino) destino.click();
        return;
      }

      const fn = window[acao];
      if (typeof fn === 'function') {
        const arg = alvo.getAttribute('data-ft-arg');
        const arg2 = alvo.getAttribute('data-ft-arg2');
        if (arg !== null && arg2 !== null) {
          fn(arg, Number.isNaN(Number(arg2)) ? arg2 : Number(arg2), evento, alvo);
        } else if (arg !== null) {
          fn(arg, evento, alvo);
        } else {
          fn(evento, alvo);
        }
      }
    }
  }

  class FTDomBus {
    #plugins = new Map();
    #listeners = new Map();

    registrarPlugin(atributo, plugin) {
      this.#plugins.set(atributo, plugin);
      return this;
    }

    on(evento, callback) {
      if (!this.#listeners.has(evento)) this.#listeners.set(evento, new Set());
      this.#listeners.get(evento).add(callback);
      return () => this.#listeners.get(evento)?.delete(callback);
    }

    emit(evento, detalhe = {}) {
      this.#listeners.get(evento)?.forEach((cb) => { try { cb(detalhe); } catch (_) {} });
      document.dispatchEvent(new CustomEvent(`ft:${evento}`, { detail: detalhe }));
    }

    iniciar() {
      ['input', 'click', 'submit'].forEach((tipoEvento) => {
        document.addEventListener(tipoEvento, (ev) => {
          for (const [attr, plugin] of this.#plugins.entries()) {
            const alvo = ev.target?.closest?.(`[${attr}]`);
            if (alvo) plugin.handle(ev, alvo);
          }
        });
      });

      document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-ft-autoclose]').forEach((el) => {
          const ms = Number(el.getAttribute('data-ft-autoclose')) || 5000;
          setTimeout(() => { el.classList.remove('show'); el.remove(); }, ms);
        });
      });
    }
  }

  const bus = new FTDomBus()
    .registrarPlugin('data-ft-mask', new MaskPlugin())
    .registrarPlugin('data-ft-confirm', new ConfirmPlugin())
    .registrarPlugin('data-ft-copy', new CopyPlugin())
    .registrarPlugin('data-ft-action', new ActionPlugin());

  bus.iniciar();
  window.FTDom = bus;
})();