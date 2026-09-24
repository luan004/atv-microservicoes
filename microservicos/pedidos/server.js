const express = require("express");
const axios = require("axios");
const db = require("./db");

const app = express();

const PRODUTOS_URL =
    process.env.PRODUTOS_URL || "http://localhost:3001";

const CLIENTES_URL =
    process.env.CLIENTES_URL || "http://localhost:3003";

app.use(express.json());

const pedidos = [];

/*app.get("/pedidos", (req, res) => {
    res.json(pedidos);
});*/

app.get("/pedidos", async (req, res) => {
    try {
        const resultado = await db.query(
            "SELECT * FROM pedidos ORDER BY id"
        );

        res.json(resultado.rows);
    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao buscar pedidos"
        });
    }
});

/*app.post("/pedidos", async (req, res) => {
    const { produtoId, quantidade } = req.body;

    if (!produtoId || !quantidade || quantidade <= 0) {
        return res.status(400).json({
            erro: "produtoId e quantidade válida são obrigatórios"
        });
    }

    try {
        const resposta = await axios.get(
            `${PRODUTOS_URL}/produtos/${produtoId}`,
            {
                timeout: 3000
            }
        );

        const produto = resposta.data;

        const pedido = {
            id: pedidos.length + 1,
            produto,
            quantidade,
            total: produto.preco * quantidade
        };

        pedidos.push(pedido);

        res.status(201).json(pedido);
    } catch (erro) {
        if (erro.response?.status === 404) {
            return res.status(400).json({
                erro: "Produto não encontrado"
            });
        }

        return res.status(503).json({
            erro: "Serviço de Produtos indisponível"
        });
    }
});*/

/*app.post("/pedidos", async (req, res) => {
    const { produtoId, quantidade } = req.body;

    if (!produtoId || !quantidade || quantidade <= 0) {
        return res.status(400).json({
            erro: "produtoId e quantidade válida são obrigatórios"
        });
    }

    try {
        const resposta = await axios.get(
            `${PRODUTOS_URL}/produtos/${produtoId}`,
            {
                timeout: 3000
            }
        );

        const produto = resposta.data;
        const total = produto.preco * quantidade;

        const resultado = await db.query(
            `INSERT INTO pedidos (
        produto_id,
        nome_produto,
        preco_unitario,
        quantidade,
        total
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
            [
                produto.id,
                produto.nome,
                produto.preco,
                quantidade,
                total
            ]
        );

        res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        if (erro.response?.status === 404) {
            return res.status(400).json({
                erro: "Produto não encontrado"
            });
        }

        if (erro.code === "ECONNREFUSED" || erro.code === "ECONNABORTED") {
            return res.status(503).json({
                erro: "Serviço de Produtos indisponível"
            });
        }

        return res.status(500).json({
            erro: "Erro ao criar pedido"
        });
    }
});*/

app.post("/pedidos", async (req, res) => {
    const { clienteId, produtoId, quantidade } = req.body;

    if (!clienteId || !produtoId || !quantidade || quantidade <= 0) {
        return res.status(400).json({
            erro: "clienteId, produtoId e quantidade valida sao obrigatorios"
        });
    }

    try {
        const [respostaProduto, respostaCliente] = await Promise.all([
            axios.get(`${PRODUTOS_URL}/produtos/${produtoId}`, { timeout: 3000 }),
            axios.get(`${CLIENTES_URL}/clientes/${clienteId}`, { timeout: 3000 })
        ]);
        const produto = respostaProduto.data;
        const total = produto.preco * quantidade;

        const resultado = await db.query(
            `INSERT INTO pedidos (
                cliente_id, produto_id, nome_produto, preco_unitario, quantidade, total
            ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [
                respostaCliente.data.id,
                produto.id,
                produto.nome,
                produto.preco,
                quantidade,
                total
            ]
        );

        return res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        if (erro.response?.status === 404) {
            return res.status(400).json({ erro: "Produto ou cliente nao encontrado" });
        }
        if (erro.code === "ECONNREFUSED" || erro.code === "ECONNABORTED") {
            return res.status(503).json({ erro: "Servico de Produtos ou Clientes indisponivel" });
        }
        return res.status(500).json({ erro: "Erro ao criar pedido" });
    }
});

/*app.get("/pedidos/:id", (req, res) => {
    const pedido = pedidos.find(
        p => p.id === Number(req.params.id)
    );

    if (!pedido) {
        return res.status(404).json({
            erro: "Pedido não encontrado"
        });
    }

    res.json(pedido);
});*/

app.get("/pedidos/:id", async (req, res) => {
    try {
        const resultado = await db.query(
            "SELECT * FROM pedidos WHERE id = $1",
            [req.params.id]
        );

        const pedido = resultado.rows[0];

        if (!pedido) {
            return res.status(404).json({
                erro: "Pedido não encontrado"
            });
        }

        res.json(pedido);
    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao buscar pedido"
        });
    }
});

app.use(express.json());

async function criarTabela() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS pedidos (
        id SERIAL PRIMARY KEY,
        cliente_id INTEGER NOT NULL,
        produto_id INTEGER NOT NULL,
        nome_produto VARCHAR(100) NOT NULL,
        preco_unitario NUMERIC(10, 2) NOT NULL,
        quantidade INTEGER NOT NULL,
        total NUMERIC(10, 2) NOT NULL
        )
    `);

    await db.query(`
        ALTER TABLE pedidos
        ADD COLUMN IF NOT EXISTS cliente_id INTEGER
    `);

    console.log("Tabela de pedidos pronta");
}

criarTabela();

app.listen(3002, () => {
    console.log("Pedidos rodando na porta 3002");
});
