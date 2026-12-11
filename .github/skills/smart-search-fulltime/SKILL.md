---
name: smart-search-fulltime
description: Implementa e mantém a busca inteligente autoparametrizável por módulo (Front-end ES6 + Back-end Node.js/MySQL orientado por metadados declarativos) nos projetos FullTime.
---

<!--
  ARQUIVO: .github/skills/smart-search-fulltime/SKILL.md
  TÍTULO: Agent Skill - Busca Inteligente Autoparametrizável (Smart Search FullTime)
  TECNOLOGIAS: Node.js (CommonJS), Express 5, EJS, MySQL (mysql2/promise), ES6, HTML5, Bootstrap 5.3
  TEMAS: Light, Dark, Auto
  AUTOR: Felipe Rodrigues - FullTime Technology
-->

# Skill: Busca Inteligente Autoparametrizável (`smart-search-fulltime`)

## 1. Objetivo e Premissas
Implementar uma arquitetura híbrida orientada por **metadados declarativos** onde um único motor centralizado adapta automaticamente o campo de pesquisa (`<input type="search">`) e a consulta SQL conforme o módulo ativo na tela (`data-module`), garantindo:
- **Zero dependências externas** (compatível com Windows, Pen Drive, Linux e Android/Termux).
- **Alta performance no MySQL:** nunca fazer `SELECT *` nem varrer colunas `LONGTEXT` pesadas (como `imagem_base64` ou `imagem`); priorizar igualdade exata (`=`) em colunas indexadas (`PK`/`UK`) quando o termo for numérico ou prefixado (`#id`).
- **Segurança e Permissões:** respeitar os perfis `admin` (visualiza e edita) e `operador` (apenas consulta), usando sempre *prepared statements* (`?`).
- **Padrão de Código:** nunca truncar código-fonte; incluir sempre o cabeçalho de documentação FullTime Technology (`Light, Dark, Auto` e autoria `Felipe Rodrigues - FullTime Technology`).

## 2. Arquitetura dos Arquivos
1. **Registro de Metadados e Motor SQL:** `private/js/smart-search-engine.js`
   - Define o dicionário `SEARCH_REGISTRY` mapeando cada módulo (`clientes`, `fornecedores`, `produtos`, `orcamentos`, `ordens-servico`, `usuarios`, `news`, etc.) às suas colunas de retorno (`colunasSelect`), `camposExatos`, `camposParciais`, `ordenacao` e `limite`.
2. **Rota Unificada REST:** `routes/smartSearchRoutes.js`
   - Expõe `GET /api/search/:modulo?q=...` protegida pelo middleware de sessão/autenticação.
3. **Controlador Front-end Autoparametrizável:** `public/js/smart-search.js`
   - Lê `data-module` no input de pesquisa, ajusta o `placeholder` contextualmente, aplica *debounce* de `280ms`, interpreta prefixos rápidos (`#` para ID exato, `@` para e-mail/usuário) e dispara um evento customizado `fulltime:search-results` (ou preenche a tabela/dropdown da tela).

## 3. Fluxo de Execução para o Agente
Ao ser acionado para adicionar ou manter a busca inteligente em um módulo:
1. **Consultar o schema real:** Verificar as colunas exatas da tabela no MySQL via AX API (`/api/ax/schema`) ou nos arquivos `private/js/*-schema.js` para garantir que nenhuma coluna inexistente ou `LONGTEXT` seja incluída.
2. **Registrar o módulo:** Adicionar ou atualizar a entrada correspondente no `SEARCH_REGISTRY` em `private/js/smart-search-engine.js`.
3. **Conectar a View EJS:** Garantir que o input de pesquisa da view (ou partial de barra/cabeçalho) possua `data-smart-search` e `data-module="<nome-do-modulo>"` e inclua `/js/smart-search.js`.
4. **Entregar código completo:** Nunca omitir trechos com `// ...` ou truncar saídas.