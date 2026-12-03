# ==============================================================================
# TESTE SOMENTE LEITURA: INFRAESTRUTURA AX (NGINX 127.0.0.1:8080 + MYSQL + REGRAS)
# Não cria, não altera e não apaga nenhum arquivo
# ==============================================================================

$ip    = "127.0.0.1"
$porta = "8080"
$base  = "http://${ip}:${porta}"

Write-Host "`n--- 1. VERIFICANDO ARQUIVOS DE REGRAS AX (SOMENTE LEITURA) ---" -ForegroundColor Cyan
$arquivosAx = @(
    "public\llms.txt",
    "routes\axRoutes.js",
    ".github\copilot-instructions.md",
    ".clinerules"
)

foreach ($arq in $arquivosAx) {
    if (Test-Path $arq) {
        Write-Host "[OK] Encontrado: $arq" -ForegroundColor Green
    } else {
        Write-Host "[ALERTA] Ausente: $arq" -ForegroundColor Yellow
    }
}

Write-Host "`n--- 2. TESTANDO /llms.txt VIA NGINX ($base) ---" -ForegroundColor Cyan
try {
    $llms = Invoke-WebRequest -Uri "$base/llms.txt" -UseBasicParsing -ErrorAction Stop
    Write-Host "[OK] HTTP $($llms.StatusCode) - llms.txt acessível ($(($llms.Content).Length) caracteres)" -ForegroundColor Green
} catch {
    Write-Host "[ERRO] Falha ao acessar /llms.txt: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n--- 3. TESTANDO /api/ax/status E /api/ax/manifest ---" -ForegroundColor Cyan
try {
    $status = Invoke-RestMethod -Uri "$base/api/ax/status" -ErrorAction Stop
    Write-Host "[OK] Servidor: $($status.sistema) | MySQL ($($status.bancoDados.database)): $($status.bancoDados.status) ($($status.bancoDados.totalTabelas) tabelas)" -ForegroundColor Green

    $manifest = Invoke-RestMethod -Uri "$base/api/ax/manifest" -ErrorAction Stop
    Write-Host "[OK] Manifesto: $($manifest.protocolo) | Ferramentas: $($manifest.ferramentas.Count)" -ForegroundColor Green
} catch {
    Write-Host "[ERRO] Falha nos endpoints públicos AX: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n--- 4. TESTANDO AUTENTICAÇÃO E SCHEMA (/api/ax/schema) ---" -ForegroundColor Cyan
$matchToken = Select-String -Path ".env" -Pattern "^AX_AGENT_TOKEN=(.+)$" -ErrorAction SilentlyContinue
if ($matchToken) {
    $token = $matchToken.Matches.Groups[1].Value.Trim()
    try {
        $schema = Invoke-RestMethod -Uri "$base/api/ax/schema" -Headers @{ "X-Agent-Token" = $token } -ErrorAction Stop
        Write-Host "[OK] Autenticado via $($schema.autenticadoVia) | Banco: $($schema.database) | Tabelas lidas: $($schema.totalTabelas)" -ForegroundColor Green
    } catch {
        Write-Host "[ERRO] Falha ao autenticar no /api/ax/schema: $($_.Exception.Message)" -ForegroundColor Red
    }
} else {
    Write-Host "[ALERTA] AX_AGENT_TOKEN não encontrado no .env." -ForegroundColor Yellow
}
Write-Host ""
