/**
 * ARQUIVO: public/js/smart-search.js
 * TÍTULO: Controlador Front-end da Busca Inteligente Autoparametrizável
 * TECNOLOGIAS: JavaScript (ES6), HTML5, Fetch API, Bootstrap 5.3
 * TEMAS: Light, Dark, Auto
 * AUTOR: Felipe Rodrigues - FullTime Technology
 */

(function () {
  "use strict";

  const DEBOUNCE_MS = 280;

  function inferirModuloPelaUrl() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes("cliente")) return "clientes";
    if (path.includes("fornecedor")) return "fornecedores";
    if (path.includes("produto")) return "produtos";
    if (path.includes("orcamento")) return "orcamentos";
    if (path.includes("ordem") || path.includes("/os")) return "ordens-servico";
    if (path.includes("usuario")) return "usuarios";
    if (path.includes("credito")) return "creditos";
    return null;
  }

  function escaparHtml(valor) {
    return String(valor !== undefined && valor !== null ? valor : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatarItemDropdown(modulo, item) {
    switch (modulo) {
      case "clientes": {
        const titulo = item.nome_razao || item.nome_fantasia || ("Cliente #" + item.id);
        const cidadeUf = (item.cidade && item.estado) ? (item.cidade + "/" + item.estado) : item.cidade;
        const sub = [item.documento, cidadeUf, item.celular || item.telefone].filter(Boolean).join(" - ");
        return {
          titulo: "#" + item.id + " - " + titulo,
          subtitulo: sub || item.email || "Sem detalhes adicionais",
          badge: item.tipo || "CLI",
          href: "/clientes/" + item.id + "/editar"
        };
      }
      case "fornecedores": {
        const titulo = item.razao_social || item.nome_fantasia || ("Fornecedor #" + item.id);
        const cidadeUf = (item.cidade && item.estado) ? (item.cidade + "/" + item.estado) : item.cidade;
        const sub = [item.cnpj, cidadeUf, item.telefone].filter(Boolean).join(" - ");
        return {
          titulo: "#" + item.id + " - " + titulo,
          subtitulo: sub || item.email || "",
          badge: "FORN",
          href: "/fornecedores/" + item.id + "/editar"
        };
      }
      case "produtos": {
        const titulo = item.nome || ("Produto #" + item.id);
        const preco = (item.preco_venda !== undefined && item.preco_venda !== null)
          ? ("R$ " + Number(item.preco_venda).toFixed(2).replace(".", ","))
          : "";
        const codStr = item.codigo ? ("Cod: " + item.codigo) : "";
        const estStr = (item.estoque !== undefined && item.estoque !== null) ? ("Est: " + item.estoque) : "";
        const sub = [codStr, item.marca, preco, estStr].filter(Boolean).join(" - ");
        return {
          titulo: "#" + item.id + " - " + titulo,
          subtitulo: sub,
          badge: item.status || "PROD",
          href: "/produtos/" + item.id + "/editar"
        };
      }
      case "orcamentos": {
        const valor = (item.valor_total !== undefined && item.valor_total !== null)
          ? ("R$ " + Number(item.valor_total).toFixed(2).replace(".", ","))
          : "";
        return {
          titulo: "Orcamento #" + item.id + " - " + (item.cliente || "Sem cliente"),
          subtitulo: valor,
          badge: "ORC",
          href: "/orcamentos/" + item.id + "/editar"
        };
      }
      case "ordens-servico": {
        return {
          titulo: "OS #" + item.id + " - " + (item.cliente_nome || "Sem cliente"),
          subtitulo: [item.equipamento, item.marca, item.modelo].filter(Boolean).join(" - "),
          badge: item.status || "OS",
          href: "/ordens-servico/" + item.id + "/editar"
        };
      }
      case "usuarios": {
        return {
          titulo: (item.nome || item.username) + " (@" + item.username + ")",
          subtitulo: item.email || "",
          badge: (item.perfil || "operador").toUpperCase(),
          href: "/usuarios/" + item.id + "/editar"
        };
      }
      default: {
        const titulo = item.nome || item.titulo || item.razao_social || ("Registro #" + item.id);
        return {
          titulo: "#" + item.id + " - " + titulo,
          subtitulo: item.descricao || item.email || "",
          badge: modulo.toUpperCase(),
          href: null
        };
      }
    }
  }

  async function carregarMetadados(modulo) {
    try {
      const resp = await fetch("/api/search/meta/" + encodeURIComponent(modulo), {
        headers: { Accept: "application/json" }
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      return data.ok ? data : null;
    } catch (_) {
      return null;
    }
  }

  async function consultarApi(modulo, termo) {
    const url = "/api/search/" + encodeURIComponent(modulo) + "?q=" + encodeURIComponent(termo);
    const resp = await fetch(url, {
      headers: { Accept: "application/json" }
    });
    if (!resp.ok) {
      throw new Error("Falha na busca (" + resp.status + ")");
    }
    return resp.json();
  }

  function criarDropdown(form) {
    let box = form.querySelector(".smart-search-dropdown");
    if (!box) {
      box = document.createElement("div");
      box.className = "smart-search-dropdown list-group shadow position-absolute start-0 end-0 d-none";
      box.style.top = "calc(100% + 4px)";
      box.style.zIndex = "1080";
      box.style.maxHeight = "340px";
      box.style.overflowY = "auto";
      form.appendChild(box);
    }
    return box;
  }

  function renderizarDropdown(box, modulo, payload, actionFallback) {
    const resultados = Array.isArray(payload.resultados) ? payload.resultados : [];
    const termo = payload.termo || "";

    if (!termo) {
      box.classList.add("d-none");
      box.innerHTML = "";
      return;
    }

    if (resultados.length === 0) {
      box.innerHTML =
        "<div class=\"list-group-item list-group-item-action text-muted small py-2\">" +
        "Nenhum resultado instantaneo para \"<strong>" + escaparHtml(termo) + "</strong>\". Pressione Enter para filtrar na tabela." +
        "</div>";
      box.classList.remove("d-none");
      return;
    }

    const itensHtml = resultados.map(function (item) {
      const info = formatarItemDropdown(modulo, item);
      const destino = info.href || (actionFallback ? (actionFallback + "?q=" + encodeURIComponent(termo)) : "#");
      const subHtml = info.subtitulo
        ? ("<div class=\"small text-muted text-truncate\">" + escaparHtml(info.subtitulo) + "</div>")
        : "";
      return (
        "<a href=\"" + escaparHtml(destino) + "\" class=\"list-group-item list-group-item-action py-2 px-3\">" +
          "<div class=\"d-flex w-100 justify-content-between align-items-center gap-2\">" +
            "<span class=\"fw-semibold text-truncate\">" + escaparHtml(info.titulo) + "</span>" +
            "<span class=\"badge text-bg-secondary\">" + escaparHtml(info.badge) + "</span>" +
          "</div>" +
          subHtml +
        "</a>"
      );
    }).join("");

    const rodapeHtml = actionFallback
      ? ("<a href=\"" + escaparHtml(actionFallback) + "?q=" + encodeURIComponent(termo) + "\" class=\"list-group-item list-group-item-action text-center small fw-semibold text-success py-2\">" +
         "Ver todos os " + resultados.length + " resultado(s) na tabela completa (Enter)" +
         "</a>")
      : "";

    box.innerHTML = itensHtml + rodapeHtml;
    box.classList.remove("d-none");
  }

  function inicializarInput(input) {
    if (input.dataset.smartSearchReady === "1") return;
    input.dataset.smartSearchReady = "1";

    const modulo = (input.dataset.module || inferirModuloPelaUrl() || "").trim().toLowerCase();
    if (!modulo) return;

    input.dataset.module = modulo;

    carregarMetadados(modulo).then(function (meta) {
      if (meta && meta.placeholder && !input.dataset.keepPlaceholder) {
        input.placeholder = meta.placeholder;
        input.title = meta.placeholder;
      }
    });

    const form = input.closest("form");
    const dropdown = form ? criarDropdown(form) : null;
    const actionFallback = input.dataset.action || (form ? form.getAttribute("action") : "") || "";

    let timer = null;
    let ultimoTermo = null;

    const executar = async function (forcar) {
      const termo = input.value.trim();
      if (!forcar && termo === ultimoTermo) return;
      ultimoTermo = termo;

      if (!termo && dropdown) {
        dropdown.classList.add("d-none");
        dropdown.innerHTML = "";
        return;
      }

      input.setAttribute("aria-busy", "true");

      try {
        const payload = await consultarApi(modulo, termo);
        if (dropdown) {
          renderizarDropdown(dropdown, modulo, payload, actionFallback);
        }
        input.dispatchEvent(
          new CustomEvent("fulltime:search-results", {
            bubbles: true,
            detail: payload
          })
        );
      } catch (erro) {
        input.dispatchEvent(
          new CustomEvent("fulltime:search-error", {
            bubbles: true,
            detail: { modulo: modulo, termo: termo, erro: erro.message }
          })
        );
      } finally {
        input.removeAttribute("aria-busy");
      }
    };

    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { executar(false); }, DEBOUNCE_MS);
    });

    input.addEventListener("focus", function () {
      if (dropdown && dropdown.innerHTML.trim() !== "" && input.value.trim() !== "") {
        dropdown.classList.remove("d-none");
      }
    });

    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && dropdown) {
        dropdown.classList.add("d-none");
      }
    });

    document.addEventListener("click", function (ev) {
      if (dropdown && form && !form.contains(ev.target)) {
        dropdown.classList.add("d-none");
      }
    });
  }

  function bootSmartSearch() {
    const inputs = document.querySelectorAll("input[data-smart-search]");
    inputs.forEach(inicializarInput);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSmartSearch);
  } else {
    bootSmartSearch();
  }

  window.FullTimeSmartSearch = {
    boot: bootSmartSearch,
    consultar: consultarApi,
    carregarMetadados: carregarMetadados
  };
})();
