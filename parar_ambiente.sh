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
PROJECT_NAME="$(basename "$PROJECT_DIR")"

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
recover_nginx_pid() {
    if command -v pgrep >/dev/null 2>&1; then
        local mpid
        mpid=$(pgrep -f "nginx: master process.*(nginx-runtime\.conf|nginx\.conf)" 2>/dev/null | head -n 1 || true)
        if [ -n "$mpid" ] && kill -0 "$mpid" 2>/dev/null; then
            echo "$mpid"
            return 0
        fi
    fi
    return 1
}

stop_nginx() {
    local pid_file=""
    local npid=""

    for candidate in "$NGINX_DIR/logs/nginx-runtime.pid" "$NGINX_DIR/logs/nginx-windows.pid" "$NGINX_DIR/logs/nginx.pid"; do
        if [ -f "$candidate" ]; then
            pid_file="$candidate"
            npid=$(tr -d '[:space:]' < "$pid_file" 2>/dev/null || true)
            break
        fi
    done

    if [ -z "$npid" ] || ! [[ "$npid" =~ ^[0-9]+$ ]] || ! kill -0 "$npid" 2>/dev/null; then
        [ -n "$pid_file" ] && rm -f "$pid_file"
        npid=$(recover_nginx_pid || true)
        if [ -n "$npid" ]; then
            echo -e "${CIANO}[INFO]${RESET} PID do processo principal do NGINX recuperado (${NEGRITO}${npid}${RESET})."
        fi
    fi

    if [ -n "$npid" ] && kill -0 "$npid" 2>/dev/null; then
        if [ -x "$NGINX_BIN" ] || command -v "$NGINX_BIN" >/dev/null 2>&1; then
            "$NGINX_BIN" -p "$NGINX_DIR/" -c "conf/nginx-runtime.conf" -g "pid logs/nginx-runtime.pid;" -s quit >/dev/null 2>&1 || true
        fi
        for _ in 1 2 3 4 5; do
            kill -0 "$npid" 2>/dev/null || break
            sleep 1
        done
        if kill -0 "$npid" 2>/dev/null; then
            echo -e "${AMARELO}[AVISO]${RESET} NGINX nao encerrou graciosamente; finalizando PID ${NEGRITO}${npid}${RESET}."
            kill -TERM "$npid" 2>/dev/null || true
            sleep 1
            kill -0 "$npid" 2>/dev/null && kill -9 "$npid" 2>/dev/null || true
        fi
        rm -f "$NGINX_DIR/logs/nginx-runtime.pid" "$NGINX_DIR/logs/nginx.pid"
        echo -e "${VERDE}[OK]${RESET} NGINX encerrado (PID ${NEGRITO}${npid}${RESET})."
        return 0
    fi

    echo -e "${CIANO}[INFO]${RESET} Nenhum processo NGINX ativo foi encontrado."
    return 0
}

find_port_pids() {
    local port="$1"
    if command -v lsof >/dev/null 2>&1; then
        lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true
    elif command -v fuser >/dev/null 2>&1; then
        fuser "$port/tcp" 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9]+$' || true
    elif command -v ss >/dev/null 2>&1; then
        ss -tlnp "sport = :$port" 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u || true
    elif command -v netstat >/dev/null 2>&1; then
        netstat -tlnp 2>/dev/null | awk -v p=":$port" '$4 ~ p"$" {print $7}' | cut -d/ -f1 | grep -E '^[0-9]+$' | sort -u || true
    fi
}
is_project_node_pid() {
    local target_pid="$1"
    local cur="$target_pid"
    local i=0
    while [ "$i" -lt 6 ] && [ -n "$cur" ] && [ "$cur" -gt 1 ] 2>/dev/null; do
        local cmd
        cmd=$(ps -p "$cur" -o args= 2>/dev/null || true)
        if [[ "$cmd" == *"$PROJECT_DIR"* ]] && [[ "$cmd" =~ (server\.js|nodemon|npm) ]]; then
            echo "$cur"
            return 0
        fi
        cur=$(ps -p "$cur" -o ppid= 2>/dev/null | tr -d '[:space:]' || true)
        i=$((i + 1))
    done
    return 1
}

stop_node_port() {
    local port="$1"
    local pid_file="$RUNTIME_DIR/node-$port.pid"
    local stopped=0

    if [ -f "$pid_file" ]; then
        local spid
        spid=$(tr -d '[:space:]' < "$pid_file" 2>/dev/null || true)
        if [[ "$spid" =~ ^[0-9]+$ ]] && kill -0 "$spid" 2>/dev/null; then
            if is_project_node_pid "$spid" >/dev/null; then
                pkill -TERM -P "$spid" 2>/dev/null || true
                kill -TERM "$spid" 2>/dev/null || true
                sleep 0.3
                kill -0 "$spid" 2>/dev/null && kill -9 "$spid" 2>/dev/null || true
                stopped=1
            else
                echo -e "${AMARELO}[AVISO]${RESET} PID ${NEGRITO}${spid}${RESET} nao corresponde ao supervisor FullTime da porta ${NEGRITO}${port}${RESET}; processo deixado ativo."
            fi
        fi
        rm -f "$pid_file"
    fi

    local port_pids
    port_pids=$(find_port_pids "$port")
    for p in $port_pids; do
        local owner_pid
        owner_pid=$(is_project_node_pid "$p" || true)
        if [ -n "$owner_pid" ]; then
            pkill -TERM -P "$owner_pid" 2>/dev/null || true
            kill -TERM "$owner_pid" 2>/dev/null || true
            sleep 0.3
            kill -0 "$owner_pid" 2>/dev/null && kill -9 "$owner_pid" 2>/dev/null || true
            stopped=1
        else
            echo -e "${AMARELO}[AVISO]${RESET} PID ${NEGRITO}${p}${RESET} na porta ${NEGRITO}${port}${RESET} nao pertence a ${PROJECT_NAME}; deixado ativo."
        fi
    done

    if [ "$stopped" -eq 1 ]; then
        echo -e "${VERDE}[OK]${RESET} Instancia Node (${PROJECT_NAME}) da porta ${NEGRITO}${port}${RESET} encerrada."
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
echo -e "${NEGRITO}  ENCERRANDO AMBIENTE PORTATIL - ${PROJECT_NAME^^}${RESET}"
echo -e "${CIANO}========================================================${RESET}"
echo ""

if [ -n "$ONLY_PORT" ]; then
    echo -e "${MAGENTA}[1/1]${RESET} ${NEGRITO}Encerrando apenas a instancia Node da porta ${ONLY_PORT}...${RESET}"
    stop_node_port "$ONLY_PORT" || ERRORS=1
else
    echo -e "${MAGENTA}[1/3]${RESET} ${NEGRITO}Encerrando NGINX...${RESET}"
    stop_nginx || ERRORS=1

    echo -e "${MAGENTA}[2/3]${RESET} ${NEGRITO}Encerrando instancias do Node.js (${PROJECT_NAME})...${RESET}"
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