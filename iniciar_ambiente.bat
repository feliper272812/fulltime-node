@echo off
setlocal
title Ambiente Portatil - Node.js, MySQL, Express, EJS e Nginx

rem Uso: iniciar_ambiente.bat        -> modo normal (usa .env existente)
rem      iniciar_ambiente.bat dev    -> modo dev (usa .env existente + nodemon)
rem      iniciar_ambiente.bat novo   -> nova instalacao (regenera .env limpo)
set "DEV_MODE="
set "NEW_INSTALL="
if /I "%~1"=="dev" (
    set "DEV_MODE=1"
) else if /I "%~1"=="novo" (
    set "NEW_INSTALL=1"
) else if not "%~1"=="" (
    echo [ERRO] Parametro invalido: "%~1". Use sem parametro, "dev" ou "novo".
    goto :startup_failed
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
set "NODE_DIR=%DEV_DIR%\nodejs"
set "MYSQL_DIR=%DEV_DIR%\mysql"
set "NGINX_DIR=%DEV_DIR%\nginx"
set "NGINX_EXE=%NGINX_DIR%\nginx.exe"
set "MYSQLADMIN=%MYSQL_DIR%\bin\mysqladmin.exe"
set "ENV_FILE=%PROJECT_DIR%\.env"

rem --- VERIFICACAO DE SINCRONIZACAO COM GITHUB (HD/SSD/PENDRIVE) ---
where git >nul 2>&1
if not errorlevel 1 (
    if exist "%PROJECT_DIR%\.git" (
        echo [GIT] Verificando sincronizacao com o GitHub...
        git -C "%PROJECT_DIR%" fetch origin --quiet >nul 2>&1
        if errorlevel 1 (
            echo [AVISO] Nao foi possivel consultar o GitHub ^(modo offline^). Seguindo com arquivos locais...
        ) else (
            for /f %%C in ('git -C "%PROJECT_DIR%" rev-list --count HEAD..origin/main 2^>nul') do set "GIT_BEHIND=%%C"
            for /f %%C in ('git -C "%PROJECT_DIR%" rev-list --count origin/main..HEAD 2^>nul') do set "GIT_AHEAD=%%C"
            set "GIT_DIRTY="
            for /f "delims=" %%S in ('git -C "%PROJECT_DIR%" status --porcelain 2^>nul') do set "GIT_DIRTY=1"

            if not defined GIT_BEHIND set "GIT_BEHIND=0"
            if not defined GIT_AHEAD set "GIT_AHEAD=0"

            if "%GIT_BEHIND%"=="0" if "%GIT_AHEAD%"=="0" if not defined GIT_DIRTY (
                echo [OK] Repositorio sincronizado com o GitHub.
            ) else (
                echo.
                echo ============================================================
                echo [ATENCAO] Este armazenamento nao esta sincronizado com o GitHub:
                if not "%GIT_BEHIND%"=="0" echo   - Existem %GIT_BEHIND% commit^(s^) novos no GitHub para baixar.
                if not "%GIT_AHEAD%"=="0" echo   - Existem %GIT_AHEAD% commit^(s^) locais ainda nao enviados ^(git push^).
                if defined GIT_DIRTY echo   - Existem arquivos modificados localmente ainda nao salvos.
                echo ============================================================
                if not "%GIT_BEHIND%"=="0" (
                    choice /C SN /N /M "Deseja sincronizar (baixar atualizacoes do GitHub) agora? [S/N]: "
                    if errorlevel 2 (
                        echo [GIT] Sincronizacao ignorada. Iniciando com a versao local atual...
                    ) else (
                        echo [GIT] Sincronizando com origin/main...
                        git -C "%PROJECT_DIR%" pull --rebase origin main
                        if errorlevel 1 (
                            echo [ERRO] Falha ao sincronizar automaticamente. Resolva manualmente com git status.
                            goto :startup_failed
                        )
                        echo [OK] Repositorio atualizado com sucesso!
                    )
                )
                echo.
            )
        )
    )
)

if not exist "%NODE_DIR%\node.exe" (
    echo [ERRO] Node.js nao encontrado em "%NODE_DIR%".
    goto :startup_failed
)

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
echo %NEGRITO%  Iniciando Ambiente Portatil (Sem Admin)%RESET%
echo %CIANO%========================================================%RESET%

if defined DEV_MODE (
    echo %MAGENTA%[INFO]%RESET% Modo DEV: instancias Node serao iniciadas com %NEGRITO%"npm run dev"%RESET% ^(nodemon^).
)
if defined NEW_INSTALL (
    echo %AMARELO%[INFO]%RESET% Modo NOVO: assumindo nova instalacao e regenerando arquivo %NEGRITO%.env%RESET%...
)

if not exist "%NODE_DIR%\npm.cmd" (
    echo %VERMELHO%[ERRO]%RESET% npm.cmd nao encontrado em %CINZA%"%NODE_DIR%"%RESET%.
    goto :startup_failed
)
if not exist "%MYSQL_DIR%\bin\mysqld.exe" (
    echo %VERMELHO%[ERRO]%RESET% MySQL nao encontrado em %CINZA%"%MYSQL_DIR%\bin"%RESET%.
    goto :startup_failed
)
if not exist "%MYSQLADMIN%" (
    echo %VERMELHO%[ERRO]%RESET% mysqladmin.exe nao encontrado em %CINZA%"%MYSQL_DIR%\bin"%RESET%.
    goto :startup_failed
)
if not exist "%PROJECT_DIR%\server.js" (
    echo %VERMELHO%[ERRO]%RESET% Aplicacao nao encontrada em %CINZA%"%PROJECT_DIR%"%RESET%.
    goto :startup_failed
)
if not exist "%NGINX_EXE%" (
    echo %VERMELHO%[ERRO]%RESET% nginx.exe nao encontrado em %CINZA%"%NGINX_DIR%"%RESET%.
    goto :startup_failed
)
if not exist "%NGINX_DIR%\conf\nginx.conf" (
    echo %VERMELHO%[ERRO]%RESET% Configuracao Nginx nao encontrada em %CINZA%"%NGINX_DIR%\conf"%RESET%.
    goto :startup_failed
)

set "PATH=%NODE_DIR%;%MYSQL_DIR%\bin;%PATH%"

call :ensure_env_file
if errorlevel 1 goto :startup_failed

if not exist "%MYSQL_DIR%\data" (
    echo %CIANO%[INFO]%RESET% Inicializando o diretorio de dados do MySQL...
    "%MYSQL_DIR%\bin\mysqld.exe" --initialize-insecure --basedir="%MYSQL_DIR%" --datadir="%MYSQL_DIR%\data"
    if errorlevel 1 (
        echo %VERMELHO%[ERRO]%RESET% Falha ao inicializar o MySQL.
        goto :startup_failed
    )
)

if not exist "%PROJECT_DIR%\node_modules\express\package.json" (
    echo %AMARELO%[INFO]%RESET% Dependencias da aplicacao ausentes; executando %NEGRITO%npm ci%RESET%...
    pushd "%PROJECT_DIR%"
    call "%NODE_DIR%\npm.cmd" ci
    if errorlevel 1 (
        popd
        echo %VERMELHO%[ERRO]%RESET% npm ci falhou.
        goto :startup_failed
    )
    popd
)

if defined DEV_MODE if not exist "%PROJECT_DIR%\node_modules\.bin\nodemon.cmd" (
    echo %AMARELO%[INFO]%RESET% nodemon ausente; executando %NEGRITO%npm ci%RESET%...
    pushd "%PROJECT_DIR%"
    call "%NODE_DIR%\npm.cmd" ci
    if errorlevel 1 (
        popd
        echo %VERMELHO%[ERRO]%RESET% npm ci falhou.
        goto :startup_failed
    )
    popd
)

if not exist "%NGINX_DIR%\logs" mkdir "%NGINX_DIR%\logs"
if not exist "%NGINX_DIR%\temp" mkdir "%NGINX_DIR%\temp"

echo %CIANO%[INFO]%RESET% Validando configuracao do Nginx...
"%NGINX_EXE%" -p "%NGINX_DIR%/" -c conf/nginx.conf -g "pid logs/nginx-windows.pid;" -t
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% A configuracao do Nginx e invalida.
    goto :startup_failed
)

set "NGINX_RUNNING="
set "NGINX_WITHOUT_PID="
if exist "%NGINX_DIR%\logs\nginx-windows.pid" call :check_nginx_running
if not defined NGINX_RUNNING del "%NGINX_DIR%\logs\nginx-windows.pid" >nul 2>&1
if not defined NGINX_RUNNING (
    call :check_nginx_listener
    if not errorlevel 1 (
        set "NGINX_RUNNING=1"
        set "NGINX_WITHOUT_PID=1"
        echo %AMARELO%[AVISO]%RESET% NGINX ja esta ativo na porta %NEGRITO%8080%RESET% sem arquivo PID; sera reutilizado sem recarga.
    )
)
if not defined NGINX_RUNNING (
    call :check_nginx_process
    if not errorlevel 1 (
        echo %VERMELHO%[ERRO]%RESET% Ha um processo NGINX antigo sem listener na porta %NEGRITO%8080%RESET%.
        echo        Execute %CINZA%"%PROJECT_DIR%\parar_ambiente.bat"%RESET% e tente novamente.
        goto :startup_failed
    )
)

for %%P in (3001 3002 3003 3004) do (
    call :check_port_free %%P
    if errorlevel 1 (
        echo %VERMELHO%[ERRO]%RESET% A porta %NEGRITO%%%P%RESET% ja esta em uso. Verifique as instancias Node existentes.
        goto :startup_failed
    )
)
if not defined NGINX_RUNNING (
    call :check_port_free 8080
    if errorlevel 1 (
        echo %VERMELHO%[ERRO]%RESET% A porta %NEGRITO%8080%RESET% ja esta em uso e o Nginx nao tem PID ativo.
        goto :startup_failed
    )
)
echo %CIANO%[INFO]%RESET% Iniciando MySQL...
"%MYSQLADMIN%" -h 127.0.0.1 -u root ping >nul 2>&1
if errorlevel 1 (
    start "MySQL Server Portatil" /MIN "%MYSQL_DIR%\bin\mysqld.exe" --basedir="%MYSQL_DIR%" --datadir="%MYSQL_DIR%\data" --console
)
call :wait_for_mysql
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% MySQL nao ficou pronto. Consulte o log/janela do MySQL.
    goto :startup_failed
)

if exist "%PROJECT_DIR%\scripts\selecionar-empresa.js" (
    if defined NEW_INSTALL (
        "%NODE_DIR%\node.exe" "%PROJECT_DIR%\scripts\selecionar-empresa.js" --novo
    ) else (
        "%NODE_DIR%\node.exe" "%PROJECT_DIR%\scripts\selecionar-empresa.js"
    )
)



echo %CIANO%[INFO]%RESET% Iniciando quatro instancias Node...
for %%P in (3001 3002 3003 3004) do (
    set "PORT=%%P"
    set "HOST=127.0.0.1"
    if defined DEV_MODE (
        set "NODE_ENV=development"
        start "FullTime Node DEV %%P" /MIN /D "%PROJECT_DIR%" "%NODE_DIR%\npm.cmd" run dev
    ) else (
        set "NODE_ENV=production"
        start "FullTime Node %%P" /MIN "%NODE_DIR%\node.exe" "%PROJECT_DIR%\server.js"
    )
    call :wait_for_http http://127.0.0.1:%%P/
    if errorlevel 1 (
        echo %VERMELHO%[ERRO]%RESET% A instancia Node na porta %NEGRITO%%%P%RESET% nao ficou pronta.
        goto :startup_failed
    )
    echo %VERDE%[OK]%RESET% Node ouvindo em %NEGRITO%127.0.0.1:%%P%RESET%
)

if defined NGINX_RUNNING (
    if defined NGINX_WITHOUT_PID (
        echo %CIANO%[INFO]%RESET% Mantendo a configuracao do NGINX que ja esta carregada.
    ) else (
        echo %CIANO%[INFO]%RESET% Recarregando configuracao do Nginx...
        "%NGINX_EXE%" -p "%NGINX_DIR%/" -c conf/nginx.conf -g "pid logs/nginx-windows.pid;" -s reload
    )
) else (
    echo %CIANO%[INFO]%RESET% Iniciando Nginx na porta 8080...
    start "Nginx FullTime" /MIN "%NGINX_EXE%" -p "%NGINX_DIR%/" -c conf/nginx.conf -g "pid logs/nginx-windows.pid;"
)
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel iniciar/recarregar o Nginx.
    goto :startup_failed
)
call :wait_for_port 8080
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% O proxy Nginx nao abriu a porta %NEGRITO%8080%RESET%.
    goto :startup_failed
)
echo %VERDE%[OK]%RESET% Nginx ouvindo em %NEGRITO%http://localhost:8080%RESET%

set "PORT="
set "HOST="
set "NODE_ENV="
echo.
echo %VERDE%========================================================%RESET%
echo %NEGRITO%%VERDE%  Sistema Pronto!%RESET%
echo %VERDE%========================================================%RESET%
if defined DEV_MODE echo   Modo: %MAGENTA%DEV ^(nodemon^)%RESET%
if defined NEW_INSTALL echo   Instalacao: %AMARELO%NOVO ^(.env gerado automaticamente^)%RESET%
echo   Acesse agora: %CIANO%%NEGRITO%http://localhost:8080%RESET%
echo   Instancias Node: %VERDE%127.0.0.1:3001%RESET%, %VERDE%:3002%RESET%, %VERDE%:3003%RESET% e %VERDE%:3004%RESET%
echo   Nginx: %CINZA%%NGINX_DIR%%RESET%
echo   Logs das aplicacoes: %CINZA%"%PROJECT_DIR%"%RESET%
echo %VERDE%========================================================%RESET%
echo.
cd /d "%PROJECT_DIR%"
cmd /k
exit /b 0

:ensure_env_file
set "NEED_NEW_ENV="
if defined NEW_INSTALL set "NEED_NEW_ENV=1"
if not exist "%ENV_FILE%" set "NEED_NEW_ENV=1"

if not defined NEED_NEW_ENV (
    echo %VERDE%[OK]%RESET% Usando configuracao de sessao e ambiente existente ^(%CINZA%.env%RESET%^).
    exit /b 0
)

echo %CIANO%[INFO]%RESET% Gerando arquivo %NEGRITO%.env%RESET% com nova SESSION_SECRET...
"%NODE_DIR%\node.exe" "%PROJECT_DIR%\scripts\gerar-env.js" "%PROJECT_DIR%"
if errorlevel 1 (
    echo %VERMELHO%[ERRO]%RESET% Nao foi possivel gerar o arquivo .env.
    exit /b 1
)
exit /b 0

:check_port_free
set "CHECK_PORT=%~1"
netstat -ano -p tcp | findstr /R /C:":%CHECK_PORT% .*LISTENING" >nul
if errorlevel 1 exit /b 0
exit /b 1

:wait_for_port
set "WAIT_PORT=%~1"
for /l %%I in (1,1,30) do (
    netstat -ano -p tcp | findstr /R /C:":%WAIT_PORT% .*LISTENING" >nul
    if not errorlevel 1 exit /b 0
    timeout /t 1 /nobreak >nul
)
exit /b 1

:check_nginx_running
set "NGINX_PID="
for /f "usebackq tokens=1" %%I in ("%NGINX_DIR%\logs\nginx-windows.pid") do set "NGINX_PID=%%I"
if not defined NGINX_PID exit /b 1
echo %NGINX_PID% | findstr /R "^[0-9][0-9]*$" >nul
if errorlevel 1 exit /b 1
tasklist /FI "IMAGENAME eq nginx.exe" /FI "PID eq %NGINX_PID%" | findstr /I /C:"nginx.exe" >nul
if errorlevel 1 exit /b 1
set "NGINX_RUNNING=1"
exit /b 0

:check_nginx_listener
set "NGINX_LISTENER_PID="
for /f "tokens=5" %%I in ('netstat -ano -p tcp ^| findstr /R /C:":8080 .*LISTENING"') do set "NGINX_LISTENER_PID=%%I"
if not defined NGINX_LISTENER_PID exit /b 1
tasklist /FI "IMAGENAME eq nginx.exe" /FI "PID eq %NGINX_LISTENER_PID%" | findstr /I /C:"nginx.exe" >nul
if errorlevel 1 exit /b 1
powershell.exe -NoProfile -Command "$p = Get-CimInstance Win32_Process -Filter 'ProcessId=%NGINX_LISTENER_PID%'; if ($p -and $p.ExecutablePath -ieq '%NGINX_EXE%') { exit 0 } else { exit 1 }" >nul 2>&1
if errorlevel 1 exit /b 1
exit /b 0

:check_nginx_process
powershell.exe -NoProfile -Command "$exe = '%NGINX_EXE%'; $p = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'nginx.exe' -and $_.ExecutablePath -ieq $exe -and $_.CommandLine -like '*-c conf/nginx.conf*' } | Select-Object -First 1; if ($p) { exit 0 } else { exit 1 }" >nul 2>&1
if errorlevel 1 exit /b 1
exit /b 0

:wait_for_mysql
for /l %%I in (1,1,90) do (
    "%MYSQLADMIN%" -h 127.0.0.1 -u root ping >nul 2>&1
    if not errorlevel 1 exit /b 0
    timeout /t 1 /nobreak >nul
)
exit /b 1

:wait_for_http
for /l %%I in (1,1,90) do (
    curl.exe --silent --fail --noproxy "*" --output NUL --connect-timeout 2 --max-time 3 "%~1" >nul 2>&1
    if not errorlevel 1 exit /b 0
    timeout /t 1 /nobreak >nul
)
exit /b 1

:startup_failed
echo.
echo %VERMELHO%[ERRO]%RESET% Inicializacao interrompida. Verifique os caminhos e logs indicados acima.
pause
exit /b 1

