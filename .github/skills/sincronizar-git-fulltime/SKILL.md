---
name: sincronizar-git-fulltime
description: Sincroniza módulos compartilhados entre fulltime-apps, fulltime-ERP e fulltime-node, atualiza mensagens_commit.txt em UTF-8 e envia alterações ao GitHub.
---

# Skill: Sincronizar Projetos e Atualizar mensagens_commit.txt

Execute este fluxo ao finalizar alterações em módulos compartilhados ou scripts de infraestrutura:

## 1. Sincronização entre Projetos Irmãos
- Execute o sincronizador bidirecional a partir do projeto alterado:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\sincronizar-modulos.ps1
  ```

## 2. Commit Semântico e Histórico Cronológico
- Realize o `git add` e `git commit` seguindo Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- Atualize o arquivo `mensagens_commit.txt` em UTF-8 usando o Node portátil e incorpore ao commit antes do `git push`:
  ```powershell
  C:\Projetos\nodejs\node.exe scripts/extrair-commits.js
  git add mensagens_commit.txt
  git commit --amend --no-edit
  git push
  ```