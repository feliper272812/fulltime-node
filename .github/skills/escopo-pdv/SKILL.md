---
name: escopo-pdv
description: Guardrail obrigatório de isolamento do módulo PDV entre fulltime-pdv, fulltime-node e fulltime-apps antes de editar ou implementar qualquer arquivo de Frente de Caixa.
---

# Guardrail de Escopo e Isolamento do Módulo PDV

Antes de criar, alterar ou excluir qualquer arquivo relacionado ao módulo PDV (`routes/pdv*`, `views/pdv/*`, `public/js/pdv/*`, schemas ou atalhos de PDV), você **DEVE parar e perguntar explicitamente ao usuário** qual é o escopo exato da mudança:

1. **Apenas `fulltime-pdv`** (satélite dedicado de Frente de Caixa)
2. **Apenas `fulltime-node`** (suíte completa)
3. **Apenas `fulltime-apps`** (caso o módulo PDV venha a ser habilitado nele)
4. **Uma combinação específica** entre esses projetos

## Regras Invioláveis
* **Nunca replicar automaticamente** alterações de PDV entre `fulltime-pdv`, `fulltime-node` e `fulltime-apps` sem confirmação explícita do usuário.
* **Nunca centralizar** `routes/pdv*`, `views/pdv/*` ou `public/js/pdv/*` dentro do `fulltime-core`, mantendo cada satélite livre para evoluir seu fluxo operacional de caixa de forma independente.
* Ao propor uma mudança no PDV, listar claramente os arquivos que serão tocados em cada repositório autorizado e criar cópia `.bkp` antes de editar.