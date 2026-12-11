---
name: auditar-permissoes-fulltime
description: Garante controle de acesso RBAC consistente em middleware, rotas Express, matriz de usuarios e views EJS.
---
# Auditoria de Permissoes (RBAC)

1. Todo modulo administrativo ou operacional deve constar em `DEPARTAMENTOS_SISTEMA` (`middlewares/permissoesMiddleware.js`) e `LABELS_DEPARTAMENTOS` (`routes/usuarios.js`).
2. Modulos administrativos (`usuarios`, `empresa`, `creditos`) devem ser bloqueados por padrao para `gerente` e `operador`.
3. Proteja rotas com `exigirPermissao(dep, acao)` e condicione botoes na view EJS.