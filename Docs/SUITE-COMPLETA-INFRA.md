# Infraestrutura da Suíte Completa — FullTime Technology (`fulltime-node`)

**Classe:** `FullTimeNodeServer extends FullTimeServer`  
**Documentação Central do Núcleo:** `../fulltime-core/Docs/`

---

## 1. Escopo Arquitetural

O **FullTime Node** (`fulltime-node`) é a distribuição completa do ecossistema **FullTime Technology**, unificando sob uma única instância `FullTimeNodeServer` (logs `fulltime-<PORT>.log`) tanto os módulos administrativos do **ERP** quanto todas as ferramentas operacionais e editoriais do **Apps** (incluindo o **Constantino News**).

### Composição de Banco e Rotas
* **Banco de Dados (`onInitDatabase`):** Inicializa as tabelas base do `FullTimeServer` somadas às tabelas editoriais `edicoes` e `materias` (`private/js/news-schema.js`).
* **Rotas Integradas (`registerRoutes`):** Combina `clientes`, `fornecedores`, `produtos`, `orcamentos`, `ordens-servico` com `pdv`, `news`, `markdown-editor`, `jsonreader5`, `remover-fundo`, `video-chat`, `apresentador` e `conversor-webm-mp4`.
* **Navegação Unificada (`navbar.ejs` + `nav-sistema.ejs`):** Oferece acesso tanto aos módulos operacionais quanto ao dropdown administrativo **Retaguarda**, governado pelo middleware central de permissões.
