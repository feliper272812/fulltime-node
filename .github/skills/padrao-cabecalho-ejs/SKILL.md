---
name: padrao-cabecalho-ejs
description: Aplica o padrão obrigatório de cabeçalho, estrutura EJS defensiva, Bootstrap 5.3 e suporte a temas Light/Dark/Auto da FullTime Technology.
---

# Skill: Padrão de Cabeçalho e EJS Bootstrap 5.3

Use esta skill sempre que criar ou refatorar páginas `.ejs`, rotas `.js`, scripts `.sh` ou `.ps1` nos projetos da FullTime Technology.

## 1. Cabeçalho Obrigatório
Todo arquivo novo ou refatorado deve iniciar com o bloco padrão contendo:
- **Caminho:** caminho relativo do arquivo no projeto.
- **Descrição:** objetivo claro do arquivo.
- **Tecnologias:** lista das tecnologias utilizadas.
- **Tema:** `Light`, `Dark`, `Auto` (ou `Não aplicável` para scripts CLI).
- **Autor:** `Felipe Rodrigues - FullTime Technology (Otimizado 2026)`

## 2. Regras para Templates EJS (`views/**/*.ejs`)
- Utilize `<html lang="pt-BR" data-bs-theme="auto">`.
- Inclua os partials padrão: `<%- include('../partials/head', { pageTitle: '...' }) %>`, `<%- include('../partials/nav-sistema') %>`, `<%- include('../partials/footer') %>` e `<%- include('../partials/scripts') %>`.
- **Renderização Defensiva:** Nunca acesse propriedades diretamente sem validar `locals` (ex.: `const lista = (typeof locals !== 'undefined' && Array.isArray(locals.itens)) ? locals.itens : [];`).
- Utilize apenas classes nativas do **Bootstrap 5.3** compatíveis com alternância automática de tema (`bg-body-tertiary`, `text-body-secondary`, `card-custom`), evitando cores fixas que quebrem o modo escuro.
- **Zero Cores Hard-Coded (Temas Dinâmicos MySQL):** Nunca utilize cores hexadecimais (`#...`), `rgb(...)` ou classes fixas de cor em títulos (`<h1>`–`<h6>`) e fundos de página (exceto `@media print`). Utilize exclusivamente variáveis CSS nativas do Bootstrap 5.3 (`var(--bs-body-bg)`, `var(--bs-heading-color)`, `var(--bs-primary)`, `var(--bs-success)`, `var(--bs-border-color)`), alimentadas dinamicamente pela tabela `temas_sistema` (`Tema FullTime Light` e `Tema FullTime Dark`).
