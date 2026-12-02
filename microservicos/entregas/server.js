const crypto = require("crypto");
const express = require("express");
const axios = require("axios");
const mongoose = require("mongoose");
const conectarBanco = require("./db");

const app = express();
const PORT = process.env.PORT || 3004;
const PEDIDOS_URL = process.env.PEDIDOS_URL || "http://localhost:3002";
const STATUS_VALIDOS = [
    "PREPARANDO",
    "ENVIADO",
    "EM_TRANSITO",
    "ENTREGUE",
    "CANCELADO"
];

const entregaSchema = new mongoose.Schema(
    {
        pedido_id: { type: String, required: true, unique: true },
        endereco: { type: String, required: true, trim: true },
        status: { type: String, enum: STATUS_VALIDOS, default: "PREPARANDO" },
        codigo_rastreio: { type: String, required: true, unique: true }
    },
    { versionKey: false }
);

const Entrega = mongoose.model("Entrega", entregaSchema);

app.use(express.json());

app.post("/entregas", async (req, res) => {
    const { pedido_id, endereco } = req.body;

    if (!pedido_id || !endereco?.trim()) {
        return res.status(400).json({ erro: "pedido_id e endereco sao obrigatorios" });
    }

    try {
        await axios.get(`${PEDIDOS_URL}/pedidos/${encodeURIComponent(pedido_id)}`, {
            timeout: 3000
        });

        const entrega = await Entrega.create({
            pedido_id: String(pedido_id),
            endereco: endereco.trim(),
            codigo_rastreio: `ENT-${crypto.randomUUID().replaceAll("-", "").toUpperCase()}`
        });

        return res.status(201).json(entrega);
    } catch (erro) {
        if (erro.response?.status === 404) {
            return res.status(400).json({ erro: "Pedido nao encontrado" });
        }

        if (erro.code === 11000) {
            return res.status(409).json({ erro: "Ja existe entrega para este pedido" });
        }

        if (erro.response || erro.code === "ECONNREFUSED" || erro.code === "ECONNABORTED") {
            return res.status(503).json({ erro: "Servico de Pedidos indisponivel" });
        }

        return res.status(500).json({ erro: "Erro ao cadastrar entrega" });
    }
});

app.get("/entregas", async (req, res) => {
    try {
        return res.json(await Entrega.find().sort({ _id: -1 }));
    } catch (erro) {
        return res.status(500).json({ erro: "Erro ao listar entregas" });
    }
});

app.get("/entregas/pedido/:pedido_id", async (req, res) => {
    try {
        const entrega = await Entrega.findOne({ pedido_id: req.params.pedido_id });

        if (!entrega) {
            return res.status(404).json({ erro: "Entrega nao encontrada" });
        }

        return res.json(entrega);
    } catch (erro) {
        return res.status(500).json({ erro: "Erro ao buscar entrega" });
    }
});

app.get("/entregas/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ erro: "ID de entrega invalido" });
    }

    try {
        const entrega = await Entrega.findById(req.params.id);

        if (!entrega) {
            return res.status(404).json({ erro: "Entrega nao encontrada" });
        }

        return res.json(entrega);
    } catch (erro) {
        return res.status(500).json({ erro: "Erro ao buscar entrega" });
    }
});

app.put("/entregas/:id/status", async (req, res) => {
    const { status } = req.body;

    if (!STATUS_VALIDOS.includes(status)) {
        return res.status(400).json({ erro: "Status invalido" });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ erro: "ID de entrega invalido" });
    }

    try {
        const entrega = await Entrega.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!entrega) {
            return res.status(404).json({ erro: "Entrega nao encontrada" });
        }

        return res.json(entrega);
    } catch (erro) {
        return res.status(500).json({ erro: "Erro ao atualizar status" });
    }
});

conectarBanco()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Entregas rodando na porta ${PORT}`);
        });
    })
    .catch((erro) => {
        console.error("Erro ao conectar ao MongoDB", erro);
        process.exit(1);
    });
