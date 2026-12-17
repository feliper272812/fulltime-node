# 🌐 FullTime Node — Arquitetura Portável (NGINX + Cluster Node.js + MySQL)

Uma aplicação web full‑stack portável, multiplataforma e não bloqueante projetada para rodar diretamente em pendrive, armazenamento local, **Linux (Debian/MATE)** ou **Android (Termux)** sem exigir privilégios de administrador, combinando:

- **NGINX** como Proxy Reverso e Load Balancer (`ip_hash` + tolerância a falhas e fallback `503.html`)
- **Node.js / Express 5 (EJS)** em cluster dinâmico multi-instância (`1` a `64` instâncias)
- **MySQL 8.0+ / MariaDB** como banco de dados relacional e armazenamento compartilhado de sessões
- **Agent Experience (AX)** com documentação semântica (`public/llms.txt`) e API autenticada (`routes/axRoutes.js`)
- Front‑end responsivo em **HTML5**, **CSS3 (Bootstrap 5.3)** e **JavaScript ES6** com suporte nativo a **30 temas diferentes**

---

## 📋 Pré‑requisitos

### Windows (Ambiente Portável)
- Descompactar os binários portáveis na pasta `/dev/` (irmã de `fulltime-node`):
  - **Node.js** em `/dev/nodejs` (inclui `node.exe` e `npm.cmd`)
  - **MySQL 8.0+** em `/dev/mysql`
  - **NGINX** em `/dev/nginx`
- Permissão para abrir portas TCP acima de `1024` (`3001`–`3064` e `8080`, sem exigir administrador).

### Linux (Debian / Ubuntu / Linux Mint / MATE) e Android (Termux)
Utilize os scripts de provisionamento incluídos na raiz do repositório:
- **Linux:** `chmod +x instalar_ambiente_linux.sh && ./instalar_ambiente_linux.sh` (instala `nodejs` LTS, `nginx`, `mariadb-server`, `git` e aplica `chmod +x` nos scripts).
- **Android / Termux:** `chmod +x instalar_ambiente_termux.sh && ./instalar_ambiente_termux.sh` (instala `nodejs-lts`, `mariadb`, `git`, `openssl-tool`, inicializa `mariadb-install-db` e cria `~/.shortcuts`).

---

## 🚀 Instalação do Zero

### 1️⃣ Baixar ou clonar o repositório
~~~bash
git clone https://github.com/feliper272812/fulltime-node.git
~~~
*(Caso não tenha Git instalado, baixe o pacote via **`<> Code → Download ZIP`** no GitHub ou utilize o **GitHub.dev** / **GitHub Codespaces** diretamente no navegador).*

### 2️⃣ Primeira Configuração e Inicialização
Como o arquivo `.env` não é versionado no GitHub por segurança, inicie o ambiente com o parâmetro `novo`:

* **Windows:**
  ~~~powershell
  .\iniciar_ambiente.bat novo
  ~~~
* **Linux / Android (Termux):**
  ~~~bash
  ./iniciar_ambiente.sh novo
  ~~~

Esse comando executa automaticamente `scripts/gerar-env.js` (criando um `.env` limpo com uma `SESSION_SECRET` exclusiva de 64 caracteres hex e token `AX_AGENT_TOKEN`), inicializa o diretório de dados do MySQL/MariaDB caso esteja vazio, instala as dependências (`npm ci`), abre o seletor/cadastro de empresa ativa (`scripts/selecionar-empresa.js --novo`), sobe as instâncias Node.js e inicia o proxy NGINX em **`http://localhost:8080`** *(no Termux, o Node sobe diretamente em `http://localhost:8080` e na rede local `http://<IP_REDE>:8080`)*.

---

## ⚙️ Inicialização, Encerramento e Parâmetros CLI

Os scripts `iniciar_ambiente` e `parar_ambiente` são multiplataforma e executam automaticamente:
1. **Verificação de Sincronização Git:** consulta `origin/main` e alerta caso existam commits remotos para baixar (`git pull --rebase`), commits locais pendentes ou arquivos modificados.
2. **Atalhos Nativos do Sistema Operacional:**
   - **Windows:** cria atalhos `FullTime Node.lnk` na Área de Trabalho e no Menu Iniciar (`FullTime Technology`) com o ícone `fulltime-windows-shortcut.ico`.
   - **Linux (MATE/XDG):** gera `fulltime-node.desktop` em `~/.local/share/applications` e na Área de Trabalho marcado como confiável (`gio set ... metadata::trusted true`).
   - **Android (Termux):** gera o atalho `~/.shortcuts/FullTime Node.sh` com ícone para o **Termux:Widget**.
3. **Cálculo Dinâmico de Capacidade Máxima:** calcula em tempo real o limite seguro de instâncias Node com base em:
   - `max_connections` do MySQL/MariaDB (`(max_connections - 20) / 15`)
   - `worker_processes × worker_connections` do NGINX (`/ 32`)
   - Memória RAM disponível (`120 MB` por instância em produção; `220 MB` em modo `dev`) e núcleos de CPU (`cores × 2`), com teto de `64` instâncias.
4. **Geração Dinâmica do Proxy (`nginx-runtime.conf`):** reescreve o bloco `upstream fulltime_node` com `ip_hash` e `max_fails=3 fail_timeout=10s` apenas para as portas ativas (`3001` até `3000 + N`).

### Parâmetros de Inicialização (`iniciar_ambiente.bat` / `./iniciar_ambiente.sh`)

| Comando | Modo | Instâncias Node | Portas | Comportamento |
| :--- | :--- | :---: | :--- | :--- |
| `iniciar_ambiente` *(sem args)* | **Produção** | `4` *(padrão)* | `3001`–`3004` | Sobe MySQL, 4 processos `node server.js` e NGINX (`8080`). |
| `iniciar_ambiente <N>` | **Produção** | `<N>` *(1 a 64)* | `3001`–`3000+N` | Valida `<N>` contra o limite real de hardware/MySQL/NGINX. |
| `iniciar_ambiente dev` | **Desenvolvimento** | `1` *(padrão)* | `3001` | Executa via `nodemon` (`npm run dev`) com reload automático. |
| `iniciar_ambiente dev <N>` | **Desenvolvimento** | `<N>` *(1 a 64)* | `3001`–`3000+N` | Sobe `<N>` instâncias em modo desenvolvimento com `nodemon`. |
| `iniciar_ambiente novo` | **Nova Instalação** | `4` *(ou `<N>`)* | `3001`–`3000+N` | Regenera `.env` com nova `SESSION_SECRET` e abre o assistente `--novo` de empresa. |

### Parâmetros de Encerramento (`parar_ambiente.bat` / `./parar_ambiente.sh`)

| Comando | Efeito |
| :--- | :--- |
| `parar_ambiente` *(sem args)* | Encerra graciosamente NGINX, todas as instâncias Node ativas (`3001`–`3064`) e o MySQL/MariaDB portável. |
| `parar_ambiente <PORTA>` | Encerra apenas a instância Node (e árvore `nodemon`, se houver) da porta informada (ex.: `parar_ambiente 3002`). |

---
## 🏗️ Diagrama de Arquitetura (Proxy Reverso e Balanceamento)

~~~mermaid
flowchart LR
    Cliente(["🌐 Navegador do Usuário / Agente AX<br/>http://localhost:8080"])

    subgraph AmbientePortavel["💾 Ambiente Portável (/dev - Sem Admin)"]
        NGINX["🛡️ NGINX (Proxy Reverso & Load Balancer)<br/>nginx-runtime.conf | Porta: 8080 | ip_hash"]

        subgraph ClusterNode["⚙️ Cluster Backend: FullTimeNodeServer extends FullTimeServer"]
            N1["🟢 Instância Node 1<br/>127.0.0.1:3001"]
            N2["🟢 Instância Node 2<br/>127.0.0.1:3002"]
            N3["🟢 Instância Node 3<br/>127.0.0.1:3003"]
            N4["🟢 Instância Node N<br/>127.0.0.1:3000+N"]
        end

        DB[("🗄️ MySQL 8.0+ / MariaDB<br/>127.0.0.1:3306 | fulltime_db<br/>(mysql2/promise + express-mysql-session)")]
    end

    Cliente <-->|"HTTP / WebSockets"| NGINX
    NGINX <-->|"proxy_pass"| N1
    NGINX <-->|"proxy_pass"| N2
    NGINX <-->|"proxy_pass"| N3
    NGINX <-->|"proxy_pass"| N4

    N1 <-->|"Pool TCP / SQL"| DB
    N2 <-->|"Pool TCP / SQL"| DB
    N3 <-->|"Pool TCP / SQL"| DB
    N4 <-->|"Pool TCP / SQL"| DB

    style NGINX fill:#6f42c1,stroke:#3d1f7a,color:#fff,stroke-width:2px
    style N1 fill:#339933,stroke:#1b5e20,color:#fff
    style N2 fill:#339933,stroke:#1b5e20,color:#fff
    style N3 fill:#339933,stroke:#1b5e20,color:#fff
    style N4 fill:#339933,stroke:#1b5e20,color:#fff
    style DB fill:#00758F,stroke:#003b49,color:#fff,stroke-width:2px
~~~

---

## 🔄 Loop de Eventos do Node.js

~~~mermaid
%%{init: {'themeVariables': {'fontSize': '18px'}}}%%
flowchart TD
    Q1["<b>Req 01</b><br/>Cliente 1"]
    Q2["<b>Req 02</b><br/>Cliente 2"]
    Q3["<b>Req 03</b><br/>Cliente 3"]
    Q4["<b>Req 04</b><br/>Cliente 4"]

    EL(("<b>🔄 Event Loop</b><br/><i>(Single-Thread<br/>Não Bloqueante)</i>"))

    subgraph Pool["<b>⚙️ Thread Pool (Operações Assíncronas)</b>"]
        direction LR
        FS["&nbsp;&nbsp;filesystem&nbsp;&nbsp;"]
        NW["&nbsp;&nbsp;network&nbsp;&nbsp;"]
        PR["&nbsp;&nbsp;process&nbsp;&nbsp;"]
        OT["&nbsp;&nbsp;other&nbsp;&nbsp;"]
    end

    Q1 --> EL
    Q2 --> EL
    Q3 --> EL
    Q4 --> EL

    EL <==>|"Delega I/O / Callback concluído"| Pool

    style Q1 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style Q2 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style Q3 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style Q4 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style EL fill:#68a347,stroke:#ffffff,stroke-width:3px,color:#ffffff
    style Pool fill:#3f4438,stroke:#68a347,stroke-width:2px,color:#ffffff
    style FS fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style NW fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style PR fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style OT fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
~~~

---
## 📁 Estrutura de Diretórios do Ambiente

~~~text
/dev/
├── nginx/                               # Binários e configurações do NGINX
│   ├── conf/
│   │   ├── nginx.conf                   # Template base do proxy reverso
│   │   └── nginx-runtime.conf           # Gerado dinamicamente com as portas ativas
│   └── logs/                            # Logs e PIDs (nginx-windows.pid / nginx-runtime.pid)
│
├── nodejs/                              # Binários portáveis do Node.js (Windows)
├── mysql/                               # Binários e diretório data/ do MySQL Portável
│
└── fulltime-node/                       # Aplicação Web Principal (Arquitetura Modular)
    ├── .github/
    │   ├── copilot-instructions.md      # Regras globais de arquitetura e padrões do projeto
    │   └── skills/                      # Agent Skills (criar-modulo-crud, padrao-cabecalho-ejs, sincronizar-git-fulltime)
    ├── .vscode/                         # extensions.json, mcp.json e settings.json portáveis
    ├── middlewares/                     # permissoesMiddleware.js (Admin vs Operador)
    ├── routes/                          # Controladores Express (clientes/, axRoutes, usuarios, empresa, creditos, fornecedores, produtos, orcamentos, ordens-servico, news, markdown-editor, apresentador, conversor-webm-mp4, pdv, jsonreader5, remover-fundo, video-chat)
    ├── private/js/                      # shared.js, password-utils.js, session-secret.js, empresa-config.js, temas-config.js, vitrine-config.js e *-schema.js / *-utils.js
    ├── public/                          # 503.html, llms.txt, css/, js/ e images/ (fulltime-icones, Logotipos, Materias, News, Produtos, Usuarios)
    ├── views/                           # Templates EJS (partials, index, institucional, simbolos, retaguarda, empresa e módulos)
    ├── scripts/                         # gerar-env.js, selecionar-empresa.js, extrair-commits.js, pos-alteracao-ia.js, sincronizar-modulos.ps1 e migrações
    ├── data/                            # Arquivos JSON legados e backups de migração
    ├── test/                            # Suíte de testes automatizados (node --test) e testar-ax.ps1
    ├── logs/                            # Logs estruturados (Pino) e PIDs em logs/runtime/
    ├── Docs/                          # README.md, DNS.md, MANUAL-HOSTS-REMOTOS.md, guia-nodejs-android-termux.md
    ├── .clinerules                      # Diretrizes de arquitetura para assistentes de código
    ├── backup.js                        # Utilitário de backup completo para ~/Downloads
    ├── iniciar_ambiente.bat / .sh       # Inicializadores multiplataforma (Windows, Linux, Android/Termux)
    ├── parar_ambiente.bat / .sh         # Encerradores multiplataforma (total ou por porta)
    ├── instalar_ambiente_linux.sh       # Provisionamento automático Debian/Ubuntu/Mint
    ├── instalar_ambiente_termux.sh      # Provisionamento automático Android (Termux)
    ├── mensagens_commit.txt             # Histórico cronológico de commits em UTF-8
    ├── .env.example                     # Modelo de variáveis de ambiente
    ├── server.js                        # Núcleo Express, sessão MySQL, middlewares e boot das tabelas
    └── package.json                     # Dependências e scripts NPM
~~~

---

## 📊 Modelo da Base de Dados (`fulltime_db`)

O sistema cria e atualiza automaticamente todas as tabelas no MySQL/MariaDB durante a inicialização (`server.js` e `private/js/*-schema.js`) usando `utf8mb4_unicode_ci`.

~~~mermaid
erDiagram
    express_sessions {
        VARCHAR session_id PK
        INT expires
        MEDIUMTEXT data
    }

    temas_sistema {
        INT id PK "auto_increment"
        VARCHAR slug UK
        VARCHAR nome
        VARCHAR icone
        ENUM modo_base "light | dark"
        JSON variaveis_json
        INT ordem
        TINYINT padrao_sistema
        TINYINT ativo
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    empresas {
        INT id PK "auto_increment"
        VARCHAR razao_social
        VARCHAR nome_fantasia
        VARCHAR cnpj
        VARCHAR telefone
        VARCHAR email
        VARCHAR cidade
        VARCHAR uf
        TINYINT ativa
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    usuarios {
        INT id PK "auto_increment"
        VARCHAR username UK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR nome
        VARCHAR foto
        VARCHAR perfil "admin | operador"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    clientes {
        INT id PK "unsigned auto_increment"
        ENUM tipo "PF | PJ"
        VARCHAR documento UK "CPF ou CNPJ"
        TINYINT documento_valido
        VARCHAR nome_razao
        VARCHAR nome_fantasia
        DATE data_nascimento
        VARCHAR rg
        VARCHAR sexo
        VARCHAR ie
        DATE data_abertura
        VARCHAR porte
        VARCHAR regime_tributario
        VARCHAR nome_responsavel
        VARCHAR cargo
        VARCHAR telefone
        VARCHAR celular
        VARCHAR email
        VARCHAR cep
        VARCHAR rua
        VARCHAR numero
        VARCHAR bairro
        VARCHAR cidade
        CHAR estado "UF (2)"
        TEXT observacoes
        DATETIME data_cadastro
        DATETIME data_alteracao
    }

    fornecedores {
        INT id PK "unsigned auto_increment"
        VARCHAR razao_social
        VARCHAR cnpj UK
        VARCHAR nome_fantasia
        VARCHAR ie
        DATE data_abertura
        VARCHAR porte
        VARCHAR regime_tributario
        VARCHAR nome_responsavel
        VARCHAR cargo
        VARCHAR telefone
        VARCHAR celular
        VARCHAR email
        VARCHAR cep
        VARCHAR rua
        VARCHAR numero
        VARCHAR bairro
        VARCHAR cidade
        CHAR estado "UF (2)"
        TEXT observacoes
        DATETIME data_cadastro
        DATETIME data_alteracao
    }

    produtos {
        INT id PK "unsigned auto_increment"
        VARCHAR codigo UK
        VARCHAR codigo_barras UK
        VARCHAR sku UK
        VARCHAR nome
        VARCHAR marca
        VARCHAR categoria
        VARCHAR unidade
        VARCHAR ncm
        VARCHAR cest
        DECIMAL preco_custo
        DECIMAL preco_venda
        DECIMAL estoque
        DECIMAL estoque_minimo
        VARCHAR status
        TEXT descricao
        LONGTEXT imagem_base64
        VARCHAR imagem_nome
        VARCHAR local_imagem
        VARCHAR nome_arquivo_imagem
        DATETIME data_cadastro
        DATETIME data_alteracao
    }

    orcamentos {
        INT id PK "unsigned auto_increment"
        VARCHAR cliente
        DECIMAL valor_total
        DATETIME data_cadastro
        DATETIME data_alteracao
    }

    orcamento_itens {
        INT orcamento_id PK,FK "ON DELETE CASCADE"
        SMALLINT sequencia PK
        VARCHAR descricao
        INT quantidade
        DECIMAL valor_unitario
        DECIMAL subtotal
    }

    ordens_servico {
        INT id PK "unsigned auto_increment"
        DATE data_abertura
        ENUM status "Aberta | Em Andamento | Finalizada | Cancelada"
        ENUM prioridade "Baixa | Média | Alta | Urgente"
        VARCHAR cliente_nome
        VARCHAR cliente_telefone
        VARCHAR equipamento
        VARCHAR marca
        VARCHAR modelo
        VARCHAR numero_serie
        TEXT acessorios
        TEXT relato_problema
        TEXT servico_executado
        DECIMAL mao_de_obra
        DECIMAL pecas
        DECIMAL desconto
        DECIMAL valor_total
        TEXT observacoes
        DATETIME data_cadastro
        DATETIME data_alteracao
    }

    edicoes {
        VARCHAR id PK
        INT numero UK
        DATE data UK
        VARCHAR titulo
        VARCHAR status "Editando | Fechada"
        VARCHAR responsavel
        VARCHAR observacao
        VARCHAR arquivo
        DATETIME criado_em
        DATETIME atualizado_em
        DATETIME fechada_em
    }

    materias {
        VARCHAR edicao_id PK,FK "ON DELETE CASCADE"
        VARCHAR id PK
        TINYINT coluna
        INT ordem
        VARCHAR tipo
        VARCHAR status "Ativo | Inativo"
        VARCHAR categoria
        VARCHAR titulo
        TEXT link
        TEXT resumo
        VARCHAR autor
        VARCHAR tempo
        MEDIUMTEXT imagem
        VARCHAR legenda
        DATETIME criado_em
        DATETIME atualizado_em
    }

    creditos {
        INT id PK "auto_increment"
        VARCHAR nome
        TEXT descricao
        VARCHAR logotipo
        INT ordem
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    vitrine_paginas {
        VARCHAR slug PK
        VARCHAR titulo
        VARCHAR imagem_url
        ENUM formato "redondo | quadrado | retangular"
        INT largura_px
        INT altura_px
        INT escala_percentual
        TIMESTAMP atualizado_em
    }

    orcamentos ||--|{ orcamento_itens : "contém itens"
    edicoes ||--o{ materias : "publica matérias"
~~~

---

## 🤖 Agent Experience (AX), Skills & MCP

O repositório inclui suporte nativo para agentes de IA e automação no VS Code:

- **Manifesto `public/llms.txt`:** descreve a arquitetura, rotas públicas e endpoints de dados do sistema para modelos de linguagem.
- **API AX (`routes/axRoutes.js`):** endpoints de leitura autenticados via cabeçalho `X-Agent-Token` (configurado via `AX_AGENT_TOKEN` no `.env`), validados pelo script `test/testar-ax.ps1` e pela suíte `test/ax-routes.test.js`.
- **Regras de Workspace:** `.github/copilot-instructions.md` e `.clinerules` documentam os padrões de UI, segurança, banco MySQL e permissões (`Admin` vs `operador`).
- **Agent Skills (`.github/skills/`):**
  - `criar-modulo-crud`: geração padronizada de rotas, views EJS, validações e schemas MySQL.
  - `padrao-cabecalho-ejs`: padronização de cabeçalhos, temas Light/Dark/Auto e `locals` nas views.
  - `sincronizar-git-fulltime`: fluxo seguro de verificação, commit e sincronização entre repositório local e GitHub.
- **MCP (`.vscode/mcp.json`):** configuração dos servidores Model Context Protocol integrados ao ambiente de desenvolvimento.

---

## 🔐 Variáveis de Ambiente (`.env`)

O arquivo `.env` é gerado automaticamente por `scripts/gerar-env.js` na primeira execução (ou com o parâmetro `novo`) e contém:

| Grupo | Variáveis | Descrição |
| :--- | :--- | :--- |
| **Sessão & Cookie** | `NODE_ENV`, `SESSION_NAME`, `SESSION_SECRET`, `SESSION_MAX_AGE_MS`, `COOKIE_HTTP_ONLY`, `COOKIE_SECURE`, `COOKIE_SAME_SITE` | Compartilhamento de sessão via MySQL (`express_sessions`) entre todas as instâncias do cluster. Use `COOKIE_SECURE=true` apenas sob HTTPS. |
| **Banco de Dados** | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_CONNECTION_LIMIT` | Configuração do pool `mysql2/promise` (padrão `127.0.0.1:3306`, banco `fulltime_db`). |
| **White-Label** | `EMPRESA_RAZAO_SOCIAL`, `EMPRESA_NOME_FANTASIA`, `EMPRESA_CNPJ`, `EMPRESA_TELEFONE`, `EMPRESA_EMAIL`, `EMPRESA_CIDADE`, `EMPRESA_UF`, `EMPRESA_LOGOTIPO_SISTEMA`, `EMPRESA_LOGOTIPO_TERRA` | Dados da empresa ativa exibidos no sistema (sincronizados com a tabela `empresas`). |
| **Segurança & IA (AX)** | `ALLOW_USER_IMPORT`, `AX_AGENT_TOKEN` | Controle de importação inicial e token de leitura para agentes de IA (*Agent Experience*). |

---

## 🛠️ Scripts Utilitários e Testes

Dentro da pasta `fulltime-node`, os seguintes comandos NPM estão disponíveis:

~~~bash
npm start                        # Inicia uma instância em modo produção (server.js)
npm run dev                      # Inicia em modo desenvolvimento com nodemon
npm test                         # Executa a suíte de testes automatizados (node --test test/*.test.js)
npm run commits                  # Extrai o histórico cronológico de commits para mensagens_commit.txt (UTF-8)
node backup.js                   # Gera backup completo do projeto em ~/Downloads/fulltime-node-backup-<timestamp>
~~~

Scripts de migração de dados legados (JSON → MySQL):
- `npm run migrate:users-json` *(requer `ALLOW_USER_IMPORT=true`)*
- `npm run migrate:clientes-pj-json`
- `npm run migrate:fornecedores-json`
- `npm run migrate:produtos-json`
- `npm run migrate:orcamentos-json`
- `npm run migrate:ordens-servico-json`
- `npm run migrate:news-json`

---

## 📚 Documentação Complementar

### Documentação Específica do Módulo

### Documentação Central do Ecossistema (`fulltime-core`)
---

## 🤝 Contribuindo

1. Faça um **fork** do repositório.
2. Crie uma branch para sua feature: `git checkout -b minha-feature`.
3. Siga o padrão ES6 (`const`/`let`, arrow functions) e mantenha os cabeçalhos EJS, temas Light/Dark/Auto e validações centralizadas em `private/js/shared.js`.
4. Atualize os testes (`npm test`) e o `.env.example` quando adicionar novas variáveis.
5. Envie um **Pull Request** descrevendo as alterações.

---

## ⚖️ Licença

Este projeto é Software Livre desenvolvido por **Felipe de Oliveira Rodrigues** e licenciado sob a **GNU Affero General Public License v3.0 ou posterior** (`AGPL-3.0-or-later`).

> **Importante:** qualquer modificação, distribuição ou implantação em rede deve manter o código‑fonte completo aberto sob os mesmos termos da AGPL‑v3.

## Arquitetura Modular (Hub-and-Spoke)

Este projeto segue a arquitetura modular distribuida **Hub-and-Spoke** da **FullTime Technology**, garantindo independencia entre os satelites e centralizacao no nucleo (@fulltime/core):

```text
C:\Projetos\ (ou D:\dev\ ou ~/projetos/)
 â”œâ”€â”€ fulltime-core/       <-- NUCLEO OBRIGATORIO (Hub: FullTimeServer, FTDomBus, Middlewares, Assets base)
 â”œâ”€â”€ fulltime-ERP/        <-- SATELITE INDEPENDENTE (depende APENAS de ../fulltime-core)
 â”œâ”€â”€ fulltime-apps/       <-- SATELITE INDEPENDENTE (depende APENAS de ../fulltime-core)
 â””â”€â”€ fulltime-node/       <-- SUITE COMPLETA (depende de ../fulltime-core e agrega os modulos)
```

### Regras de IndependÃªncia Modular
* **DependÃªncia Local:** Cada satÃ©lite importa o nÃºcleo via "@fulltime/core": "file:../fulltime-core" no package.json.
* **Isolamento entre SatÃ©lites:** SatÃ©lites (fulltime-ERP, fulltime-apps, fulltime-node) nunca importam arquivos diretamente uns dos outros.
* **ResoluÃ§Ã£o em Cascata:** O servidor busca views e arquivos estÃ¡ticos primeiro no satÃ©lite ativo e, como fallback, no fulltime-core.
* **DocumentaÃ§Ã£o Central:** Consulte os guias tÃ©cnicos completos em ../fulltime-core/Docs/ (ou no repositÃ³rio fulltime-core/Docs).

## Documentação Centralizada no Hub (fulltime-core)

Os documentos de arquitetura, segurança, operação e manuais compartilhados estão centralizados no repositório núcleo (**Hub**):

 | [DNS](https://github.com/feliper272812/fulltime-core/blob/main/Docs/DNS.md) | [Hosts Remotos](https://github.com/feliper272812/fulltime-core/blob/main/Docs/MANUAL-HOSTS-REMOTOS.md) | [Skills e MCPs](https://github.com/feliper272812/fulltime-core/blob/main/Docs/MANUAL-SKILLS-MCPS.md)

## Documentação Técnica Centralizada (ulltime-core/Docs)

- [01 — Arquitetura Core OOP e Hub-and-Spoke](https://github.comfeliper272812/fulltime-core/blob/main/Docs/01-ARQUITETURA-CORE-OOP.md)
- [02 — Barramento Central de Eventos DOM (FTDomBus)](https://github.comfeliper272812/fulltime-core/blob/main/Docs/02-BARRAMENTO-DOM-FRONTEND.md)
- [03 — Segurança, Controle de Acesso (RBAC) e Menu Retaguarda](https://github.comfeliper272812/fulltime-core/blob/main/Docs/03-SEGURANCA-E-PERMISSOES.md)
- [04 — Orquestração de Ambiente, Parametrização e Isolamento de PIDs](https://github.comfeliper272812/fulltime-core/blob/main/Docs/04-ORQUESTRACAO-E-PARAMETRIZACAO.md)
- [05 — Stack Tecnológica e Ecossistema Multiplataforma](https://github.comfeliper272812/fulltime-core/blob/main/Docs/05-STACK-TECNOLOGICA-E-ECOSISTEMA.md)
- [06 — Reanálise Arquitetural, Modelo OSI e Engenharia de Software](https://github.comfeliper272812/fulltime-core/blob/main/Docs/06-REANALISE-ARQUITETURAL-E-ENGENHARIA.md)
- [07 — API GraphQL Centralizada (Node.js + MySQL)](https://github.comfeliper272812/fulltime-core/blob/main/Docs/07-API-GRAPHQL-MYSQL.md)
- [08 — Ambiente Portátil Multiplataforma](https://github.comfeliper272812/fulltime-core/blob/main/Docs/08-AMBIENTE-PORTAVEL-MULTIPLATAFORMA.md)
- [09 — Ambiente IDE (VS Code) e Ferramentas de IA](https://github.comfeliper272812/fulltime-core/blob/main/Docs/09-AMBIENTE-IDE-VSCODE-E-IA.md)
- [10 — Configuração de APIs Gratuitas](https://github.comfeliper272812/fulltime-core/blob/main/Docs/10-CONFIGURACAO-APIS-GRATUITAS.md)
- [11 — Prompts e Regras do Projeto](https://github.comfeliper272812/fulltime-core/blob/main/Docs/11-PROMPTS-E-REGRAS-PROJETO.md)
- [12 — Catálogo de Scripts Autômatos](https://github.comfeliper272812/fulltime-core/blob/main/Docs/12-CATALOGO-SCRIPTS-AUTOMATOS.md)
- [13 — Manual Completo de Instalação](https://github.comfeliper272812/fulltime-core/blob/main/Docs/13-MANUAL-INSTALACAO.md)
- [14 — Manual de Implementação e Desenvolvimento](https://github.comfeliper272812/fulltime-core/blob/main/Docs/14-MANUAL-IMPLEMENTACAO-E-DESENVOLVIMENTO.md)
- [15 — Desempenho, Eficiência e Otimização](https://github.comfeliper272812/fulltime-core/blob/main/Docs/15-DESEMPENHO-E-OTIMIZACAO.md)
- [Guia Node.js no Android (Termux)](https://github.comfeliper272812/fulltime-core/blob/main/Docs/guia-nodejs-android-termux.md)
- [Configuração de DNS](https://github.comfeliper272812/fulltime-core/blob/main/Docs/DNS.md)
- [Manual de Configuração de Hosts Remotos](https://github.comfeliper272812/fulltime-core/blob/main/Docs/MANUAL-HOSTS-REMOTOS.md)
- [Manual de Skills e MCPs](https://github.comfeliper272812/fulltime-core/blob/main/Docs/MANUAL-SKILLS-MCPS.md)
