@echo off
rem =========================================================
rem   ARQUIVO: parar_ambiente.bat
rem
rem   ENCERRADOR DO AMBIENTE PORTÁTIL (NGINX, NODE.JS E MYSQL)
rem
rem   Tecnologias:
rem   - Windows Batch (.bat)
rem   - Nginx (Proxy Reverso / Load Balancer)
rem   - Node.js / ExpressJS / Nodemon
rem   - MySQL 8.0+
rem
rem   Parâmetros (HELP):
rem   - parar_ambiente.bat            -> Encerra Nginx, todas as instâncias Node ativas (3001..3064) e o MySQL Portátil
rem   - parar_ambiente.bat <PORTA>    -> Encerra apenas a instância Node da porta informada (ex: parar_ambiente.bat 3002)
rem
rem   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
rem =========================================================

setlocal
title FullTime Node - Encerrando Ambiente Portavel

set "ONLY_PORT="
if not "%~1"=="" (
    echo %~1| findstr /R "^[0-9][0-9]*$" >nul
    if errorlevel 1 (
        echo [ERRO] Parametro invalido: "%~1". Use sem parametro ou informe uma porta Node ^(ex: 3002^).
        pause
        exit /b 1
    )
    set "ONLY_PORT=%~1"
)

set "SCRIPT_DIR=%~dp0"
if "%SCRIPT_DIR:~-1%"=="\" set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"
if exist "%SCRIPT_DIR%\server.js" (
    set "PROJECT_DIR=%SCRIPT_DIR%"
    for %%I in ("%SCRIPT_DIR%\..") do set "DEV_DIR=%%~fI"
) else (
    set "DEV_DIR=%SCRIPT_DIR%\dev"
    set "PROJECT_DIR=%DEV_DIR%\fulltime-node"
)
set "NGINX_DIR=%DEV_DIR%\nginx"
set "NGINX_EXE=%NGINX_DIR%\nginx.exe"
set "NGINX_PID_FILE=%NGINX_DIR%\logs\nginx-windows.pid"
set "MYSQL_DIR=%DEV_DIR%\mysql"
set "NODE_DIR=%DEV_DIR%\nodejs"
set "NODE_PID_DIR=%PROJECT_DIR%\logs\runtime"
set "ERRORS=0"

rem Gera o caractere ESC (ASCII 27) de forma nativa e define as cores ANSI
set "ESC="
for /f %%E in ('echo prompt $E ^| cmd') do set "ESC=%%E"
set "VERMELHO=%ESC%[91m"
set "VERDE=%ESC%[92m"
set "AMARELO=%ESC%[93m"
set "CIANO=%ESC%[96m"
set "MAGENTA=%ESC%[95m"
set "CINZA=%ESC%[90m"
set "NEGRITO=%ESC%[1m"
set "RESET=%ESC%[0m"

echo %CIANO%========================================================%RESET%
echo %NEGRITO%  ENCERRANDO AMBIENTE PORTAVEL - FULLTIME NODE%RESET%
echo %CIANO%========================================================%RESET%
echo.

if defined ONLY_PORT (
    echo %MAGENTA%[1/1]%RESET% %NEGRITO%Encerrando apenas a instancia Node da porta %ONLY_PORT%...%RESET%
    call :stop_node_port %ONLY_PORT%
    if errorlevel 1 set "ERRORS=1"
    goto :finish_stop
)

echo %MAGENTA%[1/3]%RESET% %NEGRITO%Encerrando NGINX...%RESET%
call :stop_nginx
if errorlevel 1 set "ERRORS=1"

echo %MAGENTA%[2/3]%RESET% %NEGRITO%Encerrando instancias do Node.js ^(fulltime-node^)...%RESET%
for /l %%P in (3001,1,3064) do (
    call :stop_node_port %%P
    if errorlevel 1 set "ERRORS=1"
)

echo %MAGENTA%[3/3]%RESET% %NEGRITO%Encerrando MySQL Portatil...%RESET%
call :stop_mysql
if errorlevel 1 set "ERRORS=1"

:finish_stop
echo.
if "%ERRORS%"=="0" (
    echo %VERDE%========================================================%RESET%
    echo %NEGRITO%%VERDE%  Servicos do ambiente encerrados.%RESET%
    echo %VERDE%========================================================%RESET%
) else (
    echo %VERMELHO%========================================================%RESET%
    echo %VERMELHO%  [ERRO] Alguns servicos nao puderam ser encerrados.%RESET%
    echo %VERMELHO%========================================================%RESET%
)
echo.
pause
exit /b %ERRORS%
:stop_nginx
if not exist "%NGINX_PID_FILE%" (
    call :recover_nginx_pid
    if errorlevel 1 (
        echo %CIANO%[INFO]%RESET% Nenhum processo NGINX desta instalacao foi encontrado.
        exit /b 0
    )
)

set "NGINX_PID="
for /f "usebackq tokens=1" %%I in ("%NGINX_PID_FILE%") do set "NGINX_PID=%%I"
if not defined NGINX_PID goto :recover_stale_nginx_pid
echo %NGINX_PID% | findstr /R "^[0-9][0-9]*$" >nul
if errorlevel 1 goto :recover_stale_nginx_pid
call :is_nginx_pid_running
if errorlevel 1 goto :recover_stale_nginx_pid

:stop_nginx_with_pid
"%NGINX_EXE%" -p "%NGINX_DIR%/" -c conf/nginx.conf -g "pid logs/nginx-windows.pid;" -s quit >nul 2>&1
for /l %%I in (1,1,5) do (
    call :is_nginx_pid_running
    if errorlevel 1 (
        del "%NGINX_PID_FILE%" >nul 2>&1
        echo %VERDE%[OK]%RESET% NGINX encerrado.
        exit /b 0
    )
    timeout /t 1 /nobreak >nul
)

echo %AMARELO%[AVISO]%RESET% O NGINX nao encerrou graciosamente; finalizando apenas o PID %NEGRITO%%NGINX_PID%%RESET%.
call :is_nginx_pid_running
if errorlevel 1 (
    del "%NGINX_PID_FILE%" >nul 2>&1
    echo %VERDE%[OK]%RESET% NGINX encerrado.
    exit /b 0
)
taskkill /F /T /PID %NGINX_PID% >nul 2>&1
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel encerrar o processo NGINX %NEGRITO%%NGINX_PID%%RESET%.
    exit /b 1
)
call :is_nginx_pid_running
if not errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% O processo NGINX %NEGRITO%%NGINX_PID%%RESET% continua ativo.
    exit /b 1
)
del "%NGINX_PID_FILE%" >nul 2>&1
echo %VERDE%[OK]%RESET% NGINX encerrado.
exit /b 0

:recover_stale_nginx_pid
del "%NGINX_PID_FILE%" >nul 2>&1
call :recover_nginx_pid
if errorlevel 1 (
    echo %CIANO%[INFO]%RESET% PID antigo removido; nenhum NGINX desta instalacao foi encontrado.
    exit /b 0
)
set "NGINX_PID="
for /f "usebackq tokens=1" %%I in ("%NGINX_PID_FILE%") do set "NGINX_PID=%%I"
call :is_nginx_pid_running
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel validar o PID recuperado do NGINX.
    exit /b 1
)
goto :stop_nginx_with_pid

:recover_nginx_pid
set "NGINX_DISCOVERY_FILE=%TEMP%\fulltime-nginx-master-%RANDOM%.tmp"
powershell.exe -NoProfile -Command "$exe = '%NGINX_EXE%'; $procs = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'nginx.exe' -and $_.ExecutablePath -ieq $exe -and ($_.CommandLine -like '*-c conf/nginx.conf*' -or $_.CommandLine -like '*-c conf/nginx-runtime.conf*') }); $ids = @($procs | ForEach-Object { $_.ProcessId }); $master = $procs | Where-Object { $ids -notcontains $_.ParentProcessId } | Select-Object -First 1; if ($master) { $master.ProcessId }" > "%NGINX_DISCOVERY_FILE%"
if errorlevel 1 (
    del "%NGINX_DISCOVERY_FILE%" >nul 2>&1
    exit /b 1
)
set "NGINX_MASTER_PID="
set /p "NGINX_MASTER_PID="<"%NGINX_DISCOVERY_FILE%"
del "%NGINX_DISCOVERY_FILE%" >nul 2>&1
if not defined NGINX_MASTER_PID exit /b 1
set "NGINX_PID=%NGINX_MASTER_PID%"
call :is_nginx_pid_running
if errorlevel 1 exit /b 1
>"%NGINX_PID_FILE%" echo %NGINX_PID%
if errorlevel 1 exit /b 1
echo %CIANO%[INFO]%RESET% PID do processo principal do NGINX recuperado.
exit /b 0

:is_nginx_pid_running
tasklist /FI "IMAGENAME eq nginx.exe" /FI "PID eq %NGINX_PID%" | findstr /I /C:"nginx.exe" >nul
if errorlevel 1 exit /b 1
powershell.exe -NoProfile -Command "$p = Get-CimInstance Win32_Process -Filter 'ProcessId=%NGINX_PID%'; if ($p -and $p.ExecutablePath -ieq '%NGINX_EXE%') { exit 0 } else { exit 1 }" >nul 2>&1
if errorlevel 1 exit /b 1
exit /b 0
:stop_node_port
set "TARGET_PORT=%~1"
set "NODE_PORT_PID_FILE=%NODE_PID_DIR%\node-%TARGET_PORT%.pid"
if exist "%NODE_PORT_PID_FILE%" (
    set "NODE_SUPERVISOR_PID="
    for /f "usebackq tokens=1" %%I in ("%NODE_PORT_PID_FILE%") do set "NODE_SUPERVISOR_PID=%%I"
    echo %NODE_SUPERVISOR_PID% | findstr /R "^[0-9][0-9]*$" >nul
    if not errorlevel 1 (
        call :is_node_supervisor_running
        if not errorlevel 1 goto :stop_node_supervisor
        tasklist /FI "PID eq %NODE_SUPERVISOR_PID%" | findstr /R /C:"[ ]%NODE_SUPERVISOR_PID%$" >nul
        if not errorlevel 1 (
            echo %AMARELO%[AVISO]%RESET% PID %NEGRITO%%NODE_SUPERVISOR_PID%%RESET% nao corresponde ao supervisor FullTime da porta %NEGRITO%%TARGET_PORT%%RESET%; processo deixado ativo.
        )
    )
    del "%NODE_PORT_PID_FILE%" >nul 2>&1
)
goto :stop_legacy_node_port

:stop_node_supervisor
taskkill /F /T /PID %NODE_SUPERVISOR_PID% >nul 2>&1
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel encerrar o supervisor Node PID %NEGRITO%%NODE_SUPERVISOR_PID%%RESET% da porta %NEGRITO%%TARGET_PORT%%RESET%.
    exit /b 1
)
for /l %%I in (1,1,5) do (
    call :is_node_supervisor_running
    if errorlevel 1 (
        del "%NODE_PORT_PID_FILE%" >nul 2>&1
        echo %VERDE%[OK]%RESET% Node e npm/nodemon da porta %NEGRITO%%TARGET_PORT%%RESET% encerrados.
        exit /b 0
    )
    timeout /t 1 /nobreak >nul
)
echo %VERMELHO%[ERRO]%RESET% O supervisor Node PID %NEGRITO%%NODE_SUPERVISOR_PID%%RESET% continua ativo.
exit /b 1

:is_node_supervisor_running
powershell.exe -NoProfile -Command "$port = [int]$env:TARGET_PORT; $pidValue = [int]$env:NODE_SUPERVISOR_PID; $project = $env:PROJECT_DIR; $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $pidValue); if ($p -and $p.Name -ieq 'cmd.exe' -and $p.CommandLine -like ('*' + $project + '*') -and $p.CommandLine -like '*npm.cmd*' -and $p.CommandLine -match 'npm\.cmd.*run (start|dev)' -and $p.CommandLine -like ('*PORT=' + $port + '*')) { exit 0 } else { exit 1 }" >nul 2>&1
exit /b %ERRORLEVEL%

:stop_legacy_node_port
set "PORT_STOP_ERROR="
for /f "tokens=5" %%I in ('netstat -ano -p tcp ^| findstr /R /C:":%TARGET_PORT% .*LISTENING"') do (
    call :stop_node_pid %%I
    if errorlevel 1 set "PORT_STOP_ERROR=1"
)
if defined PORT_STOP_ERROR exit /b 1
exit /b 0

:stop_node_pid
rem Aceita dois formatos de instancia FullTime:
rem   1) modo normal: node.exe "<projeto>\server.js"
rem   2) modo dev:    node.exe server.js, filho de um node.exe do nodemon do projeto
rem Retorna em NODE_TARGET_PID o processo a encerrar (arvore completa).
set "NODE_PID=%~1"
tasklist /FI "IMAGENAME eq node.exe" /FI "PID eq %NODE_PID%" | findstr /I /C:"node.exe" >nul
if errorlevel 1 exit /b 0
set "NODE_TARGET_FILE=%TEMP%\fulltime-node-target-%RANDOM%.tmp"
powershell.exe -NoProfile -Command "$proj = $env:PROJECT_DIR; $cur = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $env:NODE_PID); $target = $null; if ($cur -and $cur.CommandLine -and $cur.CommandLine.IndexOf($proj + '\server.js', [StringComparison]::OrdinalIgnoreCase) -ge 0) { $target = $cur.ProcessId } else { $n = $cur; for ($i = 0; $i -lt 6 -and $n; $i++) { $n = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $n.ParentProcessId); if ($n -and $n.Name -ieq 'node.exe' -and $n.CommandLine -and $n.CommandLine.IndexOf($proj, [StringComparison]::OrdinalIgnoreCase) -ge 0 -and $n.CommandLine -match 'nodemon') { $target = $n.ProcessId; break } } }; if ($target) { $target } else { exit 1 }" > "%NODE_TARGET_FILE%" 2>nul
set "NODE_TARGET_PID="
if exist "%NODE_TARGET_FILE%" set /p "NODE_TARGET_PID="<"%NODE_TARGET_FILE%"
del "%NODE_TARGET_FILE%" >nul 2>&1
if not defined NODE_TARGET_PID (
    echo %AMARELO%[AVISO]%RESET% PID %NEGRITO%%NODE_PID%%RESET% na porta %NEGRITO%%TARGET_PORT%%RESET% nao foi identificado como FullTime Node; deixado ativo.
    exit /b 1
)
taskkill /F /T /PID %NODE_TARGET_PID% >nul 2>&1
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel encerrar o Node PID %NEGRITO%%NODE_TARGET_PID%%RESET%.
    exit /b 1
)
if "%NODE_TARGET_PID%"=="%NODE_PID%" (
    echo %VERDE%[OK]%RESET% FullTime Node PID %NEGRITO%%NODE_PID%%RESET% encerrado.
) else (
    echo %VERDE%[OK]%RESET% FullTime Node ^(nodemon PID %NEGRITO%%NODE_TARGET_PID%%RESET%^) da porta %NEGRITO%%TARGET_PORT%%RESET% encerrado.
)
exit /b 0

:stop_mysql
set "MYSQL_STOP_ERROR="
for /f "tokens=5" %%I in ('netstat -ano -p tcp ^| findstr /R /C:":3306 .*LISTENING"') do (
    call :stop_mysql_pid %%I
    if errorlevel 1 set "MYSQL_STOP_ERROR=1"
)
if defined MYSQL_STOP_ERROR exit /b 1
exit /b 0

:stop_mysql_pid
if defined MYSQL_STOP_REQUESTED exit /b 0
set "MYSQL_PID=%~1"
tasklist /FI "IMAGENAME eq mysqld.exe" /FI "PID eq %MYSQL_PID%" | findstr /I /C:"mysqld.exe" >nul
if errorlevel 1 exit /b 0
powershell.exe -NoProfile -Command "$p = Get-CimInstance Win32_Process -Filter 'ProcessId=%MYSQL_PID%'; if ($p -and $p.ExecutablePath -ieq '%MYSQL_DIR%\bin\mysqld.exe') { exit 0 } else { exit 1 }" >nul 2>&1
if errorlevel 1 (
    echo %CINZA%[INFO] MySQL PID %MYSQL_PID% nao pertence ao MySQL portatil; deixado ativo.%RESET%
    exit /b 0
)
set "MYSQL_STOP_REQUESTED=1"
"%MYSQL_DIR%\bin\mysqladmin.exe" -h 127.0.0.1 -u root shutdown >nul 2>&1
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel solicitar o encerramento do MySQL PID %NEGRITO%%MYSQL_PID%%RESET%.
    exit /b 1
)
echo %VERDE%[OK]%RESET% Encerramento solicitado ao MySQL PID %NEGRITO%%MYSQL_PID%%RESET%.
exit /b 0
