const mongoose = require("mongoose");

async function conectarBanco() {
    await mongoose.connect(process.env.DATABASE_URL);
    console.log("MongoDB conectado");
}

module.exports = conectarBanco;
