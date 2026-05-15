const mongoose = require('mongoose');

const PedidoMatriculaSchema = new mongoose.Schema({
    aluno_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    curso_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Curso', required: true },
    ano_letivo: { type: String, required: true },
    estado: { type: String, enum: ['Pendente', 'Aprovada', 'Rejeitada'], default: 'Pendente' },
    data_pedido: { type: Date, default: Date.now },
    observacoes: { type: String }
});

module.exports = mongoose.model('PedidoMatricula', PedidoMatriculaSchema);
