/**
 * =========================================================
 * ARQUIVO: middlewares/permissoesMiddleware.js
 *
 * MIDDLEWARE DE CONTROLE DE ACESSO E PERMISSÕES POR DEPARTAMENTO
 *
 * Tecnologias:
 * - Node.js
 * - Express.js
 * - MySQL2 (Pool)
 * - ES6 JavaScript
 *
 * Tema:
 * - Light
 * - Dark
 * - Auto
 *
 * Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
 * =========================================================
 */

const { pool } = require('../private/js/shared');

const DEPARTAMENTOS_SISTEMA = [
    'clientes',
    'fornecedores',
    'produtos',
    'orcamentos',
    'ordens_servico',
    'financeiro',
    'usuarios',
    'empresa',
    'creditos'
];

function gerarPermissoesPadraoPorPerfil(perfil) {
    const mapa = {};

    DEPARTAMENTOS_SISTEMA.forEach((dep) => {
        if (perfil === 'admin') {
            mapa[dep] = {
                visualizar: true,
                criar: true,
                editar: true,
                excluir: true,
                exportar: true
            };
        } else if (perfil === 'gerente') {
            const ehAdministrativo = dep === 'usuarios' || dep === 'empresa' || dep === 'creditos';
            mapa[dep] = {
                visualizar: !ehAdministrativo,
                criar: !ehAdministrativo,
                editar: !ehAdministrativo,
                excluir: !ehAdministrativo,
                exportar: !ehAdministrativo
            };
        } else if (perfil === 'operador') {
            const ehAdministrativo = dep === 'usuarios' || dep === 'empresa' || dep === 'creditos';
            mapa[dep] = {
                visualizar: !ehAdministrativo,
                criar: false,
                editar: false,
                excluir: false,
                exportar: !ehAdministrativo
            };
        } else {
            mapa[dep] = {
                visualizar: false,
                criar: false,
                editar: false,
                excluir: false,
                exportar: false
            };
        }
    });

    return mapa;
}

async function carregarPermissoes(req, res, next) {
    try {
        const usuario = req.session?.usuario || res.locals.usuarioLogado || res.locals.usuario || null;

        if (!usuario) {
            req.permissoes = {};
            res.locals.permissoes = {};
            res.locals.temPermissao = () => false;
            return next();
        }

        const perfil = usuario.perfil || 'operador';
        const mapaPermissoes = gerarPermissoesPadraoPorPerfil(perfil);

        if (perfil !== 'admin' && usuario.id) {
            const [linhas] = await pool.query(
                `SELECT departamento, pode_visualizar, pode_criar, pode_editar, pode_excluir, pode_exportar
                 FROM usuario_permissoes
                 WHERE usuario_id = ?`,
                [usuario.id]
            );

            linhas.forEach((row) => {
                mapaPermissoes[row.departamento] = {
                    visualizar: Boolean(row.pode_visualizar),
                    criar: Boolean(row.pode_criar),
                    editar: Boolean(row.pode_editar),
                    excluir: Boolean(row.pode_excluir),
                    exportar: Boolean(row.pode_exportar)
                };
            });
        }

        const temPermissao = (departamento, acao = 'visualizar') => {
            if (perfil === 'admin') return true;
            return Boolean(mapaPermissoes?.[departamento]?.[acao]);
        };

        req.permissoes = mapaPermissoes;
        req.temPermissao = temPermissao;

        res.locals.permissoes = mapaPermissoes;
        res.locals.temPermissao = temPermissao;

        return next();
    } catch (erro) {
        console.error('Erro ao carregar permissões do usuário:', erro);
        return next(erro);
    }
}

function exigirPermissao(departamento, acao = 'visualizar') {
    return (req, res, next) => {
        const usuario = req.session?.usuario || res.locals.usuarioLogado || null;

        if (!usuario) {
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(401).json({ erro: 'Sessão expirada. Faça login novamente.' });
            }
            return res.redirect('/login');
        }

        if (typeof req.temPermissao === 'function' && req.temPermissao(departamento, acao)) {
            return next();
        }

        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(403).json({
                erro: `Acesso negado: permissão '${acao}' necessária no departamento '${departamento}'.`
            });
        }

        return res.status(403).send(`Acesso negado: você não possui permissão para '${acao}' no módulo '${departamento}'.`);
    };
}

module.exports = {
    DEPARTAMENTOS_SISTEMA,
    carregarPermissoes,
    exigirPermissao
};
