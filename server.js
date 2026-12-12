/* =========================================================
  ARQUIVO: server.js

  SERVIDOR WEB EM JAVASCRIPT (MODULARIZADO)

  Tecnologias:
- Node.js
- Express.js
- MySQL2
- Pino Logger
- EJS (Embedded JavaScript)

  Tema:
- Light
- Dark
- Auto

  Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

// Carrega variáveis de ambiente do arquivo .env (Node.js 20.6+)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}
const pino = require('pino');
const pinoHttp = require('pino-http');
const MySQLStore = require('express-mysql-session')(session);

const { hashPassword, isPasswordHash } = require('./private/js/password-utils');
const { carregarSessionSecret } = require('./private/js/session-secret');
const { CREATE_TABLE_CLIENTES_SQL } = require('./private/js/clientes-schema');
const { CREATE_TABLE_FORNECEDORES_SQL } = require('./private/js/fornecedores-schema');
const { CREATE_TABLE_PRODUTOS_SQL } = require('./private/js/produtos-schema');
const {
  CREATE_TABLE_ORCAMENTOS_SQL,
  CREATE_TABLE_ORCAMENTO_ITENS_SQL
} = require('./private/js/orcamentos-schema');
const { CREATE_TABLE_ORDENS_SERVICO_SQL } = require('./private/js/ordens-servico-schema');
const {
  CREATE_TABLE_EDICOES_SQL,
  CREATE_TABLE_MATERIAS_SQL
} = require('./private/js/news-schema');

const { dbConfig, DB_NAME, exigirAutenticacao, pool } = require('./private/js/shared');
const { obterEmpresaAtiva } = require('./private/js/empresa-config');
const { obterTemasAtivos } = require('./private/js/temas-config');
const { carregarPermissoes } = require('./middlewares/permissoesMiddleware');
const { registerNewsRoutes } = require('./routes/news');
const { registerMarkdownEditorRoutes } = require('./routes/markdown-editor');

// Importação dos módulos de rotas
const indexRoutes = require('./routes/index');
const creditosRoutes = require('./routes/creditos');
const usuariosRoutes = require('./routes/usuarios');
const empresaRoutes = require('./routes/empresa');
const clientesRoutes = require('./routes/clientes');
const fornecedoresRoutes = require('./routes/fornecedores');
const produtosRoutes = require('./routes/produtos');
const orcamentosRoutes = require('./routes/orcamentos');
const ordensServicoRoutes = require('./routes/ordens-servico');
const conversorWebmMp4Routes = require('./routes/conversor-webm-mp4');
const apresentadorRoutes = require('./routes/apresentador');
const pdvRoutes = require('./routes/pdv');
const jsonreader5Routes = require('./routes/jsonreader5');
const removerFundoRoutes = require('./routes/remover-fundo');
const videoChatRoutes = require('./routes/video-chat');

/* /////////////////////////////////////////////////////////////////////// */
const axRoutes = require('./routes/axRoutes');
/* /////////////////////////////////////////////////////////////////////// */

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const sessionSecret = carregarSessionSecret(path.join(__dirname, 'data', 'session-secret'));

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`PORT inválida: ${process.env.PORT}`);
}

// Configuração do Logger Pino
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

let pinoPrettyDisponivel = false;
try {
  require.resolve('pino-pretty');
  pinoPrettyDisponivel = true;
} catch (_) {
  pinoPrettyDisponivel = false;
}

const logFileBase = path.join(logsDir, `fulltime-${PORT}`);
const loggerTargets = [
  {
    target: 'pino-roll',
    level: process.env.LOG_LEVEL || 'info',
    options: {
      file: logFileBase,
      frequency: 'daily',
      extension: '.log',
      dateFormat: 'yyyy-MM-dd',
      mkdir: true,
      limit: { count: 7 }
    }
  }
];

if (process.env.NODE_ENV !== 'production' && pinoPrettyDisponivel) {
  loggerTargets.push({
    target: 'pino-pretty',
    level: process.env.LOG_LEVEL || 'info',
    options: {
      colorize: true,
      singleLine: true,
      translateTime: 'SYS:dd/mm/yyyy HH:MM:ss',
      ignore: 'pid,hostname,port,req,res,responseTime',
      messageFormat: '[{port}] {msg}'
    }
  });
} else {
  loggerTargets.push({
    target: 'pino/file',
    level: process.env.LOG_LEVEL || 'info',
    options: { destination: 1 }
  });
}

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { port: PORT },
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'req.body.senha'],
    censor: '[OCULTO]'
  },
  serializers: {
    req: (req) => ({ method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode })
  },
  transport: {
    targets: loggerTargets
  }
});

app.use(pinoHttp({
  logger,
  autoLogging: {
    ignore: (req) => /\.(css|js|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|map)$/i.test(req.url.split('?')[0])
  },
  customSuccessMessage: (req, res, responseTime) =>
    `${req.method} ${req.url} -> ${res.statusCode} (${Math.round(responseTime)}ms)`,
  customErrorMessage: (req, res, err) =>
    `${req.method} ${req.url} -> ${res.statusCode} [ERRO: ${err.message}]`,
  customProps: () => ({ port: PORT })
}));

// Configuração do motor de templates EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 'loopback');

// Middlewares para leitura de formulários, JSON e arquivos estáticos
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/imagens', express.static(path.join(__dirname, 'public', 'images')));
// Migração e inicialização do banco MySQL
async function migrarSenhasUsuarios(conn) {
  let [colunas] = await conn.query('SHOW COLUMNS FROM usuarios');
  let nomesColunas = colunas.map(coluna => coluna.Field);
  const possuiSenhaLegada = nomesColunas.includes('senha');

  if (!nomesColunas.includes('senha_hash')) {
    await conn.query('ALTER TABLE usuarios ADD COLUMN senha_hash VARCHAR(255) NULL');
  }

  if (possuiSenhaLegada) {
    const [usuarios] = await conn.query('SELECT id, senha, senha_hash FROM usuarios');
    for (const usuario of usuarios) {
      if (isPasswordHash(usuario.senha_hash)) continue;
      if (usuario.senha === null || usuario.senha === undefined) {
        throw new Error(`Não foi possível migrar a senha do usuário ${usuario.id}.`);
      }
      const senhaHash = await hashPassword(String(usuario.senha));
      await conn.execute('UPDATE usuarios SET senha_hash = ? WHERE id = ?', [senhaHash, usuario.id]);
    }
  }

  const [usuariosMigrados] = await conn.query('SELECT id, senha_hash FROM usuarios');
  const senhaInvalida = usuariosMigrados.find(usuario => !isPasswordHash(usuario.senha_hash));
  if (senhaInvalida) {
    throw new Error(`A senha do usuário ${senhaInvalida.id} não foi migrada corretamente.`);
  }

  if (possuiSenhaLegada) {
    await conn.query('ALTER TABLE usuarios DROP COLUMN senha');
  }
  await conn.query('ALTER TABLE usuarios MODIFY COLUMN senha_hash VARCHAR(255) NOT NULL');
}

async function inicializarBanco() {
  const conn = await mysql.createConnection(dbConfig);
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await conn.query(`USE \`${DB_NAME}\`;`);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario VARCHAR(100) NOT NULL UNIQUE,
        senha_hash VARCHAR(255) NOT NULL,
        departamento VARCHAR(100) DEFAULT 'Geral',
        imagem LONGTEXT NULL,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await migrarSenhasUsuarios(conn);

    const [colunasPerfil] = await conn.query("SHOW COLUMNS FROM usuarios LIKE 'perfil'");
    if (colunasPerfil.length === 0) {
      await conn.query("ALTER TABLE usuarios ADD COLUMN perfil ENUM('admin', 'gerente', 'operador', 'custom') NOT NULL DEFAULT 'operador' AFTER departamento");
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS usuario_permissoes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT NOT NULL,
        departamento VARCHAR(50) NOT NULL,
        pode_visualizar TINYINT(1) NOT NULL DEFAULT 1,
        pode_criar TINYINT(1) NOT NULL DEFAULT 0,
        pode_editar TINYINT(1) NOT NULL DEFAULT 0,
        pode_excluir TINYINT(1) NOT NULL DEFAULT 0,
        pode_exportar TINYINT(1) NOT NULL DEFAULT 0,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_usuario_permissoes_usuario
          FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
          ON DELETE CASCADE,
        CONSTRAINT uq_usuario_departamento
          UNIQUE (usuario_id, departamento)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [admins] = await conn.query("SELECT COUNT(*) AS total FROM usuarios WHERE perfil = 'admin'");
    if (admins.at(0) && Number(admins.at(0).total) === 0) {
      await conn.query("UPDATE usuarios SET perfil = 'admin' ORDER BY id ASC LIMIT 1");
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS clientes_pf (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        nome_completo VARCHAR(200) NOT NULL,
        cpf CHAR(11) NOT NULL UNIQUE,
        data_nascimento DATE NULL,
        rg VARCHAR(30) NULL,
        sexo VARCHAR(20) NULL,
        telefone VARCHAR(30) NULL,
        celular VARCHAR(30) NULL,
        email VARCHAR(254) NULL,
        cep VARCHAR(9) NULL,
        rua VARCHAR(255) NULL,
        numero VARCHAR(40) NULL,
        bairro VARCHAR(150) NULL,
        cidade VARCHAR(150) NULL,
        estado CHAR(2) NULL,
        observacoes TEXT NULL,
        data_cadastro DATETIME(3) NOT NULL,
        data_alteracao DATETIME(3) NOT NULL,
        INDEX idx_clientes_pf_nome (nome_completo)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    await conn.query(CREATE_TABLE_CLIENTES_SQL);
    await conn.query(CREATE_TABLE_FORNECEDORES_SQL);
    await conn.query(CREATE_TABLE_PRODUTOS_SQL);
    await conn.query(CREATE_TABLE_ORCAMENTOS_SQL);
    await conn.query(CREATE_TABLE_ORCAMENTO_ITENS_SQL);
    await conn.query(CREATE_TABLE_ORDENS_SERVICO_SQL);
    await conn.query(CREATE_TABLE_EDICOES_SQL);
    await conn.query(CREATE_TABLE_MATERIAS_SQL);
  } finally {
    await conn.end();
  }
}

async function iniciarServidor() {
  await inicializarBanco();

  const sessionMaxAge = Number(process.env.SESSION_MAX_AGE_MS) || (1000 * 60 * 60 * 8);

  const sessionStore = new MySQLStore({
    ...dbConfig,
    database: DB_NAME,
    expiration: sessionMaxAge,
    connectionLimit: 5,
    schema: { tableName: 'express_sessions' }
  });
  await sessionStore.onReady();

  app.use(session({
    name: process.env.SESSION_NAME || 'fulltime.sid',
    secret: process.env.SESSION_SECRET || sessionSecret,
    store: sessionStore,
    resave: process.env.SESSION_RESAVE === 'true',
    saveUninitialized: process.env.SESSION_SAVE_UNINITIALIZED === 'true',
    cookie: {
      maxAge: sessionMaxAge,
      httpOnly: process.env.COOKIE_HTTP_ONLY !== 'false',
      sameSite: process.env.COOKIE_SAME_SITE || 'lax',
      secure: (process.env.COOKIE_SECURE || process.env.SESSION_COOKIE_SECURE) === 'true'
    }
  }));

  app.use(async (req, res, next) => {
    try {
      res.locals.usuarioLogado = req.session.usuario || null;
      res.locals.empresa = await obterEmpresaAtiva(pool);
      res.locals.temasSistema = await obterTemasAtivos(pool);
      next();
    } catch (err) {
      next(err);
    }
  });

  app.use(carregarPermissoes);

  registerMarkdownEditorRoutes(app, { exigirAutenticacao, projectDir: __dirname });
  registerNewsRoutes(app, { mysql, dbConfig, DB_NAME, exigirAutenticacao });

  app.use('/', indexRoutes);
  app.use('/creditos', creditosRoutes);
  app.use('/usuarios', usuariosRoutes);
  app.use('/empresa', empresaRoutes);
  app.use('/', clientesRoutes);
  app.use('/fornecedores', fornecedoresRoutes);
  app.use('/', produtosRoutes);
  app.use('/', orcamentosRoutes);
  app.use('/os', ordensServicoRoutes);
  app.use('/conversor-webm-mp4', conversorWebmMp4Routes);
  app.use('/apresentador', apresentadorRoutes);

  /* ////////////////////////////////////////////////////// */
  app.use('/api/ax', axRoutes);
app.use("/api/search", require("./routes/smartSearchRoutes"));
  /* ////////////////////////////////////////////////////// */

  app.use('/pdv', pdvRoutes);
  app.use('/jsonreader5', jsonreader5Routes);
  app.use('/remover-fundo', removerFundoRoutes);
  app.use('/video-chat', videoChatRoutes);

  app.listen(PORT, HOST, () => {
    logger.info(`FullTime Technology rodando em: http://${HOST}:${PORT}`);
    logger.info(`Banco MySQL "${DB_NAME}" conectado e pronto!`);
  });
}

iniciarServidor().catch((err) => {
  logger.fatal({ err }, 'Falha crítica ao iniciar o servidor ou o banco MySQL.');
  process.exitCode = 1;
});

// --- TRATADORES GLOBAIS DE ERRO FATAL (RESILIÊNCIA DE CLUSTER) ---
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Exceção não tratada na instância:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Promise rejeitada sem tratamento:', reason);
  process.exit(1);
});
