---
name: criar-modulo-crud
description: Guia passo a passo para implementar um novo módulo CRUD completo na arquitetura modular da FullTime (MySQL schema, helpers, rota Express, view EJS e testes).
---

# Skill: Criar Novo Módulo CRUD

Siga este checklist em ordem ao implementar qualquer novo cadastro ou módulo no sistema:

## Passo 1: Schema SQL (`private/js/<modulo>-schema.js`)
- Defina a criação idempotente da tabela (`CREATE TABLE IF NOT EXISTS ...`) usando `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`.
- Registre a inicialização da tabela no `server.js` durante o boot do MySQL.

## Passo 2: Validações e Utilitários (`private/js/<modulo>-utils.js`)
- Centralize sanitização de strings, validação de campos obrigatórios e formatação de dados.
- Reutilize constantes compartilhadas de `private/js/shared.js` (como lista de UFs, autenticação `exigirAutenticacao` e exportação CSV).

## Passo 3: Rota Express (`routes/<modulo>.js`)
- Implemente `GET /<modulo>` (renderização EJS), `GET /api/<modulo>` (listagem JSON), `POST /api/<modulo>` (criação), `PUT /api/<modulo>/:id` (edição) e `DELETE /api/<modulo>/:id` (exclusão).
- Proteja todas as rotas com `exigirAutenticacao` e utilize queries parametrizadas (`?`) com `mysql2/promise`.

## Passo 4: Interface EJS (`views/<modulo>/`) e Frontend (`public/js/<modulo>/`)
- Crie a interface seguindo a skill `padrao-cabecalho-ejs`, mantendo JavaScript desacoplado em `public/js/`.

## Passo 5: Testes Automatizados (`test/<modulo>.test.js`)
- Adicione testes unitários e de validação usando o runner nativo `node --test`.