// routes/auth.js - Routes d'authentification complètes
const express = require('express');
const router = express.Router();

// Importer les contrôleurs
const {
    signup,
    login,
    logout,
    getProfile,
    updateProfile,
    changePassword,
    verifyToken,
    refreshToken,
    getAllUsers,
    deleteUser
} = require('../controllers/authController');

// Importer les middlewares
const {
    authenticateToken,
    requireAdmin,
    logAuthAttempts,
    validateJWTConfig
} = require('../middleware/auth');

// Valider la configuration JWT au démarrage
validateJWTConfig();

// Middleware de logging pour toutes les routes d'auth
router.use(logAuthAttempts);

// ==========================================
// ROUTES PUBLIQUES (pas d'authentification requise)
// ==========================================

/**
 * @route   POST /api/auth/signup
 * @desc    Inscription d'un nouvel utilisateur
 * @access  Public
 * @body    { email, password, pseudo, username? }
 */
router.post('/signup', signup);

/**
 * @route   POST /api/auth/login
 * @desc    Connexion d'un utilisateur existant
 * @access  Public
 * @body    { email, password }
 */
router.post('/login', login);

// ==========================================
// ROUTES PROTÉGÉES (authentification requise)
// ==========================================

/**
 * @route   GET /api/auth/profile
 * @desc    Récupérer le profil de l'utilisateur connecté
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.get('/profile', authenticateToken, getProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Mettre à jour le profil de l'utilisateur connecté
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @body    { username?, email?, pseudo? }
 */
router.put('/profile', authenticateToken, updateProfile);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Changer le mot de passe de l'utilisateur connecté
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @body    { currentPassword, newPassword, confirmPassword }
 */
router.put('/change-password', authenticateToken, changePassword);

/**
 * @route   POST /api/auth/logout
 * @desc    Déconnexion de l'utilisateur
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.post('/logout', authenticateToken, logout);

/**
 * @route   GET /api/auth/verify
 * @desc    Vérifier la validité du token
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.get('/verify', authenticateToken, verifyToken);

/**
 * @route   POST /api/auth/refresh
 * @desc    Rafraîchir le token (générer un nouveau)
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.post('/refresh', authenticateToken, refreshToken);

// ==========================================
// ROUTES ADMINISTRATEUR (authentification + droits admin requis)
// ==========================================

/**
 * @route   GET /api/auth/users
 * @desc    Lister tous les utilisateurs (admin seulement)
 * @access  Private + Admin
 * @headers Authorization: Bearer <token>
 * @query   ?limit=50&offset=0
 */
router.get('/users', authenticateToken, requireAdmin, getAllUsers);

/**
 * @route   DELETE /api/auth/users/:userId
 * @desc    Supprimer un utilisateur (admin seulement)
 * @access  Private + Admin
 * @headers Authorization: Bearer <token>
 * @params  userId - ID de l'utilisateur à supprimer
 */
router.delete('/users/:userId', authenticateToken, requireAdmin, deleteUser);

// ==========================================
// MIDDLEWARE DE GESTION D'ERREURS SPÉCIFIQUE AUX ROUTES AUTH
// ==========================================

/**
 * Middleware de gestion d'erreurs pour les routes d'authentification
 */
router.use((error, req, res, next) => {
    console.error('🔥 Erreur dans les routes d\'authentification:', error);
    
    // Erreurs JWT spécifiques
    if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Token JWT invalide',
            error: 'INVALID_JWT',
            timestamp: new Date().toISOString()
        });
    }
    
    if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Token JWT expiré',
            error: 'EXPIRED_JWT',
            timestamp: new Date().toISOString()
        });
    }
    
    // Erreurs de validation
    if (error.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: 'Erreur de validation des données',
            errors: error.details || error.message,
            error: 'VALIDATION_ERROR',
            timestamp: new Date().toISOString()
        });
    }
    
    // Erreurs de base de données
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            success: false,
            message: 'Cette information existe déjà en base de données',
            error: 'DUPLICATE_ENTRY',
            timestamp: new Date().toISOString()
        });
    }
    
    // Erreur générique
    res.status(500).json({
        success: false,
        message: 'Erreur serveur interne dans l\'authentification',
        error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_AUTH_ERROR',
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// ROUTES DE DOCUMENTATION/DEBUG (développement seulement)
// ==========================================

if (process.env.NODE_ENV === 'development') {
    /**
     * @route   GET /api/auth/routes
     * @desc    Lister toutes les routes d'authentification disponibles
     * @access  Public (développement seulement)
     */
    router.get('/routes', (req, res) => {
        const routes = [
            {
                method: 'POST',
                path: '/api/auth/signup',
                description: 'Inscription d\'un nouvel utilisateur',
                access: 'Public',
                body: { email: 'string', password: 'string', pseudo: 'string', username: 'string?' }
            },
            {
                method: 'POST',
                path: '/api/auth/login',
                description: 'Connexion d\'un utilisateur',
                access: 'Public',
                body: { email: 'string', password: 'string' }
            },
            {
                method: 'GET',
                path: '/api/auth/profile',
                description: 'Récupérer le profil utilisateur',
                access: 'Private',
                headers: { Authorization: 'Bearer <token>' }
            },
            {
                method: 'PUT',
                path: '/api/auth/profile',
                description: 'Mettre à jour le profil',
                access: 'Private',
                headers: { Authorization: 'Bearer <token>' },
                body: { username: 'string?', email: 'string?', pseudo: 'string?' }
            },
            {
                method: 'PUT',
                path: '/api/auth/change-password',
                description: 'Changer le mot de passe',
                access: 'Private',
                headers: { Authorization: 'Bearer <token>' },
                body: { currentPassword: 'string', newPassword: 'string', confirmPassword: 'string' }
            },
            {
                method: 'POST',
                path: '/api/auth/logout',
                description: 'Déconnexion',
                access: 'Private',
                headers: { Authorization: 'Bearer <token>' }
            },
            {
                method: 'GET',
                path: '/api/auth/verify',
                description: 'Vérifier la validité du token',
                access: 'Private',
                headers: { Authorization: 'Bearer <token>' }
            },
            {
                method: 'POST',
                path: '/api/auth/refresh',
                description: 'Rafraîchir le token',
                access: 'Private',
                headers: { Authorization: 'Bearer <token>' }
            },
            {
                method: 'GET',
                path: '/api/auth/users',
                description: 'Lister tous les utilisateurs',
                access: 'Admin',
                headers: { Authorization: 'Bearer <token>' },
                query: { limit: 'number?', offset: 'number?' }
            },
            {
                method: 'DELETE',
                path: '/api/auth/users/:userId',
                description: 'Supprimer un utilisateur',
                access: 'Admin',
                headers: { Authorization: 'Bearer <token>' }
            }
        ];
        
        res.json({
            success: true,
            message: 'Routes d\'authentification disponibles',
            environment: 'development',
            totalRoutes: routes.length,
            routes: routes,
            notes: [
                'Les routes "Private" nécessitent un token JWT valide',
                'Les routes "Admin" nécessitent des droits administrateur',
                'Configurez ADMIN_EMAILS dans votre .env pour les droits admin',
                'Cette route /routes n\'est disponible qu\'en développement'
            ],
            timestamp: new Date().toISOString()
        });
    });
    
    /**
     * @route   GET /api/auth/test-token
     * @desc    Générer un token de test (développement seulement)
     * @access  Public (développement seulement)
     */
    router.get('/test-token', async (req, res) => {
        try {
            const User = require('../models/User');
            const { generateToken } = require('../middleware/auth');
            
            // Chercher le premier utilisateur en base pour générer un token de test
            const users = await User.findAll(1, 0);
            
            if (users.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Aucun utilisateur trouvé pour générer un token de test',
                    suggestion: 'Créez d\'abord un utilisateur via /api/auth/signup',
                    timestamp: new Date().toISOString()
                });
            }
            
            const testUser = users[0];
            const testToken = generateToken(testUser);
            
            res.json({
                success: true,
                message: 'Token de test généré (développement seulement)',
                warning: 'NE PAS UTILISER EN PRODUCTION',
                testToken: testToken,
                testUser: {
                    id: testUser.id,
                    email: testUser.email,
                    pseudo: testUser.pseudo
                },
                usage: 'Authorization: Bearer ' + testToken,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Erreur génération token de test',
                error: error.message,
                timestamp: new Date().toISOString()
            });
        }
    });
}

module.exports = router;