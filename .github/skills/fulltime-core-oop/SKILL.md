---
name: fulltime-core-oop
description: Diretrizes da arquitetura OOP centralizada no fulltime-core (FullTimeServer, FTDomBus, API GraphQL e ferramentas CLI).
---
# Arquitetura Centralizada (fulltime-core)

1. **Herança OOP (`FullTimeServer`):** Todo módulo (`fulltime-node`, `fulltime-ERP`, `fulltime-apps`) estende `FullTimeServer` (`fulltime-core/src/FullTimeServer.js`), implementando tabelas via `onInitDatabase(conn)` e rotas específicas via `registerRoutes(app)`.
2. **Barramento DOM (`FTDomBus`):** Nunca crie `document.addEventListener` solto ou `onclick=` inline nas views EJS. Utilize sempre `window.FTDom` (`/core/js/ft-dom-events.js`) com atributos `data-ft-*`.
3. **API GraphQL (`/api/graphql`):** Endpoint único já registrado na classe base (`fulltime-core/routes/graphqlRoutes.js`), protegido por sessão ou header `X-Agent-Token`.
4. **Ferramentas CLI da Raiz:** Use `.\sincronizar_pendrive.bat` para espelhamento auditado (SHA-256) e `.\auditar_ambiente.bat` para validar MCPs e Skills.