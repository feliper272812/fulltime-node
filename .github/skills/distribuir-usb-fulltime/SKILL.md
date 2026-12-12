---
name: distribuir-usb-fulltime
description: Distribui arquivos validados entre C:\Projetos\fulltime-* e o pendrive D:\dev\fulltime-* sem criar duplicidades.
---

# Skill: Distribuição Controlada PC ↔ Pendrive USB (D:\dev)

Use esta skill sempre que sincronizar código, skills ou configurações entre o PC (`C:\Projetos`) e o pendrive (`D:\dev`).

## Regras Obrigatórias
1. **Destino único no pendrive:** Sincronizar **apenas** para `D:\dev\fulltime-*` (e `D:\dev\nginx` para `nginx.conf` e `503.html`). Nunca criar `D:\Projetos`.
2. **Exclusões obrigatórias:** Ignorar `node_modules`, `.git`, `logs`, `.tmp-backups`, `*.bak` e `.env` ao espelhar arquivos.
3. **Verificação:** Confirmar existência da unidade `D:\dev` antes de iniciar a cópia.