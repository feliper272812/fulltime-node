# ==============================================================================
# SINCRONIZAÇÃO SEGURA: C:\Projetos\fulltime-node -> D:\dev\fulltime-node
# Copia apenas arquivos novos/modificados (incluindo .github, .vscode, .clinerules)
# Ignora: node_modules, .git, logs e arquivos temporários
# ==============================================================================

$origem  = "C:\Projetos\fulltime-node"
$destino = "D:\dev\fulltime-node"

if (-not (Test-Path $destino)) {
    Write-Host "[ERRO] Unidade USB ou pasta de destino não encontrada: $destino" -ForegroundColor Red
    exit
}

Write-Host "`nIniciando sincronização de arquivos do projeto para o USB ($destino)..." -ForegroundColor Cyan

# /E = Copia subpastas (incluindo .github e .vscode)
# /XO = Ignora arquivos mais antigos (não sobrescreve se o destino for mais recente)
# /FFT = Tolera diferença de 2 segundos de data entre NTFS (C:) e FAT32/exFAT (USB D:)
# /XD = Exclui diretórios pesados/temporários
# /XF = Exclui arquivos de backup/temporários
robocopy $origem $destino /E /XO /FFT /XD "node_modules" ".git" "logs" /XF "*.bak" "*.tmp" /NP /NFL /NDL

Write-Host "`n======================================================================" -ForegroundColor Green
Write-Host "[OK] Sincronização concluída! Todas as novidades (AX, rotas e testes) estão no D:\." -ForegroundColor Green
Write-Host "======================================================================`n" -ForegroundColor Green
