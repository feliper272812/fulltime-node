<!--
  ARQUIVO: ReadMe/MANUAL-SKILLS-MCPS.md
  TÍTULO: Manual Prático e Incremental de Skills e MCPs (fulltime-node)
  TECNOLOGIAS: Markdown, Agent Skills, MCP (Model Context Protocol), Cline, Continue, Groq, GitHub Copilot
  TEMAS: Light, Dark, Auto
  AUTOR: Felipe Rodrigues - FullTime Technology
-->

# 📘 Manual de Uso: Agent Skills e Servidores MCP (`fulltime-node`)

> **Atualização Incremental Automática:** Este manual é gerado dinamicamente a partir das pastas `.github/skills/*/SKILL.md` e `.vscode/mcp.json`.  
> **Última sincronização:** 12/12/2026, 13:05:14 | **Skills ativas:** 11 | **MCPs ativos:** 4

---

## 🎯 1. Estratégia de Economia de Tokens (Mais por Menos)

| Ferramenta / Modelo | Quando Usar | Como Solicitar |
| :--- | :--- | :--- |
| **GitHub Copilot Free** *(Inline)* | Autocomplete rápido enquanto digita código no editor. | Apenas digite normalmente (até 2.000 sugestões/mês). |
| **Continue / Cline + Groq (`Llama 3.3 70B`)** | Refatorações médias, criação de rotas, ajustes de CSS/EJS e comandos Git. | Abra uma **nova sessão (`+`)** por tarefa e mencione a skill com `@`. |
| **Continue / Cline + Gemini (`gemini-3.6-flash`)** | Arquivos muito grandes ou leitura de múltiplos arquivos juntos (evita erro `413` de TPM do Groq). | Alterne o seletor de modelo para Gemini quando a tarefa envolver muitos arquivos. |

---

## 🧠 2. Catálogo de Agent Skills (`.github/skills/`)

| Skill | Caminho | Descrição / Objetivo | Como Solicitar (Prompt Modelo) |
| :--- | :--- | :--- | :--- |
| **auditar-permissoes-fulltime** | `.github/skills/auditar-permissoes-fulltime/SKILL.md` | Garante controle de acesso RBAC consistente em middleware, rotas Express, matriz de usuarios e views EJS. | `Leia @.github/skills/auditar-permissoes-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **backup-seguro-fulltime** | `.github/skills/backup-seguro-fulltime/SKILL.md` | Cria snapshots temporários em .tmp-backups/ antes de qualquer alteração em lote, valida sintaxe e limpa após aprovação. | `Leia @.github/skills/backup-seguro-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **criar-modulo-crud** | `.github/skills/criar-modulo-crud/SKILL.md` | Guia passo a passo para implementar um novo módulo CRUD completo na arquitetura modular da FullTime (MySQL schema, helpers, rota Express, view EJS e testes). | `Leia @.github/skills/criar-modulo-crud/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **distribuir-usb-fulltime** | `.github/skills/distribuir-usb-fulltime/SKILL.md` | Distribui arquivos validados entre C:\Projetos\fulltime-* e o pendrive D:\dev\fulltime-* sem criar duplicidades. | `Leia @.github/skills/distribuir-usb-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **gerenciar-pendencias-fulltime** | `.github/skills/gerenciar-pendencias-fulltime/SKILL.md` | Le, atualiza e mantem sincronizado o arquivo central C:/Projetos/PENDENCIAS.txt ao iniciar ou concluir tarefas nos projetos FullTime. | `Leia @.github/skills/gerenciar-pendencias-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **manter-readme-fulltime** | `.github/skills/manter-readme-fulltime/SKILL.md` | Atualiza ReadMe/README.md e README.md da raiz mantendo URLs reais, diagramas Mermaid ER e links relativos sincronizados. | `Leia @.github/skills/manter-readme-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **padrao-cabecalho-ejs** | `.github/skills/padrao-cabecalho-ejs/SKILL.md` | Aplica o padrão obrigatório de cabeçalho, estrutura EJS defensiva, Bootstrap 5.3 e suporte a temas Light/Dark/Auto da FullTime Technology. | `Leia @.github/skills/padrao-cabecalho-ejs/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **release-multi-repo-fulltime** | `.github/skills/release-multi-repo-fulltime/SKILL.md` | Executa commit, atualizacao de mensagens_commit.txt e push sincronizado nos tres repositorios FullTime. | `Leia @.github/skills/release-multi-repo-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **sincronizar-git-fulltime** | `.github/skills/sincronizar-git-fulltime/SKILL.md` | Sincroniza módulos compartilhados entre fulltime-apps, fulltime-ERP e fulltime-node, atualiza mensagens_commit.txt em UTF-8 e envia alterações ao GitHub. | `Leia @.github/skills/sincronizar-git-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **sincronizar-nucleo-fulltime** | `.github/skills/sincronizar-nucleo-fulltime/SKILL.md` | Propaga alteracoes do nucleo compartilhado entre fulltime-node, fulltime-ERP e fulltime-apps sem sobrescrever menus ou rotas especificas. | `Leia @.github/skills/sincronizar-nucleo-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |
| **smart-search-fulltime** | `.github/skills/smart-search-fulltime/SKILL.md` | Implementa e mantém a busca inteligente autoparametrizável por módulo (Front-end ES6 + Back-end Node.js/MySQL orientado por metadados declarativos) nos projetos FullTime. | `Leia @.github/skills/smart-search-fulltime/SKILL.md e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.` |

---

## 🔌 3. Servidores MCP Configurados (`Model Context Protocol`)

| Servidor MCP | Origem | Comando Portável | Exemplos de Uso no Chat |
| :--- | :--- | :--- | :--- |
| **filesystem** | `.vscode/mcp.json` | `npx -y @modelcontextprotocol/server-filesystem ${workspaceFolder}/../fulltime-node ${workspaceFolder}/../fulltime-ERP ${workspaceFolder}/../fulltime-apps` | Compare o arquivo @views/empresa.ejs do fulltime-node com @views/index.ejs deste projeto. |
| **git** | `.vscode/mcp.json` | `npx -y @modelcontextprotocol/server-git` | Verifique o git status e o diff das alterações atuais antes de preparar o commit. |
| **memory** | `.vscode/mcp.json` | `npx -y @modelcontextprotocol/server-memory` | Use o servidor MCP para consultar o contexto do projeto. |
| **fetch** | `.vscode/mcp.json` | `npx -y @modelcontextprotocol/server-fetch` | Use o servidor MCP para consultar o contexto do projeto. |

---

## 🛠️ 4. Prompts Prontos para o Dia a Dia (Copiar e Colar)

### 🔹 Refatorar Página EJS (Cabeçalho, UX/UI e Locals)
```text
Leia @.github/skills/padrao-cabecalho-ejs/SKILL.md e @views/partials/head.ejs. Analise o arquivo @views/<arquivo>.ejs e sua rota correspondente. Apresente primeiro um plano resumido do que será ajustado sem inventar variáveis novas e, após minha confirmação, entregue o código completo sem truncar.
```

### 🔹 Criar Novo Módulo CRUD Completo
```text
Leia @.github/skills/criar-modulo-crud/SKILL.md e consulte o schema atual do banco via AX API conforme .clinerules. Crie a estrutura completa do módulo <nome-do-modulo> (schema, rota, view EJS, permissões Admin/Operador e registro no menu/llms.txt) entregando cada arquivo completo.
```

### 🔹 Auditar Permissões (Admin vs Operador)
```text
Leia @.github/skills/auditar-permissoes-fulltime/SKILL.md e verifique se as rotas e botões da view @views/<modulo>.ejs respeitam a regra: Admin visualiza e edita; Operador apenas consulta.
```

### 🔹 Sincronizar Núcleo ou Commits Git
```text
Leia @.github/skills/sincronizar-git-fulltime/SKILL.md, verifique o status do repositório e sugira a mensagem de commit padronizada em Português (Brasil).
```

---

## 🔄 5. Como Manter Este Manual Sempre Atualizado

Sempre que você **criar, editar ou remover** uma pasta em `.github/skills/` ou adicionar um novo servidor em `.vscode/mcp.json`:

1. **Via Terminal (Windows / Linux / Termux):** `npm run manual-ia` (ou `node scripts/atualizar-manual-ia.js`).
2. **Via Agente IA (Automático):** O arquivo `.clinerules` instrui o Cline e o Continue a rodarem esse script automaticamente sempre que criarem ou alterarem uma skill ou MCP.
