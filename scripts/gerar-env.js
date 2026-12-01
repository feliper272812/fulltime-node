const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const projectDir = process.argv[2] || path.resolve(__dirname, '..');
const envFile = path.join(projectDir, '.env');
const secretFile = path.join(projectDir, 'data', 'session-secret');

const secret = crypto.randomBytes(32).toString('hex');

const content = [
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
  'ALLOW_USER_IMPORT=false',
  ''
].join('\r\n');

fs.writeFileSync(envFile, content, 'utf8');
fs.mkdirSync(path.dirname(secretFile), { recursive: true });
fs.writeFileSync(secretFile, `${secret}\n`, 'utf8');

console.log('[OK] Arquivo .env gerado com nova SESSION_SECRET.');



