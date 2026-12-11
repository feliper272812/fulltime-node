/**
 * ARQUIVO: scripts/atualizar-manual-ia.js
 * TÍTULO: Gerador Incremental do Manual de Skills e MCPs (FullTime Technology)
 * TECNOLOGIAS: Node.js (CommonJS), FileSystem (fs/path), Markdown
 * TEMAS: Light, Dark, Auto (Documentação Técnica)
 * AUTOR: Felipe Rodrigues - FullTime Technology
 */

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const repoName = path.basename(rootDir);
const skillsDir = path.join(rootDir, ".github", "skills");
const mcpLocalPath = path.join(rootDir, ".vscode", "mcp.json");
const readmeDir = path.join(rootDir, "ReadMe");
const outFile = path.join(readmeDir, "MANUAL-SKILLS-MCPS.md");

function extrairMetadadosSkill(skillMdPath, folderName) {
  const raw = fs.readFileSync(skillMdPath, "utf8").replace(/^\uFEFF/, "");
  let nome = folderName;
  let descricao = "Skill personalizada do projeto FullTime.";

  const fmMatch = raw.match(/^---\s*\n([\s\S]*?)\n---/);
  if (fmMatch) {
    const fm = fmMatch[1];
    const nameMatch = fm.match(/^name:\s*(.+)$/m);
    const descMatch = fm.match(/^description:\s*["']?(.+?)["']?$/m);
    if (nameMatch) nome = nameMatch[1].trim();
    if (descMatch) descricao = descMatch[1].trim();
  } else {
    const h1 = raw.match(/^#\s+(.+)$/m);
    if (h1) nome = h1[1].trim();
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith("#"));
    if (lines.length > 0) descricao = lines[0];
  }

  return {
    pasta: folderName,
    nome,
    descricao,
    caminhoRelativo: ".github/skills/" + folderName + "/SKILL.md"
  };
}

function listarSkills() {
  if (!fs.existsSync(skillsDir)) return [];
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
  const skills = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(skillsDir, entry.name, "SKILL.md");
    if (fs.existsSync(skillFile)) {
      skills.push(extrairMetadadosSkill(skillFile, entry.name));
    }
  }
  return skills.sort((a, b) => a.pasta.localeCompare(b.pasta));
}

function listarMcps() {
  const mcps = [];
  if (fs.existsSync(mcpLocalPath)) {
    try {
      const json = JSON.parse(fs.readFileSync(mcpLocalPath, "utf8").replace(/^\uFEFF/, ""));
      const servers = json.servers || json.mcpServers || {};
      for (const [key, cfg] of Object.entries(servers)) {
        mcps.push({
          nome: key,
          origem: ".vscode/mcp.json",
          comando: ((cfg.command || "") + " " + (cfg.args || []).join(" ")).trim()
        });
      }
    } catch (e) {
      mcps.push({ nome: "Erro ao ler .vscode/mcp.json", origem: ".vscode/mcp.json", comando: e.message });
    }
  }
  return mcps;
}

function gerarMarkdown() {
  const skills = listarSkills();
  const mcps = listarMcps();
  const agora = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const bt = String.fromCharCode(96);
  const fence = bt + bt + bt;

  const linhas = [
    "<!--",
    "  ARQUIVO: ReadMe/MANUAL-SKILLS-MCPS.md",
    "  TÍTULO: Manual Prático e Incremental de Skills e MCPs (" + repoName + ")",
    "  TECNOLOGIAS: Markdown, Agent Skills, MCP (Model Context Protocol), Cline, Continue, Groq, GitHub Copilot",
    "  TEMAS: Light, Dark, Auto",
    "  AUTOR: Felipe Rodrigues - FullTime Technology",
    "-->",
    "",
    "# 📘 Manual de Uso: Agent Skills e Servidores MCP (" + bt + repoName + bt + ")",
    "",
    "> **Atualização Incremental Automática:** Este manual é gerado dinamicamente a partir das pastas " + bt + ".github/skills/*/SKILL.md" + bt + " e " + bt + ".vscode/mcp.json" + bt + ".  ",
    "> **Última sincronização:** " + agora + " | **Skills ativas:** " + skills.length + " | **MCPs ativos:** " + mcps.length,
    "",
    "---",
    "",
    "## 🎯 1. Estratégia de Economia de Tokens (Mais por Menos)",
    "",
    "| Ferramenta / Modelo | Quando Usar | Como Solicitar |",
    "| :--- | :--- | :--- |",
    "| **GitHub Copilot Free** *(Inline)* | Autocomplete rápido enquanto digita código no editor. | Apenas digite normalmente (até 2.000 sugestões/mês). |",
    "| **Continue / Cline + Groq (" + bt + "Llama 3.3 70B" + bt + ")** | Refatorações médias, criação de rotas, ajustes de CSS/EJS e comandos Git. | Abra uma **nova sessão (" + bt + "+" + bt + ")** por tarefa e mencione a skill com " + bt + "@" + bt + ". |",
    "| **Continue / Cline + Gemini (" + bt + "gemini-3.6-flash" + bt + ")** | Arquivos muito grandes ou leitura de múltiplos arquivos juntos (evita erro " + bt + "413" + bt + " de TPM do Groq). | Alterne o seletor de modelo para Gemini quando a tarefa envolver muitos arquivos. |",
    "",
    "---",
    "",
    "## 🧠 2. Catálogo de Agent Skills (" + bt + ".github/skills/" + bt + ")",
    "",
    "| Skill | Caminho | Descrição / Objetivo | Como Solicitar (Prompt Modelo) |",
    "| :--- | :--- | :--- | :--- |"
  ];

  if (skills.length === 0) {
    linhas.push("| *Nenhuma skill encontrada* | " + bt + ".github/skills/" + bt + " | Adicione pastas com " + bt + "SKILL.md" + bt + " | " + bt + "npm run manual-ia" + bt + " |");
  } else {
    for (const s of skills) {
      const promptExemplo = "Leia @" + s.caminhoRelativo + " e aplique no arquivo @<caminho-do-arquivo> seguindo todas as regras do .clinerules, sem truncar o código.";
      linhas.push("| **" + s.pasta + "** | " + bt + s.caminhoRelativo + bt + " | " + s.descricao.replace(/\|/g, "\\|") + " | " + bt + promptExemplo + bt + " |");
    }
  }

  linhas.push(
    "",
    "---",
    "",
    "## 🔌 3. Servidores MCP Configurados (" + bt + "Model Context Protocol" + bt + ")",
    "",
    "| Servidor MCP | Origem | Comando Portável | Exemplos de Uso no Chat |",
    "| :--- | :--- | :--- | :--- |"
  );

  if (mcps.length === 0) {
    linhas.push("| *Nenhum MCP encontrado* | " + bt + ".vscode/mcp.json" + bt + " | — | Configure o " + bt + ".vscode/mcp.json" + bt + " |");
  } else {
    for (const m of mcps) {
      let exemploMcp = "Use o servidor MCP para consultar o contexto do projeto.";
      if (m.nome === "filesystem") {
        exemploMcp = "Compare o arquivo @views/empresa.ejs do fulltime-node com @views/index.ejs deste projeto.";
      } else if (m.nome === "git") {
        exemploMcp = "Verifique o git status e o diff das alterações atuais antes de preparar o commit.";
      }
      linhas.push("| **" + m.nome + "** | " + bt + m.origem + bt + " | " + bt + m.comando + bt + " | " + exemploMcp + " |");
    }
  }

  linhas.push(
    "",
    "---",
    "",
    "## 🛠️ 4. Prompts Prontos para o Dia a Dia (Copiar e Colar)",
    "",
    "### 🔹 Refatorar Página EJS (Cabeçalho, UX/UI e Locals)",
    fence + "text",
    "Leia @.github/skills/padrao-cabecalho-ejs/SKILL.md e @views/partials/head.ejs. Analise o arquivo @views/<arquivo>.ejs e sua rota correspondente. Apresente primeiro um plano resumido do que será ajustado sem inventar variáveis novas e, após minha confirmação, entregue o código completo sem truncar.",
    fence,
    "",
    "### 🔹 Criar Novo Módulo CRUD Completo",
    fence + "text",
    "Leia @.github/skills/criar-modulo-crud/SKILL.md e consulte o schema atual do banco via AX API conforme .clinerules. Crie a estrutura completa do módulo <nome-do-modulo> (schema, rota, view EJS, permissões Admin/Operador e registro no menu/llms.txt) entregando cada arquivo completo.",
    fence,
    "",
    "### 🔹 Auditar Permissões (Admin vs Operador)",
    fence + "text",
    "Leia @.github/skills/auditar-permissoes-fulltime/SKILL.md e verifique se as rotas e botões da view @views/<modulo>.ejs respeitam a regra: Admin visualiza e edita; Operador apenas consulta.",
    fence,
    "",
    "### 🔹 Sincronizar Núcleo ou Commits Git",
    fence + "text",
    "Leia @.github/skills/sincronizar-git-fulltime/SKILL.md, verifique o status do repositório e sugira a mensagem de commit padronizada em Português (Brasil).",
    fence,
    "",
    "---",
    "",
    "## 🔄 5. Como Manter Este Manual Sempre Atualizado",
    "",
    "Sempre que você **criar, editar ou remover** uma pasta em " + bt + ".github/skills/" + bt + " ou adicionar um novo servidor em " + bt + ".vscode/mcp.json" + bt + ":",
    "",
    "1. **Via Terminal (Windows / Linux / Termux):** " + bt + "npm run manual-ia" + bt + " (ou " + bt + "node scripts/atualizar-manual-ia.js" + bt + ").",
    "2. **Via Agente IA (Automático):** O arquivo " + bt + ".clinerules" + bt + " instrui o Cline e o Continue a rodarem esse script automaticamente sempre que criarem ou alterarem uma skill ou MCP.",
    ""
  );

  if (!fs.existsSync(readmeDir)) {
    fs.mkdirSync(readmeDir, { recursive: true });
  }
  fs.writeFileSync(outFile, linhas.join("\n"), "utf8");
  console.log("[OK] Manual incremental atualizado: " + outFile + " (" + skills.length + " skills, " + mcps.length + " MCPs)");
}

gerarMarkdown();
