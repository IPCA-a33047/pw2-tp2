const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const multer = require('multer');
require('dotenv').config();

const connectDB = require('./db');
const User = require('./models/User');
const Ficha = require('./models/Ficha');
const Curso = require('./models/Curso');
const Disciplina = require('./models/Disciplina');
const PlanoEstudo = require('./models/PlanoEstudo');
const PedidoMatricula = require('./models/PedidoMatricula');
const Pauta = require('./models/Pauta');
const Avaliacao = require('./models/Avaliacao');

const app = express();

// Conectar ao MongoDB
connectDB();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');

// Sessões
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // false para desenvolvimento local
}));

// Configuração do Multer (Upload de Fotos)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'foto-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png/;
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = filetypes.test(file.mimetype);
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb('Erro: Apenas imagens (JPG/PNG) são permitidas!');
        }
    }
});

// Middleware de Autenticação
const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    res.redirect('/login');
};

// Rotas de Autenticação
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.render('login', { error: 'Utilizador não encontrado.' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('login', { error: 'Palavra-passe incorreta.' });
        }
        req.session.userId = user._id;
        req.session.userName = user.nome;
        req.session.userTipo = user.tipo;
        res.redirect('/');
    } catch (err) {
        res.render('login', { error: 'Erro no servidor.' });
    }
});

app.get('/registo', (req, res) => {
    res.render('registo', { message: null, messageType: null });
});

app.post('/registo', async (req, res) => {
    const { nome, email, password, tipo } = req.body;
    try {
        let user = await User.findOne({ email });
        if (user) {
            return res.render('registo', { message: 'Email já registado.', messageType: 'error' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        user = new User({ nome, email, password: hashedPassword, tipo });
        await user.save();
        res.render('registo', { message: 'Conta criada com sucesso! Faça login.', messageType: 'success' });
    } catch (err) {
        res.render('registo', { message: 'Erro ao criar conta.', messageType: 'error' });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// Dashboard
app.get('/', isAuthenticated, (req, res) => {
    res.render('index', { 
        user: { nome: req.session.userName, tipo: req.session.userTipo },
        message: null,
        messageType: null
    });
});

// Ficha de Aluno
app.get('/ficha-aluno', isAuthenticated, async (req, res) => {
    if (req.session.userTipo !== 'aluno') return res.redirect('/');
    
    try {
        const ficha = await Ficha.findOne({ utilizador_id: req.session.userId });
        const cursos = await Curso.find();
        res.render('ficha_aluno', { ficha, cursos, message: null });
    } catch (err) {
        res.redirect('/');
    }
});

app.post('/ficha-aluno', isAuthenticated, upload.single('foto'), async (req, res) => {
    if (req.session.userTipo !== 'aluno') return res.redirect('/');
    
    const { morada, telemovel, curso_id } = req.body;
    const foto_path = req.file ? `/uploads/${req.file.filename}` : undefined;

    try {
        let ficha = await Ficha.findOne({ utilizador_id: req.session.userId });
        if (ficha) {
            ficha.morada = morada;
            ficha.telemovel = telemovel;
            ficha.curso_id = curso_id;
            if (foto_path) ficha.foto_path = foto_path;
            ficha.estado = 'Submetida';
            await ficha.save();
        } else {
            ficha = new Ficha({
                utilizador_id: req.session.userId,
                morada,
                telemovel,
                curso_id,
                foto_path,
                estado: 'Submetida'
            });
            await ficha.save();
        }
        res.redirect('/');
    } catch (err) {
        const cursos = await Curso.find();
        const ficha = await Ficha.findOne({ utilizador_id: req.session.userId });
        res.render('ficha_aluno', { ficha, cursos, message: 'Erro ao guardar ficha.' });
    }
});

// Gestão de Planos (Gestor/Admin)
app.get('/gestao-planos', isAuthenticated, async (req, res) => {
    if (!['gestor', 'admin'].includes(req.session.userTipo)) return res.redirect('/');
    try {
        const cursos = await Curso.find();
        const disciplinas = await Disciplina.find();
        const planos = await PlanoEstudo.find().populate('curso_id').populate('disciplina_id');
        res.render('gestao_planos', { cursos, disciplinas, planos, message: null });
    } catch (err) {
        res.redirect('/');
    }
});

app.post('/gestao-planos/curso', isAuthenticated, async (req, res) => {
    try {
        const novoCurso = new Curso({ nome: req.body.nome });
        await novoCurso.save();
        res.redirect('/gestao-planos');
    } catch (err) { res.redirect('/gestao-planos'); }
});

app.post('/gestao-planos/disciplina', isAuthenticated, async (req, res) => {
    try {
        const novaDisc = new Disciplina({ nome: req.body.nome });
        await novaDisc.save();
        res.redirect('/gestao-planos');
    } catch (err) { res.redirect('/gestao-planos'); }
});

app.post('/gestao-planos/plano', isAuthenticated, async (req, res) => {
    try {
        const novoPlano = new PlanoEstudo(req.body);
        await novoPlano.save();
        res.redirect('/gestao-planos');
    } catch (err) { res.redirect('/gestao-planos'); }
});

// Pedido de Matrícula (Aluno)
app.get('/pedido-matricula', isAuthenticated, async (req, res) => {
    if (req.session.userTipo !== 'aluno') return res.redirect('/');
    res.render('pedido_matricula', { error: null });
});

app.post('/pedido-matricula', isAuthenticated, async (req, res) => {
    try {
        const ficha = await Ficha.findOne({ utilizador_id: req.session.userId });
        if (!ficha || ficha.estado !== 'Aprovada') {
            return res.render('pedido_matricula', { error: 'A tua ficha deve estar aprovada antes da matrícula.' });
        }
        const pedido = new PedidoMatricula({
            aluno_id: req.session.userId,
            curso_id: ficha.curso_id,
            ano_letivo: '2025/2026'
        });
        await pedido.save();
        res.redirect('/');
    } catch (err) {
        res.render('pedido_matricula', { error: 'Erro ao processar matrícula.' });
    }
});

// Validação de Fichas (Gestor/Admin)
app.get('/validar-fichas', isAuthenticated, async (req, res) => {
    if (!['gestor', 'admin'].includes(req.session.userTipo)) return res.redirect('/');
    try {
        const fichas = await Ficha.find({ estado: 'Submetida' })
            .populate('utilizador_id')
            .populate('curso_id');
        res.render('validar_fichas', { fichas });
    } catch (err) { res.redirect('/'); }
});

app.post('/validar-fichas', isAuthenticated, async (req, res) => {
    const { ficha_id, estado, observacoes } = req.body;
    try {
        await Ficha.findByIdAndUpdate(ficha_id, { 
            estado, 
            observacoes,
            data_validacao: new Date()
        });
        res.redirect('/validar-fichas');
    } catch (err) { res.redirect('/validar-fichas'); }
});

// Validação de Matrículas (Funcionário/Admin)
app.get('/validar-matriculas', isAuthenticated, async (req, res) => {
    if (!['funcionario', 'admin'].includes(req.session.userTipo)) return res.redirect('/');
    try {
        const pedidos = await PedidoMatricula.find({ estado: 'Pendente' })
            .populate('aluno_id')
            .populate('curso_id');
        res.render('validar_matriculas', { pedidos });
    } catch (err) { res.redirect('/'); }
});

app.post('/validar-matriculas', isAuthenticated, async (req, res) => {
    const { pedido_id, estado, observacoes } = req.body;
    try {
        await PedidoMatricula.findByIdAndUpdate(pedido_id, { 
            estado, 
            observacoes
        });
        res.redirect('/validar-matriculas');
    } catch (err) { res.redirect('/validar-matriculas'); }
});

// Gestão de Pautas e Notas (Funcionário/Admin)
app.get('/gestao-pautas', isAuthenticated, async (req, res) => {
    if (!['funcionario', 'admin'].includes(req.session.userTipo)) return res.redirect('/');
    try {
        const pautas = await Pauta.find().populate('disciplina_id');
        const disciplinas = await Disciplina.find();
        // Apenas alunos com matrícula aprovada podem ter notas lançadas
        const alunosMatriculados = await PedidoMatricula.find({ estado: 'Aprovada' }).populate('aluno_id');
        const avaliacoes = await Avaliacao.find().populate('aluno_id').populate('pauta_id');
        res.render('gestao_pautas', { pautas, disciplinas, alunosMatriculados, avaliacoes });
    } catch (err) { res.redirect('/'); }
});

app.post('/gestao-pautas/criar', isAuthenticated, async (req, res) => {
    try {
        const pauta = new Pauta({ ...req.body, criado_por: req.session.userId });
        await pauta.save();
        res.redirect('/gestao-pautas');
    } catch (err) { res.redirect('/gestao-pautas'); }
});

app.post('/gestao-pautas/lancar-nota', isAuthenticated, async (req, res) => {
    const { pauta_id, aluno_id, nota_final } = req.body;
    try {
        await Avaliacao.findOneAndUpdate(
            { pauta_id, aluno_id },
            { nota_final },
            { upsert: true, new: true }
        );
        res.redirect('/gestao-pautas');
    } catch (err) { res.redirect('/gestao-pautas'); }
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor a correr na porta ${PORT}`));
