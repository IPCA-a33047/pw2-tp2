const mongoose = require('mongoose');

const PlanoEstudoSchema = new mongoose.Schema({
    curso_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Curso', required: true },
    disciplina_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Disciplina', required: true },
    ano_curricular: { type: Number, required: true },
    semestre: { type: Number, required: true }
});

// Índice único para evitar duplicados
PlanoEstudoSchema.index({ curso_id: 1, disciplina_id: 1, ano_curricular: 1, semestre: 1 }, { unique: true });

module.exports = mongoose.model('PlanoEstudo', PlanoEstudoSchema);
