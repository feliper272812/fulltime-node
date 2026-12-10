#!/usr/bin/env bash

# =========================================================
#   ARQUIVO: parar_ambiente.sh
#
#   ENCERRADOR DO AMBIENTE (NGINX, NODE.JS E MYSQL/MARIADB)
#   COMPATÍVEL COM LINUX, UNIX, MACOS E ANDROID (TERMUX)
#
#   Tecnologias:
#   - Bash / POSIX Shell (.sh)
#   - Nginx (Proxy Reverso / Load Balancer)
#   - Node.js / ExpressJS / Nodemon
#   - MySQL 8.0+ / MariaDB (Termux/Linux)
#
#   Parâmetros (HELP):
#   - ./parar_ambiente.sh            -> Encerra Nginx, todas as instâncias Node ativas (3001..3064) e o MySQL/MariaDB
#   - ./parar_ambiente.sh <PORTA>    -> Encerra apenas a instância Node da porta informada (ex: ./parar_ambiente.sh 3002)
#
#   Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
# =========================================================

set -u

ONLY_PORT=""
if [ -n "${1:-}" ]; then
    if [[ "$1" =~ ^[0-9]+$ ]]; then
        ONLY_PORT="$1"
    else
        echo "[ERRO] Parametro invalido: \"$1\". Use sem parametro ou informe uma porta Node (ex: 3002)."
        exit 1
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

IS_ANDROID=0
if [ -n "${PREFIX:-}" ] && [[ "$PREFIX" == *"com.termux"* ]]; then
    IS_ANDROID=1
fi

MYSQLADMIN_BIN="$(command -v mysqladmin 2>/dev/null || command -v mariadb-admin 2>/dev/null || echo "$DEV_DIR/mysql/bin/mysqladmin")"
NGINX_BIN="$(command -v nginx 2>/dev/null || echo "$DEV_DIR/nginx/sbin/nginx")"

if [ -d "$DEV_DIR/nginx/conf" ]; then
    NGINX_DIR="$DEV_DIR/nginx"
elif [ "$IS_ANDROID" -eq 1 ] && [ -d "$PREFIX/etc/nginx" ]; then
    NGINX_DIR="$PREFIX/etc/nginx"
else
    NGINX_DIR="$PROJECT_DIR/nginx"
fi

RUNTIME_DIR="$PROJECT_DIR/logs/runtime"
ERRORS=0

VERMELHO='\033[91m'
VERDE='\033[92m'
AMARELO='\033[93m'
CIANO='\033[96m'
MAGENTA='\033[95m'
CINZA='\033[90m'
NEGRITO='\033[1m'
RESET='\033[0m'
stop_nginx() {
    local pid_file=""
    if [ -f "$NGINX_DIR/logs/nginx-runtime.pid" ]; then
        pid_file="$NGINX_DIR/logs/nginx-runtime.pid"
    elif [ -f "$NGINX_DIR/logs/nginx-windows.pid" ]; then
        pid_file="$NGINX_DIR/logs/nginx-windows.pid"
    elif [ -f "$NGINX_DIR/logs/nginx.pid" ]; then
        pid_file="$NGINX_DIR/logs/nginx.pid"
    fi

    if [ -n "$pid_file" ]; then
        local npid
        npid=$(cat "$pid_file" 2>/dev/null | tr -d '[:space:]')
        if [ -n "$npid" ] && kill -0 "$npid" 2>/dev/null; then
            "$NGINX_BIN" -p "$NGINX_DIR/" -c "conf/nginx-runtime.conf" -g "pid logs/nginx-runtime.pid;" -s quit >/dev/null 2>&1 || kill -TERM "$npid" 2>/dev/null || true
            sleep 1
            kill -0 "$npid" 2>/dev/null && kill -9 "$npid" 2>/dev/null || true
            rm -f "$pid_file"
            echo -e "${VERDE}[OK]${RESET} NGINX encerrado (PID ${NEGRITO}${npid}${RESET})."
            return 0
        fi
        rm -f "$pid_file"
    fi

    echo -e "${CIANO}[INFO]${RESET} Nenhum processo NGINX ativo foi encontrado."
    return 0
}

stop_node_port() {
    local port="$1"
    local pid_file="$RUNTIME_DIR/node-$port.pid"
    local stopped=0

    if [ -f "$pid_file" ]; then
        local spid
        spid=$(cat "$pid_file" 2>/dev/null | tr -d '[:space:]')
        if [ -n "$spid" ] && kill -0 "$spid" 2>/dev/null; then
            pkill -TERM -P "$spid" 2>/dev/null || true
            kill -TERM "$spid" 2>/dev/null || true
            sleep 0.3
            kill -0 "$spid" 2>/dev/null && kill -9 "$spid" 2>/dev/null || true
            stopped=1
        fi
        rm -f "$pid_file"
    fi

    local port_pids=""
    if command -v lsof >/dev/null 2>&1; then
        port_pids=$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)
    elif command -v fuser >/dev/null 2>&1; then
        port_pids=$(fuser "$port/tcp" 2>/dev/null || true)
    fi

    for p in $port_pids; do
        if ps -p "$p" -o args= 2>/dev/null | grep -qE "server\.js|nodemon"; then
            kill -TERM "$p" 2>/dev/null || true
            sleep 0.3
            kill -0 "$p" 2>/dev/null && kill -9 "$p" 2>/dev/null || true
            stopped=1
        fi
    done

    if [ "$stopped" -eq 1 ]; then
        echo -e "${VERDE}[OK]${RESET} Instancia Node da porta ${NEGRITO}${port}${RESET} encerrada."
    fi
    return 0
}

stop_mysql() {
    if "$MYSQLADMIN_BIN" -h 127.0.0.1 -u root ping >/dev/null 2>&1; then
        if "$MYSQLADMIN_BIN" -h 127.0.0.1 -u root shutdown >/dev/null 2>&1; then
            echo -e "${VERDE}[OK]${RESET} Encerramento solicitado ao MySQL/MariaDB."
            return 0
        fi
        echo -e "${VERMELHO}[ERRO]${RESET} Nao foi possivel encerrar o MySQL/MariaDB."
        return 1
    fi
    echo -e "${CIANO}[INFO]${RESET} Nenhum processo MySQL/MariaDB ativo foi encontrado."
    return 0
}

echo -e "${CIANO}========================================================${RESET}"
echo -e "${NEGRITO}  ENCERRANDO AMBIENTE PORTATIL - FULLTIME NODE${RESET}"
echo -e "${CIANO}========================================================${RESET}"
echo ""

if [ -n "$ONLY_PORT" ]; then
    echo -e "${MAGENTA}[1/1]${RESET} ${NEGRITO}Encerrando apenas a instancia Node da porta ${ONLY_PORT}...${RESET}"
    stop_node_port "$ONLY_PORT" || ERRORS=1
else
    echo -e "${MAGENTA}[1/3]${RESET} ${NEGRITO}Encerrando NGINX...${RESET}"
    stop_nginx || ERRORS=1

    echo -e "${MAGENTA}[2/3]${RESET} ${NEGRITO}Encerrando instancias do Node.js (fulltime-node)...${RESET}"
    for ((p=3001; p<=3064; p++)); do
        stop_node_port "$p" || ERRORS=1
    done

    echo -e "${MAGENTA}[3/3]${RESET} ${NEGRITO}Encerrando MySQL/MariaDB...${RESET}"
    stop_mysql || ERRORS=1
fi

echo ""
if [ "$ERRORS" -eq 0 ]; then
    echo -e "${VERDE}========================================================${RESET}"
    echo -e "${NEGRITO}${VERDE}  Servicos do ambiente encerrados.${RESET}"
    echo -e "${VERDE}========================================================${RESET}"
else
    echo -e "${VERMELHO}========================================================${RESET}"
    echo -e "${VERMELHO}  [ERRO] Alguns servicos nao puderam ser encerrados.${RESET}"
    echo -e "${VERMELHO}========================================================${RESET}"
fi
echo ""
exit "$ERRORS"
