/* =========================================================
  ARQUIVO: server.js
  Servidor Web em Javascript (Modularizado)
  Autor: Felipe Rodrigues - FullTime Technology
========================================================= */

const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');
const pino = require('pino');
const pinoHttp = require('pino-http');
const { randomBytes } = require('crypto');

const { hashPassword, isPasswordHash } = require('./private/js/password-utils');
const { CREATE_TABLE_CLIENTES_PJ_SQL } = require('./private/js/clientes-pj-schema');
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

const { dbConfig, DB_NAME, exigirAutenticacao } = require('./private/js/shared');
const { registerNewsRoutes } = require('./routes/news');
const { registerMarkdownEditorRoutes } = require('./routes/markdown-editor');

// Importação dos módulos de rotas
const indexRoutes = require('./routes/index');
const usuariosRoutes = require('./routes/usuarios');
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

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const sessionSecret = process.env.SESSION_SECRET || randomBytes(32).toString('hex');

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

// Configuração de Sessão
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

// Disponibiliza o usuário logado para todas as views e partials automaticamente
app.use((req, res, next) => {
  res.locals.usuarioLogado = req.session.usuario || null;
  next();
});

// Registro de todas as rotas da aplicação
registerMarkdownEditorRoutes(app, { exigirAutenticacao, projectDir: __dirname });
registerNewsRoutes(app, { mysql, dbConfig, DB_NAME, exigirAutenticacao });

app.use('/', indexRoutes);
app.use('/usuarios', usuariosRoutes);
app.use('/', clientesRoutes);
app.use('/fornecedores', fornecedoresRoutes);
app.use('/', produtosRoutes);
app.use('/', orcamentosRoutes);
app.use('/os', ordensServicoRoutes);
app.use('/conversor-webm-mp4', conversorWebmMp4Routes);
app.use('/apresentador', apresentadorRoutes);
app.use('/pdv', pdvRoutes);
app.use('/jsonreader5', jsonreader5Routes);
app.use('/remover-fundo', removerFundoRoutes);
app.use('/video-chat', videoChatRoutes);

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
    await conn.query(CREATE_TABLE_CLIENTES_PJ_SQL);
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

inicializarBanco()
  .then(() => {
    app.listen(PORT, HOST, () => {
      logger.info(`FullTime Technology rodando em: http://${HOST}:${PORT}`);
      logger.info(`Banco MySQL "${DB_NAME}" conectado e pronto!`);
    });
  })
  .catch((err) => {
    logger.fatal({ err }, 'Falha crítica ao iniciar o banco MySQL. Verifique se o MySQL Server Portatil está aberto.');
  });






