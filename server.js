const path = require('path');
/* =========================================================
  ARQUIVO: server.js - FULLTIME TECHNOLOGY COMPLETO (OOP via FullTimeServer)
  Autor: Felipe Rodrigues - FullTime Technology (2026)
========================================================= */

const fs = require('fs');
const coreIrmaoPath = path.resolve(__dirname, '..', 'fulltime-core');
const { FullTimeServer } = fs.existsSync(coreIrmaoPath)
  ? require(coreIrmaoPath)
  : require('fulltime-core');
const { registerNewsRoutes } = require('./routes/news');
const { registerMarkdownEditorRoutes } = require('./routes/markdown-editor');
const { CREATE_TABLE_EDICOES_SQL, CREATE_TABLE_MATERIAS_SQL } = require('./private/js/news-schema');

class FullTimeNodeServer extends FullTimeServer {
  constructor() {
    super({
      appName: 'FullTime Technology',
      logPrefix: 'fulltime',
      rootDir: __dirname
    });
  }

  async onInitDatabase(conn) {
    await conn.query(CREATE_TABLE_EDICOES_SQL);
    await conn.query(CREATE_TABLE_MATERIAS_SQL);
  }

  registerRoutes(app) {
    app.use('/', require('./routes/portal-node'));
    const { dbConfig, DB_NAME, exigirAutenticacao } = this.shared;

    registerMarkdownEditorRoutes(app, { exigirAutenticacao, projectDir: __dirname });
    registerNewsRoutes(app, { mysql: this.mysql, dbConfig, DB_NAME, exigirAutenticacao });

    app.use('/', require('./routes/clientes'));
    app.use('/fornecedores', require('./routes/fornecedores'));
    app.use('/', require('./routes/produtos'));
    app.use('/', require('./routes/orcamentos'));
    app.use('/os', require('./routes/ordens-servico'));
    app.use('/conversor-webm-mp4', require('./routes/conversor-webm-mp4'));
    app.use('/apresentador', require('./routes/apresentador'));
    app.use('/pdv', require('./routes/pdv'));
    app.use('/jsonreader5', require('./routes/jsonreader5'));
    app.use('/remover-fundo', require('./routes/remover-fundo'));
    app.use('/video-chat', require('./routes/video-chat'));
  }
}

const server = new FullTimeNodeServer();
server.start().catch((err) => {
  server.logger.fatal({ err }, 'Falha crítica ao iniciar o FullTime Technology.');
  process.exitCode = 1;
});
