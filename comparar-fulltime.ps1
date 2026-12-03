# ==============================================================================
# COMPARADOR DE PASTAS: C:\Projetos\fulltime-node (Atual) vs D:\dev\fulltime-node
# Apenas analisa, compara hash SHA256 e salva relatório (NÃO altera arquivos)
# ==============================================================================

$origem  = "C:\Projetos\fulltime-node"
$destino = "D:\dev\fulltime-node"

$pastaRelatorio = "C:\Projetos\fulltime-node\logs"
if (-not (Test-Path $pastaRelatorio)) {
    New-Item -ItemType Directory -Path $pastaRelatorio -Force | Out-Null
}

$timestamp  = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$arquivoTxt = Join-Path $pastaRelatorio "comparacao_$timestamp.txt"
$arquivoCsv = Join-Path $pastaRelatorio "comparacao_$timestamp.csv"

# Pastas ignoradas na varredura para não travar com milhares de arquivos de dependências/logs
$ignorarPastas = @("node_modules", ".git", "logs")

function Obter-ArquivosFiltrados {
    param([string]$CaminhoBase)

    Get-ChildItem -Path $CaminhoBase -Recurse -File -Force -ErrorAction SilentlyContinue | Where-Object {
        $relativo = $_.FullName.Substring($CaminhoBase.Length).TrimStart('\')
        $partes = $relativo.Split('\')
        $deveIgnorar = $false
        foreach ($p in $partes) {
            if ($ignorarPastas -contains $p) {
                $deveIgnorar = $true
                break
            }
        }
        -not $deveIgnorar
    }
}

Write-Host "`nVerificando caminhos..." -ForegroundColor Cyan
if (-not (Test-Path $origem)) {
    Write-Host "[ERRO] Pasta de origem não encontrada: $origem" -ForegroundColor Red
    exit
}
if (-not (Test-Path $destino)) {
    Write-Host "[ERRO] Pasta de destino não encontrada: $destino" -ForegroundColor Red
    exit
}

Write-Host "Mapeando arquivos em C:\Projetos\fulltime-node e D:\dev\fulltime-node..." -ForegroundColor Cyan

$arquivosOrigem  = Obter-ArquivosFiltrados -CaminhoBase $origem
$arquivosDestino = Obter-ArquivosFiltrados -CaminhoBase $destino

$mapaOrigem  = @{}
$mapaDestino = @{}

foreach ($f in $arquivosOrigem) {
    $rel = $f.FullName.Substring($origem.Length).TrimStart('\')
    $mapaOrigem[$rel] = $f
}

foreach ($f in $arquivosDestino) {
    $rel = $f.FullName.Substring($destino.Length).TrimStart('\')
    $mapaDestino[$rel] = $f
}

$todosCaminhos = ($mapaOrigem.Keys + $mapaDestino.Keys) | Sort-Object -Unique

$diferencas = New-Object System.Collections.Generic.List[PSObject]
$iguaisCount = 0

foreach ($rel in $todosCaminhos) {
    $emC = $mapaOrigem.ContainsKey($rel)
    $emD = $mapaDestino.ContainsKey($rel)

    if ($emC -and -not $emD) {
        $fC = $mapaOrigem[$rel]
        $diferencas.Add([PSCustomObject]@{
            Status       = "SO_NO_C (Novo)"
            Arquivo      = $rel
            Data_C       = $fC.LastWriteTime.ToString("dd/MM/yyyy HH:mm:ss")
            Data_D       = "-"
            Tamanho_C_KB = [math]::Round($fC.Length / 1KB, 2)
            Tamanho_D_KB = "-"
            AcaoSugerida = "Copiar C -> D"
        })
    }
    elseif (-not $emC -and $emD) {
        $fD = $mapaDestino[$rel]
        $diferencas.Add([PSCustomObject]@{
            Status       = "SO_NO_D (Extra/Antigo)"
            Arquivo      = $rel
            Data_C       = "-"
            Data_D       = $fD.LastWriteTime.ToString("dd/MM/yyyy HH:mm:ss")
            Tamanho_C_KB = "-"
            Tamanho_D_KB = [math]::Round($fD.Length / 1KB, 2)
            AcaoSugerida = "Avaliar exclusão ou backup no D"
        })
    }
    else {
        $fC = $mapaOrigem[$rel]
        $fD = $mapaDestino[$rel]

        $hashC = (Get-FileHash -Path $fC.FullName -Algorithm SHA256).Hash
        $hashD = (Get-FileHash -Path $fD.FullName -Algorithm SHA256).Hash

        if ($hashC -ne $hashD) {
            $maisRecente = if ($fC.LastWriteTime -gt $fD.LastWriteTime) {
                "Sobrescrever D com C (C mais recente)"
            } elseif ($fD.LastWriteTime -gt $fC.LastWriteTime) {
                "ATENÇÃO: D tem data mais recente que C!"
            } else {
                "Conteúdo diferente (mesma data)"
            }

            $diferencas.Add([PSCustomObject]@{
                Status       = "CONTEUDO_DIFERENTE"
                Arquivo      = $rel
                Data_C       = $fC.LastWriteTime.ToString("dd/MM/yyyy HH:mm:ss")
                Data_D       = $fD.LastWriteTime.ToString("dd/MM/yyyy HH:mm:ss")
                Tamanho_C_KB = [math]::Round($fC.Length / 1KB, 2)
                Tamanho_D_KB = [math]::Round($fD.Length / 1KB, 2)
                AcaoSugerida = $maisRecente
            })
        } else {
            $iguaisCount++
        }
    }
}

Write-Host "`n======================================================================" -ForegroundColor Yellow
Write-Host " RESUMO DA COMPARAÇÃO (Ignorando: $($ignorarPastas -join ', '))" -ForegroundColor Yellow
Write-Host "======================================================================" -ForegroundColor Yellow
Write-Host "Arquivos idênticos (OK) : $iguaisCount" -ForegroundColor Green
Write-Host "Diferenças encontradas  : $($diferencas.Count)" -ForegroundColor Red
Write-Host "----------------------------------------------------------------------`n" -ForegroundColor Yellow

if ($diferencas.Count -eq 0) {
    Write-Host "TUDO OK! As pastas C:\Projetos\fulltime-node e D:\dev\fulltime-node estão 100% sincronizadas." -ForegroundColor Green
} else {
    $diferencas | Format-Table Status, Arquivo, Data_C, Data_D, AcaoSugerida -AutoSize

    # Salva relatório em TXT e CSV para análise e decisão
    $cabecalho = @(
        "RELATÓRIO DE COMPARAÇÃO DE PASTAS - $(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')",
        "Origem (Referência) : $origem",
        "Destino (USB)       : $destino",
        "Arquivos Idênticos  : $iguaisCount",
        "Total de Diferenças : $($diferencas.Count)",
        ("======================================================================"),
        ""
    )
    $cabecalho | Out-File -FilePath $arquivoTxt -Encoding UTF8
    $diferencas | Format-Table -AutoSize | Out-String -Width 300 | Out-File -FilePath $arquivoTxt -Append -Encoding UTF8
    $diferencas | Export-Csv -Path $arquivoCsv -NoTypeInformation -Delimiter ";" -Encoding UTF8

    Write-Host "Relatórios salvos com sucesso em:" -ForegroundColor Cyan
    Write-Host " - TXT: $arquivoTxt" -ForegroundColor White
    Write-Host " - CSV: $arquivoCsv`n" -ForegroundColor White
}
