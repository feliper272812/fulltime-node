const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const projectDir = process.argv[2] || path.resolve(__dirname, '..');
const envFile = path.join(projectDir, '.env');
const exampleFile = path.join(projectDir, '.env.example');
const secretFile = path.join(projectDir, 'data', 'session-secret');

const secret = crypto.randomBytes(32).toString('hex');

let content;

if (fs.existsSync(exampleFile)) {
  const modelo = fs.readFileSync(exampleFile, 'utf8');
  content = modelo
    .replace('GERAR_AUTOMATICAMENTE_32_BYTES_HEX', secret)
    .replace(/\r?\n/g, '\r\n');
  if (!content.endsWith('\r\n')) {
    content += '\r\n';
  }
} else {
  content = [
    '# =========================================================',
    '# CONFIGURACOES DE AMBIENTE - FULLTIME NODE',
    '# Gerado automaticamente pelo iniciar_ambiente.bat',
    '# =========================================================',
    '',
    'NODE_ENV=production',
    'SESSION_NAME=fulltime.sid',
    `SESSION_SECRET=${secret}`,
    'SESSION_MAX_AGE_MS=28800000',
    'SESSION_RESAVE=false',
    'SESSION_SAVE_UNINITIALIZED=false',
    'COOKIE_HTTP_ONLY=true',
    'COOKIE_SECURE=false',
    'COOKIE_SAME_SITE=lax',
    '',
    'DB_HOST=127.0.0.1',
    'DB_PORT=3306',
    'DB_USER=root',
    'DB_PASSWORD=',
    'DB_NAME=fulltime_db',
    'DB_CONNECTION_LIMIT=10',
    '',
    'EMPRESA_RAZAO_SOCIAL=FullTime Technology Ltda',
    'EMPRESA_NOME_FANTASIA=FullTime Technology',
    'EMPRESA_CNPJ=45.723.174/0001-10',
    'EMPRESA_TELEFONE=(51) 3333-3333',
    'EMPRESA_EMAIL=contato@fulltime.com.br',
    'EMPRESA_CIDADE=Canoas',
    'EMPRESA_UF=RS',
    '',
    'ALLOW_USER_IMPORT=false',
    ''
  ].join('\r\n');
}

fs.writeFileSync(envFile, content, 'utf8');
fs.mkdirSync(path.dirname(secretFile), { recursive: true });
fs.writeFileSync(secretFile, `${secret}\n`, 'utf8');

console.log('[OK] Arquivo .env gerado a partir de .env.example com nova SESSION_SECRET.');