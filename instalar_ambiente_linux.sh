#!/usr/bin/env bash
# ==============================================================================
# Caminho: instalar_ambiente_linux.sh
# Descrição: Prepara uma máquina Linux (Debian/Ubuntu/Mint) do zero para os
#            projetos da FullTime Technology, instalando Node.js LTS, Nginx,
#            MariaDB Server e Git, e configurando permissões dos scripts.
# Tecnologias: Bash, Linux (Debian/MATE), Node.js, Nginx, MariaDB
# Temas: Não aplicável (Script CLI)
# Autor: Felipe Rodrigues - FullTime Technology
# ==============================================================================

set -e

echo "=================================================================="
echo " FullTime Technology - Preparação Automática do Ambiente Linux"
echo "=================================================================="

# 1. Atualiza repositórios e pacotes básicos
echo "[1/5] Atualizando lista de pacotes e ferramentas básicas..."
sudo apt update
sudo apt install -y curl git ca-certificates gnupg build-essential

# 2. Instala Node.js (Versão LTS oficial via NodeSource)
echo "[2/5] Instalando Node.js (LTS)..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://nodesource.com | sudo -E bash -
    sudo apt install -y nodejs
else
    echo "Node.js já instalado: $(node -v)"
fi

# 3. Instala Nginx
echo "[3/5] Instalando Nginx..."
sudo apt install -y nginx
sudo systemctl enable nginx

# 4. Instala MariaDB Server (compatível 100% com MySQL)
echo "[4/5] Instalando MariaDB Server..."
sudo apt install -y mariadb-server
sudo systemctl enable mariadb
sudo systemctl start mariadb

# 5. Ajusta permissões dos scripts .sh na pasta atual ou de projetos
echo "[5/5] Aplicando permissão de execução (chmod +x) nos scripts .sh..."
find . -maxdepth 3 -name "*.sh" -exec chmod +x {} \;

echo "=================================================================="
echo " Instalação concluída com sucesso!"
echo " - Node.js: $(node -v) | NPM: $(npm -v)"
echo " - Nginx:   $(nginx -v 2>&1)"
echo " - MariaDB: $(mariadb --version)"
echo "=================================================================="
echo " DICA: Rode 'sudo mariadb-secure-installation' para definir a senha root"
echo "       do banco de dados pela primeira vez."
echo "=================================================================="