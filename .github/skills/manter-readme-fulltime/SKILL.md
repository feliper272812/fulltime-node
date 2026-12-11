---
name: manter-readme-fulltime
description: Atualiza ReadMe/README.md e README.md da raiz mantendo URLs reais, diagramas Mermaid ER e links relativos sincronizados.
---
# Manutencao de Documentacao (README.md)

1. Edite sempre `ReadMe/README.md` primeiro e gere `README.md` na raiz trocando `](./` por `](./ReadMe/`.
2. Mantenha a URL oficial de cada repositorio (`fulltime-node`, `fulltime-ERP`, `fulltime-apps`).
3. Sempre que alterar tabelas em `private/js/*-schema.js`, atualize o bloco `erDiagram` correspondente e rode `npm run commits`.