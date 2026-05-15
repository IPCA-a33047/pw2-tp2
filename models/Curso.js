const mongoose = require('mongoose');

const CursoSchema = new mongoose.Schema({
    nome: { type: String, required: true },
    codigo: { type: String, unique: true },
    departamento: { type: String }
});

module.exports = mongoose.model('Curso', CursoSchema);
