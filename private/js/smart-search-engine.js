/**
 * ARQUIVO: private/js/smart-search-engine.js
 * TÍTULO: Motor de Busca Inteligente Orientado por Metadados Declarativos
 * TECNOLOGIAS: Node.js (CommonJS), MySQL (mysql2/promise), ES6
 * TEMAS: Light, Dark, Auto
 * AUTOR: Felipe Rodrigues - FullTime Technology
 */

const SEARCH_REGISTRY = {
  clientes: {
    tabela: "clientes",
    placeholder: "Buscar cliente por Nome, Razão Social, CPF/CNPJ, Cidade ou #ID...",
    colunasSelect: [
      "id",
      "tipo",
      "documento",
      "nome_razao",
      "nome_fantasia",
      "cidade",
      "estado",
      "telefone",
      "celular",
      "email"
    ],
    camposExatos: ["id", "documento", "cep"],
    camposEmail: ["email"],
    camposParciais: ["nome_razao", "nome_fantasia", "cidade", "telefone", "celular", "email"],
    ordenacao: "nome_razao ASC",
    limite: 25
  },
  fornecedores: {
    tabela: "fornecedores",
    placeholder: "Buscar fornecedor por Razão Social, Nome Fantasia, CNPJ, Cidade ou #ID...",
    colunasSelect: [
      "id",
      "razao_social",
      "cnpj",
      "nome_fantasia",
      "cidade",
      "estado",
      "telefone",
      "email"
    ],
    camposExatos: ["id", "cnpj", "cep"],
    camposEmail: ["email"],
    camposParciais: ["razao_social", "nome_fantasia", "cidade", "telefone", "email"],
    ordenacao: "razao_social ASC",
    limite: 25
  },
  produtos: {
    tabela: "produtos",
    placeholder: "Buscar produto por Nome, Código, EAN/Barras, SKU, Marca ou #ID...",
    colunasSelect: [
      "id",
      "codigo",
      "codigo_barras",
      "sku",
      "nome",
      "marca",
      "categoria",
      "unidade",
      "preco_venda",
      "estoque",
      "status"
    ],
    camposExatos: ["id", "codigo", "codigo_barras", "sku", "ncm"],
    camposEmail: [],
    camposParciais: ["nome", "marca", "categoria", "codigo", "sku"],
    ordenacao: "nome ASC",
    limite: 25
  },
  orcamentos: {
    tabela: "orcamentos",
    placeholder: "Buscar orçamento por Nº (#ID) ou Nome do Cliente...",
    colunasSelect: ["id", "cliente", "valor_total", "data_cadastro"],
    camposExatos: ["id"],
    camposEmail: [],
    camposParciais: ["cliente"],
    ordenacao: "data_cadastro DESC",
    limite: 25
  },
  "ordens-servico": {
    tabela: "ordens_servico",
    placeholder: "Buscar OS por Número (#ID), Cliente, Equipamento, Marca, Série ou Status...",
    colunasSelect: [
      "id",
      "data_abertura",
      "status",
      "prioridade",
      "cliente_nome",
      "equipamento",
      "marca",
      "modelo",
      "numero_serie",
      "valor_total"
    ],
    camposExatos: ["id", "numero_serie"],
    camposEmail: [],
    camposParciais: ["cliente_nome", "equipamento", "marca", "modelo", "status"],
    ordenacao: "data_abertura DESC",
    limite: 25
  },
  usuarios: {
    tabela: "usuarios",
    placeholder: "Buscar usuário por Nome, @username, E-mail ou Perfil...",
    colunasSelect: ["id", "username", "email", "nome", "perfil"],
    camposExatos: ["id", "username"],
    camposEmail: ["email", "username"],
    camposParciais: ["nome", "username", "email", "perfil"],
    ordenacao: "nome ASC",
    limite: 25
  },
  creditos: {
    tabela: "creditos",
    placeholder: "Buscar apoiador/crédito por Nome ou Descrição...",
    colunasSelect: ["id", "nome", "descricao", "logotipo", "ordem"],
    camposExatos: ["id"],
    camposEmail: [],
    camposParciais: ["nome", "descricao"],
    ordenacao: "ordem ASC, nome ASC",
    limite: 25
  }
};

function obterMetadadosModulo(modulo) {
  const chave = String(modulo || "").trim().toLowerCase();
  const cfg = SEARCH_REGISTRY[chave];
  if (!cfg) return null;

  return {
    modulo: chave,
    placeholder: cfg.placeholder,
    limite: cfg.limite
  };
}

function listarMetadadosPublicos() {
  const mapa = {};
  for (const chave of Object.keys(SEARCH_REGISTRY)) {
    mapa[chave] = obterMetadadosModulo(chave);
  }
  return mapa;
}

async function executarBuscaInteligente(pool, modulo, termoBruto) {
  const chave = String(modulo || "").trim().toLowerCase();
  const cfg = SEARCH_REGISTRY[chave];

  if (!cfg) {
    const err = new Error("Módulo de busca não registrado: " + chave);
    err.statusCode = 404;
    throw err;
  }

  const termo = String(termoBruto || "").trim();
  const colunas = cfg.colunasSelect.join(", ");

  if (!termo) {
    const sqlVazio = `SELECT ${colunas} FROM ${cfg.tabela} ORDER BY ${cfg.ordenacao} LIMIT ?`;
    const [rows] = await pool.query(sqlVazio, [cfg.limite]);
    return { modulo: chave, termo: "", modo: "recentes", total: rows.length, resultados: rows };
  }

  const condicoes = [];
  const params = [];
  let modo = "parcial";

  if (termo.startsWith("#") && /^\d+$/.test(termo.slice(1))) {
    const idExato = Number(termo.slice(1));
    if (cfg.camposExatos.includes("id")) {
      condicoes.push("id = ?");
      params.push(idExato);
      modo = "id_exato";
    }
  } else if (termo.startsWith("@") && cfg.camposEmail.length > 0) {
    const limpo = termo.slice(1).trim();
    for (const campo of cfg.camposEmail) {
      condicoes.push(`${campo} LIKE ?`);
      params.push(`%${limpo}%`);
    }
    modo = "email_usuario";
  } else {
    const docLimpo = termo.toUpperCase().replace(/[.\-\/]/g, "");
    const ehNumerico = /^\d+$/.test(docLimpo);
    const ehDocAlfanumerico = /^[A-Z0-9]{12}\d{2}$/.test(docLimpo);

    if ((ehNumerico || ehDocAlfanumerico) && cfg.camposExatos.length > 0) {
      modo = ehDocAlfanumerico ? "documento_alfanumerico" : "exato_numerico";
      for (const campo of cfg.camposExatos) {
        if (campo === "id") {
          if (ehNumerico) {
            condicoes.push("id = ?");
            params.push(Number(docLimpo));
          }
        } else {
          condicoes.push(`${campo} = ?`);
          params.push(docLimpo);
        }
      }
    }

    for (const campo of cfg.camposParciais) {
      condicoes.push(`${campo} LIKE ?`);
      params.push(`%${termo}%`);
    }
  }

  if (condicoes.length === 0) {
    return { modulo: chave, termo, modo, total: 0, resultados: [] };
  }

  const sql = `SELECT ${colunas} FROM ${cfg.tabela} WHERE (${condicoes.join(" OR ")}) ORDER BY ${cfg.ordenacao} LIMIT ?`;
  params.push(cfg.limite);

  const [rows] = await pool.query(sql, params);
  return {
    modulo: chave,
    termo,
    modo,
    total: rows.length,
    resultados: rows
  };
}

module.exports = {
  SEARCH_REGISTRY,
  obterMetadadosModulo,
  listarMetadadosPublicos,
  executarBuscaInteligente
};
