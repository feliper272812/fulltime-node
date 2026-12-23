#!/usr/bin/env bash
# =========================================================
#   ARQUIVO: iniciar_ambiente.sh
#
#   INICIALIZADOR DO AMBIENTE (NODE.JS, MYSQL/MARIADB E NGINX)
#   COMPATÃVEL COM LINUX, UNIX, MACOS E ANDROID (TERMUX)
#
#   Tecnologias:
#   - Bash / POSIX Shell (.sh)
#   - Node.js / ExpressJS / Nodemon
#   - MySQL 8.0+ / MariaDB (Termux/Linux)
#   - Nginx (Proxy Reverso / Load Balancer)
#
#   ParÃ¢metros (HELP):
#   - ./iniciar_ambiente.sh          -> Modo normal padrÃ£o (4 instÃ¢ncias Node + nginx-runtime.conf)
#   - ./iniciar_ambiente.sh <N>      -> Modo normal com <N> instÃ¢ncias (validado pelos limites reais de MySQL, Nginx e Hardware)
#   - ./iniciar_ambiente.sh dev      -> Modo desenvolvimento (1 instÃ¢ncia Node na porta 3001 com nodemon)
#   - ./iniciar_ambiente.sh dev <N>  -> Modo desenvolvimento com <N> instÃ¢ncias com nodemon
#   - ./iniciar_ambiente.sh novo     -> Nova instalaÃ§Ã£o (regenera o arquivo .env limpo e solicita empresa)
#
#   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
# =========================================================

set -u

DEV_MODE=0
NEW_INSTALL=0
INSTANCE_COUNT=""

for arg in "$@"; do
    case "${arg,,}" in
        dev)
            DEV_MODE=1
            ;;
        novo|instalar|install)
            NEW_INSTALL=1
            ;;
        *)
            if [[ "$arg" =~ ^[0-9]+$ ]]; then
                INSTANCE_COUNT="$arg"
            else
                echo "[ERRO] Parametro invalido: \"$arg\". Use numero de instancias, \"dev\" ou \"novo\"."
                exit 1
            fi
            ;;
    esac
done

if [ -z "$INSTANCE_COUNT" ]; then
    if [ "$DEV_MODE" -eq 1 ]; then
        INSTANCE_COUNT=1
    else
        INSTANCE_COUNT=4
    fi
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SCRIPT_DIR/server.js" ]; then
    PROJECT_DIR="$SCRIPT_DIR"
    DEV_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
else
    DEV_DIR="$SCRIPT_DIR/dev"
    PROJECT_DIR="$DEV_DIR/fulltime-node"
fi

FALTA_INST=0
[ ! -f "$DEV_DIR/fulltime-core/index.js" ] && FALTA_INST=1
[ ! -f "$PROJECT_DIR/.env" ] && FALTA_INST=1
[ ! -d "$PROJECT_DIR/node_modules" ] && FALTA_INST=1
if [ "$FALTA_INST" -eq 1 ] && [ "$NEW_INSTALL" -eq 0 ]; then
    echo "[ERRO] Ambiente ainda nao instalado ou incompleto neste diretorio:"
    [ ! -f "$DEV_DIR/fulltime-core/index.js" ] && echo "  - Nucleo compartilhado ausente: ../fulltime-core"
    [ ! -f "$PROJECT_DIR/.env" ] && echo "  - Arquivo de configuracao ausente: .env"
    [ ! -d "$PROJECT_DIR/node_modules" ] && echo "  - Dependencias Node ausentes: node_modules"
    echo "[ACAO] Execute: ./iniciar_ambiente.sh instalar"
    exit 1
fi
if [ ! -f "$DEV_DIR/fulltime-core/index.js" ]; then
    echo "[CORE] Baixando nucleo compartilhado fulltime-core do GitHub..."
    if command -v git >/dev/null 2>&1; then
        git clone "https://github.com/feliper272812/fulltime-core.git" "$DEV_DIR/fulltime-core"
    elif command -v curl >/dev/null 2>&1 && command -v unzip >/dev/null 2>&1; then
        curl -fsSL "https://github.com/feliper272812/fulltime-core/archive/refs/heads/main.zip" -o "$DEV_DIR/ft-core.zip" && unzip -q "$DEV_DIR/ft-core.zip" -d "$DEV_DIR" && mv "$DEV_DIR/fulltime-core-main" "$DEV_DIR/fulltime-core" && rm -f "$DEV_DIR/ft-core.zip"
    fi
    [ ! -f "$DEV_DIR/fulltime-core/index.js" ] && echo "[ERRO] Falha ao obter ../fulltime-core." && exit 1
fi
if [ -d "$DEV_DIR/nodejs/bin" ]; then
    export PATH="$DEV_DIR/nodejs/bin:$PATH"
fi

IS_ANDROID=0
if [ -n "${PREFIX:-}" ] && [[ "$PREFIX" == *"com.termux"* ]]; then
    IS_ANDROID=1
fi

NODE_BIN="$(command -v node 2>/dev/null || echo "$DEV_DIR/nodejs/bin/node")"
NPM_BIN="$(command -v npm 2>/dev/null || echo "$DEV_DIR/nodejs/bin/npm")"
MYSQLD_BIN="$(command -v mysqld 2>/dev/null || command -v mariadbd 2>/dev/null || echo "$DEV_DIR/mysql/bin/mysqld")"
MYSQLADMIN_BIN="$(command -v mysqladmin 2>/dev/null || command -v mariadb-admin 2>/dev/null || echo "$DEV_DIR/mysql/bin/mysqladmin")"
MYSQL_BIN="$(command -v mysql 2>/dev/null || command -v mariadb 2>/dev/null || echo "$DEV_DIR/mysql/bin/mysql")"
NGINX_BIN="$(command -v nginx 2>/dev/null || echo "$DEV_DIR/nginx/sbin/nginx")"

if [ -d "$DEV_DIR/nginx/conf" ]; then
    NGINX_DIR="$DEV_DIR/nginx"
elif [ "$IS_ANDROID" -eq 1 ] && [ -d "$PREFIX/etc/nginx" ]; then
    NGINX_DIR="$PREFIX/etc/nginx"
else
    NGINX_DIR="$PROJECT_DIR/nginx"
fi

ENV_FILE="$PROJECT_DIR/.env"
RUNTIME_DIR="$PROJECT_DIR/logs/runtime"
mkdir -p "$RUNTIME_DIR" "$PROJECT_DIR/logs"

VERMELHO='\033[91m'
VERDE='\033[92m'
AMARELO='\033[93m'
CIANO='\033[96m'
MAGENTA='\033[95m'
CINZA='\033[90m'
NEGRITO='\033[1m'
RESET='\033[0m'

startup_failed() {
    echo ""
    echo -e "${VERMELHO}[ERRO]${RESET} Inicializacao interrompida. Verifique os caminhos e logs indicados acima."
    exit 1
}

instalar_atalhos_unix() {
    [ -z "${HOME:-}" ] && return 0
    local ICON_PATH="$PROJECT_DIR/public/images/fulltime-icones/fulltime-launcher-icon.png"

    # --- 1. ANDROID (TERMUX:WIDGET) ---
    if [ "$IS_ANDROID" -eq 1 ]; then
        local SHORTCUTS_DIR="$HOME/.shortcuts"
        local ICONS_DIR="$SHORTCUTS_DIR/icons"
        mkdir -p "$SHORTCUTS_DIR" "$ICONS_DIR"

        local SH_SHORTCUT="$SHORTCUTS_DIR/FullTime Node.sh"
        cat > "$SH_SHORTCUT" <<EOF
#!/data/data/com.termux/files/usr/bin/bash
cd "$PROJECT_DIR" && bash "./iniciar_ambiente.sh" dev
echo ""
read -r -p "Pressione ENTER para fechar..."
EOF
        chmod +x "$SH_SHORTCUT"
        [ -f "$ICON_PATH" ] && cp "$ICON_PATH" "$ICONS_DIR/FullTime Node.sh.png"
        return 0
    fi

    # --- 2. LINUX (DEBIAN / MATE / XDG) ---
    [ "$(uname -s 2>/dev/null)" != "Linux" ] && return 0
    [ ! -f "$ICON_PATH" ] && return 0

    local APPS_DIR="$HOME/.local/share/applications"
    local DESKTOP_FILE="$APPS_DIR/fulltime-node.desktop"
    mkdir -p "$APPS_DIR"

    cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=FullTime Node
GenericName=Sistema FullTime
Comment=Iniciar FullTime Node (Modo Dev - localhost:8080)
Exec=bash -c '"$PROJECT_DIR/iniciar_ambiente.sh" dev; echo ""; read -r -p "Pressione ENTER para fechar..."'
Path=$PROJECT_DIR
Icon=$ICON_PATH
Terminal=true
Categories=Office;Development;
StartupNotify=true
EOF
    chmod +x "$DESKTOP_FILE"

    command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true

    local USER_DESKTOP=""
    command -v xdg-user-dir >/dev/null 2>&1 && USER_DESKTOP="$(xdg-user-dir DESKTOP 2>/dev/null)"
    if [ -z "$USER_DESKTOP" ] || [ "$USER_DESKTOP" = "$HOME" ]; then
        [ -d "$HOME/Ãrea de Trabalho" ] && USER_DESKTOP="$HOME/Ãrea de Trabalho" || { [ -d "$HOME/Desktop" ] && USER_DESKTOP="$HOME/Desktop"; }
    fi

    if [ -n "$USER_DESKTOP" ] && [ -d "$USER_DESKTOP" ]; then
        cp "$DESKTOP_FILE" "$USER_DESKTOP/fulltime-node.desktop"
        chmod +x "$USER_DESKTOP/fulltime-node.desktop"
        command -v gio >/dev/null 2>&1 && gio set "$USER_DESKTOP/fulltime-node.desktop" metadata::trusted true >/dev/null 2>&1 || true
    fi
}
instalar_atalhos_unix

# --- VERIFICACAO DE SINCRONIZACAO COM GITHUB ---
if command -v git >/dev/null 2>&1 && [ -d "$PROJECT_DIR/.git" ]; then
    echo "[GIT] Verificando sincronizacao com o GitHub..."
    if ! git -C "$PROJECT_DIR" fetch origin --quiet >/dev/null 2>&1; then
        echo "[AVISO] Nao foi possivel consultar o GitHub (modo offline). Seguindo com arquivos locais..."
    else
        GIT_BEHIND=$(git -C "$PROJECT_DIR" rev-list --count HEAD..origin/main 2>/dev/null || echo 0)
        GIT_AHEAD=$(git -C "$PROJECT_DIR" rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
        GIT_DIRTY=$(git -C "$PROJECT_DIR" status --porcelain 2>/dev/null || true)

        if [ "$GIT_BEHIND" = "0" ] && [ "$GIT_AHEAD" = "0" ] && [ -z "$GIT_DIRTY" ]; then
            echo "[OK] Repositorio sincronizado com o GitHub."
        else
            echo ""
            echo "============================================================"
            echo "[ATENCAO] Este armazenamento nao esta sincronizado com o GitHub:"
            [ "$GIT_BEHIND" != "0" ] && echo "  - Existem $GIT_BEHIND commit(s) novos no GitHub para baixar."
            [ "$GIT_AHEAD" != "0" ] && echo "  - Existem $GIT_AHEAD commit(s) locais ainda nao enviados (git push)."
            [ -n "$GIT_DIRTY" ] && echo "  - Existem arquivos modificados localmente ainda nao salvos."
            echo "============================================================"
            if [ "$GIT_BEHIND" != "0" ]; then
                read -r -p "Deseja sincronizar (baixar atualizacoes do GitHub) agora? [S/N]: " RESP_GIT
                if [[ "${RESP_GIT,,}" == "s" ]]; then
                    echo "[GIT] Sincronizando com origin/main..."
                    git -C "$PROJECT_DIR" pull --rebase origin main || startup_failed
                    echo "[OK] Repositorio atualizado com sucesso!"
                else
                    echo "[GIT] Sincronizacao ignorada. Iniciando com a versao local atual..."
                fi
            fi
            echo ""
        fi
    fi
fi

echo -e "${CIANO}========================================================${RESET}"
if [ "$IS_ANDROID" -eq 1 ]; then
    echo -e "${NEGRITO}  Iniciando Ambiente Portatil - Android (Termux)${RESET}"
else
    echo -e "${NEGRITO}  Iniciando Ambiente Portatil - Unix/Linux${RESET}"
fi
echo -e "${CIANO}========================================================${RESET}"

[ "$DEV_MODE" -eq 1 ] && echo -e "${MAGENTA}[INFO]${RESET} Modo DEV: execucao com ${NEGRITO}nodemon${RESET}."
[ "$NEW_INSTALL" -eq 1 ] && echo -e "${AMARELO}[INFO]${RESET} Modo NOVO: assumindo nova instalacao e regenerando arquivo ${NEGRITO}.env${RESET}..."

[ ! -x "$NODE_BIN" ] && echo -e "${VERMELHO}[ERRO]${RESET} Node.js nao encontrado." && startup_failed
[ ! -f "$PROJECT_DIR/server.js" ] && echo -e "${VERMELHO}[ERRO]${RESET} server.js nao encontrado em $PROJECT_DIR." && startup_failed
[ "$IS_ANDROID" -eq 0 ] && [ ! -x "$NGINX_BIN" ] && echo -e "${VERMELHO}[ERRO]${RESET} Nginx nao encontrado." && startup_failed

if [ "$NEW_INSTALL" -eq 1 ] || [ ! -f "$ENV_FILE" ]; then
    echo -e "${CIANO}[INFO]${RESET} Gerando arquivo ${NEGRITO}.env${RESET} com nova SESSION_SECRET..."
    "$NODE_BIN" "$PROJECT_DIR/scripts/gerar-env.js" "$PROJECT_DIR" || startup_failed
else
    echo -e "${VERDE}[OK]${RESET} Usando configuracao de sessao e ambiente existente (${CINZA}.env${RESET})."
fi

DB_NAME_DISPLAY="fulltime_db"
if [ -f "$ENV_FILE" ]; then
    VAL_DB=$(grep -E '^DB_NAME=' "$ENV_FILE" | head -n1 | cut -d'=' -f2- | tr -d '\r')
    [ -n "$VAL_DB" ] && DB_NAME_DISPLAY="$VAL_DB"
fi

if [ ! -d "$PROJECT_DIR/node_modules/express" ]; then
    echo -e "${AMARELO}[INFO]${RESET} Dependencias ausentes; executando ${NEGRITO}npm ci${RESET}..."
    (cd "$PROJECT_DIR" && "$NPM_BIN" ci) || startup_failed
fi

echo -e "${CIANO}[INFO]${RESET} Iniciando MySQL/MariaDB..."
if ! "$MYSQLADMIN_BIN" -h 127.0.0.1 -u root ping >/dev/null 2>&1; then
    if [ "$IS_ANDROID" -eq 1 ]; then
        mysqld_safe --datadir="$PREFIX/var/lib/mysql" >/dev/null 2>&1 &
    elif [ -d "$DEV_DIR/mysql/data" ]; then
        "$MYSQLD_BIN" --basedir="$DEV_DIR/mysql" --datadir="$DEV_DIR/mysql/data" >/dev/null 2>&1 &
    else
        "$MYSQLD_BIN" >/dev/null 2>&1 &
    fi
fi

MYSQL_OK=0
for _ in $(seq 1 60); do
    if "$MYSQLADMIN_BIN" -h 127.0.0.1 -u root ping >/dev/null 2>&1; then
        MYSQL_OK=1
        break
    fi
    sleep 1
done
[ "$MYSQL_OK" -eq 0 ] && echo -e "${VERMELHO}[ERRO]${RESET} MySQL/MariaDB nao ficou pronto." && startup_failed
echo -e "${VERDE}[OK]${RESET} Banco MySQL ${NEGRITO}\"$DB_NAME_DISPLAY\"${RESET} conectado e pronto!"

# --- CALCULO REAL DOS LIMITES (MYSQL, NGINX E HARDWARE) ---
MYSQL_MAX_CONN=$("$MYSQL_BIN" -h 127.0.0.1 -u root -N -e "SHOW VARIABLES LIKE 'max_connections';" 2>/dev/null | awk '{print $2}')
[[ ! "$MYSQL_MAX_CONN" =~ ^[0-9]+$ ]] && MYSQL_MAX_CONN=151
LIM_MYSQL=$(( (MYSQL_MAX_CONN - 20) / 15 ))
[ "$LIM_MYSQL" -lt 1 ] && LIM_MYSQL=1

NGINX_CONF_BASE="$NGINX_DIR/conf/nginx.conf"
[ ! -f "$NGINX_CONF_BASE" ] && [ -f "$NGINX_DIR/nginx.conf" ] && NGINX_CONF_BASE="$NGINX_DIR/nginx.conf"
NGINX_WORKERS=$(grep -E '^[[:space:]]*worker_processes[[:space:]]+[0-9]+' "$NGINX_CONF_BASE" 2>/dev/null | awk '{print $2}' | tr -d ';')
NGINX_CONNS=$(grep -E '^[[:space:]]*worker_connections[[:space:]]+[0-9]+' "$NGINX_CONF_BASE" 2>/dev/null | awk '{print $2}' | tr -d ';')
[[ ! "$NGINX_WORKERS" =~ ^[0-9]+$ ]] && NGINX_WORKERS=1
[[ ! "$NGINX_CONNS" =~ ^[0-9]+$ ]] && NGINX_CONNS=1024
LIM_NGINX=$(( (NGINX_WORKERS * NGINX_CONNS) / 32 ))
[ "$LIM_NGINX" -lt 1 ] && LIM_NGINX=1

RAM_MB_NODE=120
[ "$DEV_MODE" -eq 1 ] && RAM_MB_NODE=220
CPU_CORES=$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)
FREE_KB=$(awk '/MemAvailable:/ {print $2}' /proc/meminfo 2>/dev/null || echo 2097152)
FREE_MB=$(( (FREE_KB / 1024) - 512 ))
[ "$FREE_MB" -lt "$RAM_MB_NODE" ] && FREE_MB="$RAM_MB_NODE"
BY_RAM=$(( FREE_MB / RAM_MB_NODE ))
BY_CPU=$(( CPU_CORES * 2 ))
LIM_HW=$(( BY_RAM < BY_CPU ? BY_RAM : BY_CPU ))
[ "$LIM_HW" -lt 1 ] && LIM_HW=1

MAX_INSTANCES="$LIM_MYSQL"
[ "$LIM_NGINX" -lt "$MAX_INSTANCES" ] && MAX_INSTANCES="$LIM_NGINX"
[ "$LIM_HW" -lt "$MAX_INSTANCES" ] && MAX_INSTANCES="$LIM_HW"
[ "$MAX_INSTANCES" -gt 64 ] && MAX_INSTANCES=64

echo -e "${CIANO}[INFO]${RESET} Capacidade maxima calculada (MySQL/Nginx/Hardware): ${NEGRITO}${MAX_INSTANCES}${RESET} instancia(s)."

while true; do
    if [[ "$INSTANCE_COUNT" =~ ^[1-9][0-9]*$ ]] && [ "$INSTANCE_COUNT" -le "$MAX_INSTANCES" ]; then
        break
    fi
    echo ""
    echo -e "${VERMELHO}${NEGRITO}InstÃ¢ncias de Servidor em excesso!${RESET} ${CINZA}(Limite maximo seguro: ${MAX_INSTANCES})${RESET}"
    echo ""
    read -r -p "Reentre um nÃºmero de instÃ¢ncias inferior: " INSTANCE_COUNT
done
LAST_NODE_PORT=$((3000 + INSTANCE_COUNT))
NODE_PORTS=()
for ((p=3001; p<=LAST_NODE_PORT; p++)); do
    NODE_PORTS+=("$p")
done

# Gera nginx-runtime.conf dinamico baseado no nginx.conf existente
NGINX_RUNTIME_CONF="$(dirname "$NGINX_CONF_BASE")/nginx-runtime.conf"
if [ -f "$NGINX_CONF_BASE" ]; then
    "$NODE_BIN" -e '
      const fs = require("fs");
      const [tplPath, outPath, ...ports] = process.argv.slice(1);
      const tpl = fs.readFileSync(tplPath, "utf8");
      const servers = ports.map(p => `        server 127.0.0.1:${p} max_fails=3 fail_timeout=10s;`).join("\n");
      const upstream = `upstream fulltime_node {\n        ip_hash;\n${servers}\n    }`;
      const out = tpl.replace(/upstream\s+fulltime_node\s*\{[^}]*\}/, upstream);
      fs.writeFileSync(outPath, out, "utf8");
    ' "$NGINX_CONF_BASE" "$NGINX_RUNTIME_CONF" || startup_failed
fi

if [ -f "$PROJECT_DIR/scripts/selecionar-empresa.js" ]; then
    if [ "$NEW_INSTALL" -eq 1 ]; then
        "$NODE_BIN" "$PROJECT_DIR/scripts/selecionar-empresa.js" --novo
    else
        "$NODE_BIN" "$PROJECT_DIR/scripts/selecionar-empresa.js"
    fi
fi

if [ -f "$PROJECT_DIR/scripts/db-manutencao.js" ]; then
    if [ "$NEW_INSTALL" -eq 1 ]; then
        echo "[INFO] Modo NOVO: limpando tabelas operacionais (preservando configuracoes/usuarios)..."
        "$NODE_BIN" "$PROJECT_DIR/scripts/db-manutencao.js" reset-producao --confirmar-limpeza
    elif [ "$DEV_MODE" -eq 1 ]; then
        echo "[INFO] Modo DEV: validando tabelas vazias e executando seed automatico..."
        "$NODE_BIN" "$PROJECT_DIR/scripts/db-manutencao.js" validar-seed
    fi
fi

echo -e "${CIANO}[INFO]${RESET} Iniciando ${NEGRITO}${INSTANCE_COUNT}${RESET} instancia(s) Node..."
for p in "${NODE_PORTS[@]}"; do
    PID_FILE="$RUNTIME_DIR/node-$p.pid"
    LOG_OUT="$PROJECT_DIR/logs/stdout-$p.log"
    if [ "$DEV_MODE" -eq 1 ]; then
        (cd "$PROJECT_DIR" && PORT="$p" HOST="127.0.0.1" NODE_ENV="development" nohup "$NPM_BIN" run dev >"$LOG_OUT" 2>&1 & echo $! >"$PID_FILE")
    else
        (cd "$PROJECT_DIR" && PORT="$p" HOST="127.0.0.1" NODE_ENV="production" nohup "$NODE_BIN" "$PROJECT_DIR/server.js" >"$LOG_OUT" 2>&1 & echo $! >"$PID_FILE")
    fi

    NODE_READY=0
    for _ in $(seq 1 60); do
        if curl -fsS --noproxy "*" "http://127.0.0.1:$p/" >/dev/null 2>&1; then
            NODE_READY=1
            break
        fi
        sleep 1
    done
    [ "$NODE_READY" -eq 0 ] && echo -e "${VERMELHO}[ERRO]${RESET} A instancia Node na porta ${NEGRITO}$p${RESET} nao ficou pronta." && startup_failed
    echo -e "${VERDE}[OK]${RESET} Node ouvindo em ${NEGRITO}127.0.0.1:$p${RESET}"
done

if [ "$IS_ANDROID" -eq 0 ] && [ -f "$NGINX_RUNTIME_CONF" ]; then
    mkdir -p "$NGINX_DIR/logs" "$NGINX_DIR/temp"
    "$NGINX_BIN" -p "$NGINX_DIR/" -c "conf/nginx-runtime.conf" -g "pid logs/nginx-runtime.pid;" -t >/dev/null 2>&1 || startup_failed
    if [ -f "$NGINX_DIR/logs/nginx-runtime.pid" ] && kill -0 "$(cat "$NGINX_DIR/logs/nginx-runtime.pid")" 2>/dev/null; then
        "$NGINX_BIN" -p "$NGINX_DIR/" -c "conf/nginx-runtime.conf" -g "pid logs/nginx-runtime.pid;" -s reload || startup_failed
    else
        "$NGINX_BIN" -p "$NGINX_DIR/" -c "conf/nginx-runtime.conf" -g "pid logs/nginx-runtime.pid;" || startup_failed
    fi
    echo -e "${VERDE}[OK]${RESET} Nginx ouvindo em ${NEGRITO}http://localhost:8080${RESET}"
fi

echo ""
echo -e "${VERDE}========================================================${RESET}"
echo -e "${NEGRITO}${VERDE}  Sistema Pronto!${RESET}"
echo -e "${VERDE}========================================================${RESET}"
[ "$DEV_MODE" -eq 1 ] && echo -e "  Modo: ${MAGENTA}DEV (nodemon)${RESET}"
[ "$NEW_INSTALL" -eq 1 ] && echo -e "  Instalacao: ${AMARELO}NOVO (.env gerado automaticamente)${RESET}"
if [ "$IS_ANDROID" -eq 1 ]; then
    echo -e "  Acesse agora: ${CIANO}${NEGRITO}http://localhost:3001${RESET}"
else
    echo -e "  Acesse agora: ${CIANO}${NEGRITO}http://localhost:8080${RESET}"
fi
echo -e "  Instancias Node (${INSTANCE_COUNT}): ${VERDE}3001 ate ${LAST_NODE_PORT}${RESET}"
echo -e "  Logs das aplicacoes: ${CINZA}\"$PROJECT_DIR/logs\"${RESET}"
echo -e "${VERDE}========================================================${RESET}"
echo ""
