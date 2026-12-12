---
name: backup-seguro-fulltime
description: Cria snapshots temporários em .tmp-backups/ antes de qualquer alteração em lote, valida sintaxe e limpa após aprovação.
---

# Skill: Backup Temporário Seguro Antes de Alterações

Use esta skill **antes** de modificar arquivos existentes, refatorar módulos ou aplicar scripts em lote.

## Fluxo Obrigatório
1. **Snapshot pré-alteração:** Copiar os arquivos-alvo para `.tmp-backups/<YYYYMMDD-HHmmss>/` mantendo a estrutura relativa.
2. **Execução controlada:** Aplicar as alterações sempre em UTF-8 sem BOM e sem truncar código.
3. **Validação pós-alteração:** Executar `node scripts/pos-alteracao-ia.js` (que roda `node --check` nos `.js` modificados).
4. **Rollback ou Limpeza:** Em caso de erro, restaurar a partir de `.tmp-backups/`; após validação/commit bem-sucedido, remover snapshots antigos.