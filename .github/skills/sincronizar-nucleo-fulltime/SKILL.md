---
name: sincronizar-nucleo-fulltime
description: Propaga alteracoes do nucleo compartilhado entre fulltime-node, fulltime-ERP e fulltime-apps sem sobrescrever menus ou rotas especificas.
---
# Sincronizacao Segura do Nucleo Compartilhado

1. **Arquivos Compartilhados (podem ser replicados):** `private/js/shared.js`, `middlewares/permissoesMiddleware.js`, `routes/usuarios.js`, `routes/empresa.js`, `routes/creditos.js`, `iniciar_ambiente.*`, `parar_ambiente.*`, `backup.js`.
2. **Arquivos Especificos (NUNCA sobrescrever cegamente):** `views/partials/navbar.ejs`, `views/partials/nav-sistema.ejs`, `server.js`, `public/llms.txt`, `README.md`.
3. Sempre preserve o nome do atalho/launcher e a URL Git de cada projeto ao atualizar scripts ou documentacao.