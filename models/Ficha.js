const mongoose = require('mongoose');

const FichaSchema = new mongoose.Schema({
    utilizador_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    morada: { type: String, required: true },
    telemovel: { type: String, required: true },
    foto_path: { type: String },
    curso_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Curso' },
    estado: { type: String, enum: ['Submetida', 'Aprovada', 'Rejeitada', 'Rascunho'], default: 'Submetida' },
    data_submissao: { type: Date, default: Date.now },
    observacoes: { type: String }
});

module.exports = mongoose.model('Ficha', FichaSchema);
