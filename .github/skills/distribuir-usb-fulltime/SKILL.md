---
name: distribuir-usb-fulltime
description: Sincroniza e audita via SHA-256 os projetos entre C:\Projetos e D:\dev usando sincronizar_pendrive.bat.
---
# Skill: Distribuição Controlada PC <-> Pendrive USB (D:\dev)

1. **Ferramenta Oficial:** Execute `C:\Projetos\sincronizar_pendrive.bat` (suporta `-CheckOnly`, `-Reverso`, `-Projeto <nome>`, `-SemEnv` e `-Help`).
2. **Escopo:** Sincroniza `fulltime-core`, `fulltime-node`, `fulltime-ERP`, `fulltime-apps`, `.vscode`, `.env`, `nginx/` e scripts da raiz para `D:\dev`, ignorando `node_modules`, `.git` e `logs`.
3. **Integridade:** Valida automaticamente via hash SHA-256 ao final da cópia.