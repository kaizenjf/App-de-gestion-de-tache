// server.js - Version avec authentification JWT complète
const express = require('express');
const cors = require('cors');

// Charger les variables d'environnement
try {
    require('dotenv').config();
    console.log('✅ Variables d\'environnement chargées');
} catch (error) {
    console.log('⚠️  Pas de fichier .env trouvé, utilisation des valeurs par défaut');
}

// Importer la configuration de base de données
const { connectDB, testConnection, checkTables, query } = require('./config/database');

// Importer les routes
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');

// Créer l'application Express
const app = express();

// Middlewares de base
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware de logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// ==========================================
// NOUVELLES ROUTES D'AUTHENTIFICATION JWT
// ==========================================

// Routes d'authentification principales
app.use('/api/auth', authRoutes);

// Routes de gestion des tâches
app.use('/api/tasks', taskRoutes);

// ==========================================
// ANCIENNES ROUTES DE TEST (gardées temporairement)
// ==========================================

// Route principale de test
app.get('/', (req, res) => {
    console.log('📍 Route principale appelée');
    res.status(200).json({
        success: true,
        message: '🎉 Serveur Task Manager avec MySQL opérationnel !',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        database: 'MySQL connecté ✅'
    });
});

// Route de test MySQL
app.get('/api/db-test', async (req, res) => {
    console.log('📍 Test de la base de données demandé');
    
    try {
        // Test de connexion
        const connectionOk = await testConnection();
        
        if (!connectionOk) {
            return res.status(500).json({
                success: false,
                message: '❌ Connexion à la base de données échouée',
                timestamp: new Date().toISOString()
            });
        }
        
        // Vérification des tables
        const tables = await checkTables();
        
        res.status(200).json({
            success: true,
            message: '✅ Test de base de données réussi !',
            connection: 'OK',
            tables: {
                users: tables.usersExists ? 'Existe ✅' : 'Manquante ❌',
                tasks: tables.tasksExists ? 'Existe ✅' : 'Manquante ❌'
            },
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Erreur test DB:', error);
        res.status(500).json({
            success: false,
            message: '❌ Erreur lors du test de la base de données',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Route pour lister les utilisateurs (test de lecture)
app.get('/api/users', async (req, res) => {
    console.log('📍 Liste des utilisateurs demandée');
    
    try {
        const users = await query('SELECT id, username, email, pseudo, created_at FROM users');
        
        res.status(200).json({
            success: true,
            message: `✅ ${users.length} utilisateur(s) trouvé(s)`,
            count: users.length,
            users: users,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Erreur récupération utilisateurs:', error);
        res.status(500).json({
            success: false,
            message: '❌ Erreur lors de la récupération des utilisateurs',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Route pour lister les tâches (test de lecture)
app.get('/api/tasks', async (req, res) => {
    console.log('📍 Liste des tâches demandée');
    
    try {
        const tasks = await query(`
            SELECT t.*, u.pseudo as user_pseudo 
            FROM tasks t 
            LEFT JOIN users u ON t.user_id = u.id 
            ORDER BY t.created_at DESC
        `);
        
        res.status(200).json({
            success: true,
            message: `✅ ${tasks.length} tâche(s) trouvée(s)`,
            count: tasks.length,
            tasks: tasks,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Erreur récupération tâches:', error);
        res.status(500).json({
            success: false,
            message: '❌ Erreur lors de la récupération des tâches',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Route de test POST avec base de données
app.post('/api/test', (req, res) => {
    console.log('📍 Route de test POST appelée');
    console.log('📦 Données reçues:', req.body);
    
    res.status(200).json({
        success: true,
        message: '✅ Test POST réussi !',
        dataReceived: req.body,
        timestamp: new Date().toISOString()
    });
});

// Route de test d'inscription (temporaire)
app.post('/api/test-signup', async (req, res) => {
    console.log('📍 Test d\'inscription demandé');
    console.log('📦 Données reçues:', req.body);
    
    try {
        const { email, password, pseudo } = req.body;
        
        // Validation simple
        if (!email || !password || !pseudo) {
            return res.status(400).json({
                success: false,
                message: '❌ Email, mot de passe et pseudo sont requis',
                received: { email: !!email, password: !!password, pseudo: !!pseudo },
                timestamp: new Date().toISOString()
            });
        }
        
        // Vérifier si l'email existe déjà
        console.log('🔍 Vérification si l\'email existe...');
        const existingUser = await query('SELECT id, email FROM users WHERE email = ?', [email]);
        
        if (existingUser.length > 0) {
            return res.status(400).json({
                success: false,
                message: '❌ Un utilisateur avec cet email existe déjà',
                email: email,
                timestamp: new Date().toISOString()
            });
        }
        
        // Hasher le mot de passe
        const bcrypt = require('bcryptjs');
        console.log('🔒 Hashage du mot de passe...');
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        // Insérer le nouvel utilisateur
        console.log('💾 Insertion du nouvel utilisateur...');
        const result = await query(
            'INSERT INTO users (username, email, password, pseudo) VALUES (?, ?, ?, ?)',
            [email, email, hashedPassword, pseudo]
        );
        
        console.log('✅ Utilisateur créé avec l\'ID:', result.insertId);
        
        // Récupérer l'utilisateur créé (sans le mot de passe)
        const newUser = await query(
            'SELECT id, username, email, pseudo FROM users WHERE id = ?',
            [result.insertId]
        );
        
        res.status(201).json({
            success: true,
            message: '🎉 Utilisateur créé avec succès !',
            user: newUser[0],
            userId: result.insertId,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Erreur lors de l\'inscription:', error);
        res.status(500).json({
            success: false,
            message: '❌ Erreur lors de la création de l\'utilisateur',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Route de test de connexion (temporaire)
app.post('/api/test-login', async (req, res) => {
    console.log('📍 Test de connexion demandé');
    console.log('📦 Données reçues:', req.body);
    
    try {
        const { email, password } = req.body;
        
        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: '❌ Email et mot de passe sont requis',
                timestamp: new Date().toISOString()
            });
        }
        
        // Chercher l'utilisateur
        console.log('🔍 Recherche de l\'utilisateur...');
        const users = await query('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: '❌ Email ou mot de passe incorrect',
                timestamp: new Date().toISOString()
            });
        }
        
        const user = users[0];
        
        // Vérifier le mot de passe
        const bcrypt = require('bcryptjs');
        console.log('🔒 Vérification du mot de passe...');
        const isPasswordValid = await bcrypt.compare(password, user.password);
        
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: '❌ Email ou mot de passe incorrect',
                timestamp: new Date().toISOString()
            });
        }
        
        console.log('✅ Connexion réussie pour:', user.email);
        
        res.status(200).json({
            success: true,
            message: '🎉 Connexion réussie !',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                pseudo: user.pseudo
            },
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Erreur lors de la connexion:', error);
        res.status(500).json({
            success: false,
            message: '❌ Erreur lors de la connexion',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Route de test avec paramètre
app.get('/api/hello/:name', (req, res) => {
    const name = req.params.name;
    console.log(`📍 Route hello appelée pour: ${name}`);
    
    res.status(200).json({
        success: true,
        message: `👋 Bonjour ${name} !`,
        timestamp: new Date().toISOString()
    });
});

// Route de santé avec info base de données
app.get('/health', async (req, res) => {
    try {
        const dbTest = await testConnection();
        res.status(200).json({
            status: 'OK',
            database: dbTest ? 'Connected ✅' : 'Disconnected ❌',
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
            memory: process.memoryUsage()
        });
    } catch (error) {
        res.status(200).json({
            status: 'OK',
            database: 'Error ❌',
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
            memory: process.memoryUsage()
        });
    }
});

// Gestion des erreurs 404
app.use('*', (req, res) => {
    console.log(`❌ Route non trouvée: ${req.method} ${req.originalUrl}`);
    res.status(404).json({
        success: false,
        message: '❌ Route non trouvée',
        requestedPath: req.originalUrl,
        method: req.method,
        availableRoutes: [
            'POST /api/auth/signup',
            'POST /api/auth/login', 
            'GET /api/auth/profile',
            'PUT /api/auth/profile',
            'GET /api/auth/verify',
            'POST /api/auth/refresh',
            'GET /api/tasks',
            'POST /api/tasks',
            'PUT /api/tasks/:id',
            'DELETE /api/tasks/:id',
            'GET /api/tasks/stats/overview',
            'GET /',
            'GET /api/db-test',
            'GET /api/users',
            'POST /api/test-signup',
            'POST /api/test-login',
            'GET /health'
        ],
        timestamp: new Date().toISOString()
    });
});

// Gestion des erreurs globales
app.use((error, req, res, next) => {
    console.error('🔥 Erreur globale:', error);
    res.status(500).json({
        success: false,
        message: '🔥 Erreur serveur interne',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Erreur serveur',
        timestamp: new Date().toISOString()
    });
});

// Configuration du port
const PORT = process.env.PORT || 5000;

// Fonction pour démarrer le serveur avec connexion DB
const startServer = async () => {
    try {
        console.log('\n🔄 Initialisation du serveur...');
        
        // Se connecter à la base de données
        console.log('🔌 Connexion à MySQL...');
        await connectDB();
        
        // Tester la connexion
        console.log('🔍 Test de la connexion...');
        const dbOk = await testConnection();
        
        if (!dbOk) {
            console.log('⚠️  Connexion DB échouée, mais serveur démarré quand même');
        }
        
        // Vérifier les tables
        console.log('📋 Vérification des tables...');
        await checkTables();
        
        // Démarrer le serveur Express
        const server = app.listen(PORT, () => {
            console.log('\n🚀=================================🚀');
            console.log('✅ SERVEUR + MYSQL DÉMARRÉ !');
            console.log('🚀=================================🚀');
            console.log(`📍 URL principale: http://localhost:${PORT}`);
            console.log(`🌍 Environnement: ${process.env.NODE_ENV || 'development'}`);
            console.log(`⏰ Démarré à: ${new Date().toLocaleString('fr-FR')}`);
            console.log('\n📋 ROUTES DISPONIBLES:');
            console.log('   🆕 NOUVELLES ROUTES JWT:');
            console.log('     POST /api/auth/signup ➜ Inscription avec JWT');
            console.log('     POST /api/auth/login ➜ Connexion avec JWT');
            console.log('     GET  /api/auth/profile ➜ Profil utilisateur (protégé)');
            console.log('     PUT  /api/auth/profile ➜ Modifier profil (protégé)');
            console.log('     GET  /api/auth/verify ➜ Vérifier token (protégé)');
            console.log('     POST /api/auth/refresh ➜ Rafraîchir token (protégé)');
            console.log('   \n🔥 ROUTES TÂCHES (NOUVELLES):');
            console.log('     GET  /api/tasks ➜ Lister mes tâches (protégé)');
            console.log('     POST /api/tasks ➜ Créer une tâche (protégé)');
            console.log('     PUT  /api/tasks/:id ➜ Modifier tâche (protégé)');
            console.log('     DELETE /api/tasks/:id ➜ Supprimer tâche (protégé)');
            console.log('     GET  /api/tasks/stats/overview ➜ Statistiques (protégé)');
            console.log('   \n📋 ROUTES DE TEST (temporaires):');
            console.log('     GET  / ➜ Page d\'accueil');
            console.log('     GET  /api/db-test ➜ Test base de données');
            console.log('     GET  /api/users ➜ Liste utilisateurs');
            console.log('     GET  /api/tasks ➜ Liste tâches');
            console.log('     POST /api/test-signup ➜ Ancien test inscription');
            console.log('     POST /api/test-login ➜ Ancien test connexion');
            console.log('     GET  /health ➜ État serveur + DB');
            console.log('\n🎯 UTILISEZ MAINTENANT:');
            console.log('     POST /api/auth/signup pour l\'inscription');
            console.log('     POST /api/auth/login pour la connexion');
            console.log('     GET  /api/tasks pour lister vos tâches');
            console.log('     POST /api/tasks pour créer une tâche');
            console.log('\n💡 DOCUMENTATION:');
            console.log(`     GET  /api/auth/routes ➜ Liste routes auth`);
            console.log(`     GET  /api/tasks/routes ➜ Liste routes tâches`);
            console.log('   POST /api/test-login ➜ Se connecter');
            console.log('🚀=================================🚀\n');
        });
        
        // Gestion de l'arrêt propre
        process.on('SIGTERM', () => {
            console.log('\n🛑 Signal SIGTERM reçu, arrêt du serveur...');
            server.close(() => {
                console.log('✅ Serveur arrêté proprement');
                process.exit(0);
            });
        });
        
        process.on('SIGINT', () => {
            console.log('\n🛑 Signal SIGINT reçu (Ctrl+C), arrêt du serveur...');
            server.close(() => {
                console.log('✅ Serveur arrêté proprement');
                process.exit(0);
            });
        });
        
    } catch (error) {
        console.error('❌ Erreur lors du démarrage:', error.message);
        console.log('⚠️  Le serveur va quand même démarrer sans MySQL...');
        
        // Démarrer quand même le serveur sans DB
        app.listen(PORT, () => {
            console.log(`⚠️  Serveur démarré SANS MySQL sur le port ${PORT}`);
        });
    }
};

// Démarrer le serveur
startServer();