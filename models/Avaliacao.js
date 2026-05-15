const mongoose = require('mongoose');

const AvaliacaoSchema = new mongoose.Schema({
    pauta_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Pauta', required: true },
    aluno_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    nota_final: { type: Number, required: true, min: 0, max: 20 },
    data_registo: { type: Date, default: Date.now }
});

// Índice único para evitar duplicados de nota do mesmo aluno na mesma pauta
AvaliacaoSchema.index({ pauta_id: 1, aluno_id: 1 }, { unique: true });

module.exports = mongoose.model('Avaliacao', AvaliacaoSchema);
