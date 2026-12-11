---
name: release-multi-repo-fulltime
description: Executa commit, atualizacao de mensagens_commit.txt e push sincronizado nos tres repositorios FullTime.
---
# Release Multi-Repositorio

1. Remova arquivos temporarios (`*.bak`, `*.txt` de auditoria) antes de adicionar arquivos.
2. Rode `npm run commits` para atualizar `mensagens_commit.txt` em UTF-8.
3. Faca `git add`, `git commit` (Conventional Commits) e `git push` em `fulltime-node`, `fulltime-ERP` e `fulltime-apps`.