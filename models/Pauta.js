const mongoose = require('mongoose');

const PautaSchema = new mongoose.Schema({
    disciplina_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Disciplina', required: true },
    ano_letivo: { type: String, required: true },
    epoca: { type: String, enum: ['Normal', 'Recurso', 'Especial'], default: 'Normal' },
    criado_por: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    data_criacao: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Pauta', PautaSchema);
