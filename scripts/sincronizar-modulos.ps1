# ==============================================================================
# Caminho: scripts/sincronizar-modulos.ps1
# Descrição: Sincroniza módulos compartilhados entre o projeto atual e os
#            demais projetos irmãos (fulltime-node, fulltime-apps, fulltime-ERP)
#            usando Hash SHA256 e data de modificação mais recente.
# Tecnologias: PowerShell, SHA256
# Temas: Não aplicável (Script CLI)
# Autor: Felipe Rodrigues - FullTime Technology
# ==============================================================================

param(
    [switch]$Simular # Use -Simular para visualizar diferenças sem copiar
)

$ProjetoAtualDir = Split-Path $PSScriptRoot -Parent
$ProjetoAtualNome = Split-Path $ProjetoAtualDir -Leaf
$BaseDir = Split-Path $ProjetoAtualDir -Parent

# Módulos compartilhados entre fulltime-apps e fulltime-node
$ModulosApps = @(
    "routes\markdown-editor.js",
    "routes\apresentador.js",
    "routes\conversor-webm-mp4.js",
    "routes\jsonreader5.js",
    "routes\remover-fundo.js",
    "routes\video-chat.js",
    "routes\news.js",
    "views\markdown-editor",
    "views\apresentador",
    "views\conversor-webm-mp4",
    "views\jsonreader5",
    "views\remover-fundo",
    "views\video-chat",
    "views\news",
    "public\js\markdown-editor.js",
    "public\js\apresentador",
    "public\js\conversor-webm-mp4",
    "public\js\jsonreader5",
    "public\js\remover-fundo",
    "public\js\video-chat",
    "public\css\markdown-editor.css"
)

# Módulos compartilhados entre fulltime-ERP e fulltime-node
$ModulosERP = @(
    "routes\clientes.js",
    "routes\fornecedores.js",
    "routes\produtos.js",
    "routes\orcamentos.js",
    "routes\ordens-servico.js",
    "routes\pdv.js",
    "views\clientes",
    "views\fornecedores",
    "views\produtos",
    "views\orcamentos",
    "views\ordens-servico",
    "views\pdv",
    "public\js\pdv"
)

# Arquivos globais compartilhados entre todos os 3 projetos
$ItensGlobais = @(
    "public\503.html",
    "public\images\Logotipos",
    "instalar_ambiente_linux.sh",
    "instalar_ambiente_termux.sh",
    "parar_ambiente.sh",
    "scripts\sincronizar-modulos.ps1"
)

function Copiar-SeMaisRecente {
    param(
        [string]$OrigemBase,
        [string]$DestinoBase,
        [string]$RelPath
    )

    $OrigemFull = Join-Path $OrigemBase $RelPath
    $DestinoFull = Join-Path $DestinoBase $RelPath
    $NomeOrigem = Split-Path $OrigemBase -Leaf
    $NomeDestino = Split-Path $DestinoBase -Leaf

    if (-not (Test-Path $OrigemFull)) { return }

    if ((Get-Item $OrigemFull).PSIsContainer) {
        Get-ChildItem -Path $OrigemFull -File -Recurse | ForEach-Object {
            $SubRel = $_.FullName.Substring($OrigemBase.Length).TrimStart('\')
            Copiar-SeMaisRecente -OrigemBase $OrigemBase -DestinoBase $DestinoBase -RelPath $SubRel
        }
        return
    }

    $HashOrigem = (Get-FileHash -Path $OrigemFull -Algorithm SHA256).Hash

    if (-not (Test-Path $DestinoFull)) {
        Write-Host "[NOVO -> $NomeDestino] $RelPath" -ForegroundColor Cyan
        if (-not $Simular) {
            New-Item -ItemType Directory -Path (Split-Path $DestinoFull -Parent) -Force | Out-Null
            Copy-Item -Path $OrigemFull -Destination $DestinoFull -Force
        }
        return
    }

    $HashDestino = (Get-FileHash -Path $DestinoFull -Algorithm SHA256).Hash
    if ($HashOrigem -eq $HashDestino) { return }

    $DataOrigem = (Get-Item $OrigemFull).LastWriteTime
    $DataDestino = (Get-Item $DestinoFull).LastWriteTime

    if ($DataOrigem -gt $DataDestino) {
        Write-Host "[ATUALIZAR -> $NomeDestino] $RelPath ($($DataOrigem.ToString('dd/MM HH:mm')) > $($DataDestino.ToString('dd/MM HH:mm')))" -ForegroundColor Green
        if (-not $Simular) {
            Copy-Item -Path $OrigemFull -Destination $DestinoFull -Force
        }
    }
}

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host " SINCRONIZAÇÃO A PARTIR DE: $ProjetoAtualNome $(if($Simular){'(SIMULAÇÃO)'})" -ForegroundColor Yellow
Write-Host "==================================================================" -ForegroundColor Cyan

$DirNode = Join-Path $BaseDir "fulltime-node"
$DirApps = Join-Path $BaseDir "fulltime-apps"
$DirERP  = Join-Path $BaseDir "fulltime-ERP"

if ($ProjetoAtualNome -eq "fulltime-apps") {
    foreach ($Item in ($ModulosApps + $ItensGlobais)) {
        Copiar-SeMaisRecente -OrigemBase $DirApps -DestinoBase $DirNode -RelPath $Item
    }
    foreach ($Item in $ItensGlobais) {
        Copiar-SeMaisRecente -OrigemBase $DirApps -DestinoBase $DirERP -RelPath $Item
    }
} elseif ($ProjetoAtualNome -eq "fulltime-ERP") {
    foreach ($Item in ($ModulosERP + $ItensGlobais)) {
        Copiar-SeMaisRecente -OrigemBase $DirERP -DestinoBase $DirNode -RelPath $Item
    }
    foreach ($Item in $ItensGlobais) {
        Copiar-SeMaisRecente -OrigemBase $DirERP -DestinoBase $DirApps -RelPath $Item
    }
} elseif ($ProjetoAtualNome -eq "fulltime-node") {
    foreach ($Item in ($ModulosApps + $ItensGlobais)) {
        Copiar-SeMaisRecente -OrigemBase $DirNode -DestinoBase $DirApps -RelPath $Item
    }
    foreach ($Item in ($ModulosERP + $ItensGlobais)) {
        Copiar-SeMaisRecente -OrigemBase $DirNode -DestinoBase $DirERP -RelPath $Item
    }
}

Write-Host "`nSincronização concluída!" -ForegroundColor Cyan