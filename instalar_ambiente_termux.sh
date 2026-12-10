#!/data/data/com.termux/files/usr/bin/bash
# ==============================================================================
# Caminho: instalar_ambiente_termux.sh
# Descrição: Prepara o ambiente Android (Termux) do zero para os projetos da
#            FullTime Technology, instalando Node.js LTS, MariaDB e Git,
#            inicializando o banco de dados e ajustando permissões dos scripts.
# Tecnologias: Bash, Android (Termux), Node.js, MariaDB, Git
# Temas: Não aplicável (Script CLI)
# Autor: Felipe Rodrigues - FullTime Technology
# ==============================================================================

set -e

echo "=================================================================="
echo " FullTime Technology - Preparação Automática do Ambiente Termux"
echo "=================================================================="

# 1. Atualiza repositórios e pacotes do Termux
echo "[1/4] Atualizando repositórios e pacotes base..."
pkg update -y && pkg upgrade -y
pkg install -y git curl wget openssl-tool

# 2. Instala Node.js (Versão LTS nativa do Termux)
echo "[2/4] Instalando Node.js (LTS)..."
if ! command -v node &> /dev/null; then
    pkg install -y nodejs-lts
else
    echo "Node.js já instalado: $(node -v)"
fi

# 3. Instala e inicializa o MariaDB (compatível 100% com MySQL)
echo "[3/4] Instalando e configurando MariaDB..."
if ! command -v mariadbd &> /dev/null; then
    pkg install -y mariadb
fi

# Inicializa o diretório de dados do MariaDB caso ainda não exista
if [ ! -d "$PREFIX/var/lib/mysql/mysql" ]; then
    echo "Inicializando diretório de dados do MariaDB..."
    mariadb-install-db
else
    echo "Diretório de dados do MariaDB já inicializado."
fi

# 4. Ajusta permissões dos scripts .sh e cria pasta de atalhos do Termux:Widget
echo "[4/4] Aplicando permissão de execução (chmod +x) nos scripts .sh..."
find . -maxdepth 3 -name "*.sh" -exec chmod +x {} \;
mkdir -p ~/.shortcuts

echo "=================================================================="
echo " Instalação no Termux concluída com sucesso!"
echo " - Node.js: $(node -v) | NPM: $(npm -v)"
echo " - MariaDB: $(mariadb --version)"
echo "=================================================================="
echo " DICA: Para iniciar o banco manualmente no Termux pela 1ª vez, use:"
echo "       mariadbd-safe --datadir=$PREFIX/var/lib/mysql &"
echo "=================================================================="