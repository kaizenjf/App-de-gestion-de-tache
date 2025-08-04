// middleware/auth.js - Middleware d'authentification JWT professionnel
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ==========================================
// FONCTIONS UTILITAIRES JWT
// ==========================================

/**
 * Générer un token JWT pour un utilisateur
 * @param {Object} user - Données utilisateur
 * @returns {string} Token JWT
 */
const generateToken = (user) => {
    try {
        console.log('🎫 Génération token pour utilisateur:', user.id);
        
        if (!user || !user.id) {
            throw new Error('Données utilisateur invalides pour la génération du token');
        }

        // Payload du token (données publiques uniquement)
        const payload = {
            userId: user.id,
            email: user.email,
            pseudo: user.pseudo,
            iat: Math.floor(Date.now() / 1000) // Timestamp de création
        };

        // Options du token
        const options = {
            expiresIn: process.env.JWT_EXPIRE || '7d',
            issuer: 'task-manager-api',
            audience: 'task-manager-frontend'
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, options);
        console.log('✅ Token généré avec succès');
        
        return token;
    } catch (error) {
        console.error('❌ Erreur génération token:', error.message);
        throw new Error('Erreur lors de la génération du token');
    }
};

/**
 * Vérifier et décoder un token JWT
 * @param {string} token - Token à vérifier
 * @returns {Object} Payload décodé
 */
const verifyToken = (token) => {
    try {
        console.log('🔍 Vérification token...');
        
        if (!token) {
            throw new Error('Token manquant');
        }

        const options = {
            issuer: 'task-manager-api',
            audience: 'task-manager-frontend'
        };

        const decoded = jwt.verify(token, process.env.JWT_SECRET, options);
        console.log('✅ Token valide pour utilisateur:', decoded.userId);
        
        return decoded;
    } catch (error) {
        console.error('❌ Erreur vérification token:', error.message);
        
        // Types d'erreurs JWT spécifiques
        if (error.name === 'TokenExpiredError') {
            throw new Error('Token expiré');
        } else if (error.name === 'JsonWebTokenError') {
            throw new Error('Token invalide');
        } else if (error.name === 'NotBeforeError') {
            throw new Error('Token pas encore valide');
        } else {
            throw new Error('Erreur de vérification du token');
        }
    }
};

// ==========================================
// MIDDLEWARES D'AUTHENTIFICATION
// ==========================================

/**
 * Middleware principal d'authentification
 * Vérifie la présence et la validité du token JWT
 */
const authenticateToken = async (req, res, next) => {
    try {
        console.log(`🔐 Authentification requise pour: ${req.method} ${req.path}`);
        
        // 1. Extraire le token de l'en-tête Authorization
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.startsWith('Bearer ') 
            ? authHeader.slice(7) // Retirer "Bearer "
            : null;

        if (!token) {
            console.log('❌ Token manquant dans la requête');
            return res.status(401).json({
                success: false,
                message: 'Token d\'authentification manquant',
                error: 'MISSING_TOKEN',
                timestamp: new Date().toISOString()
            });
        }

        // 2. Vérifier et décoder le token
        let decoded;
        try {
            decoded = verifyToken(token);
        } catch (error) {
            console.log('❌ Token invalide:', error.message);
            return res.status(403).json({
                success: false,
                message: error.message,
                error: 'INVALID_TOKEN',
                timestamp: new Date().toISOString()
            });
        }

        // 3. Vérifier que l'utilisateur existe encore en base
        const user = await User.findById(decoded.userId);
        if (!user) {
            console.log('❌ Utilisateur du token non trouvé en base:', decoded.userId);
            return res.status(403).json({
                success: false,
                message: 'Utilisateur non trouvé. Token invalide.',
                error: 'USER_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }

        // 4. Ajouter les informations utilisateur à la requête
        req.user = user;
        req.token = token;
        req.tokenData = decoded;

        console.log('✅ Authentification réussie pour:', user.email);
        next();

    } catch (error) {
        console.error('🔥 Erreur middleware authentification:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la vérification de l\'authentification',
            error: 'AUTH_SERVER_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Middleware d'authentification optionnelle
 * Ajoute les infos utilisateur si token présent, mais n'échoue pas si absent
 */
const optionalAuth = async (req, res, next) => {
    try {
        console.log(`🔓 Authentification optionnelle pour: ${req.method} ${req.path}`);
        
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.startsWith('Bearer ') 
            ? authHeader.slice(7) 
            : null;

        if (!token) {
            console.log('ℹ️ Pas de token fourni (optionnel)');
            req.user = null;
            req.token = null;
            req.tokenData = null;
            return next();
        }

        try {
            const decoded = verifyToken(token);
            const user = await User.findById(decoded.userId);
            
            if (user) {
                req.user = user;
                req.token = token;
                req.tokenData = decoded;
                console.log('✅ Authentification optionnelle réussie pour:', user.email);
            } else {
                console.log('⚠️ Utilisateur du token non trouvé (optionnel)');
                req.user = null;
                req.token = null;
                req.tokenData = null;
            }
        } catch (error) {
            console.log('⚠️ Token invalide en mode optionnel:', error.message);
            req.user = null;
            req.token = null;
            req.tokenData = null;
        }

        next();

    } catch (error) {
        console.error('🔥 Erreur middleware authentification optionnelle:', error);
        // En mode optionnel, on continue même en cas d'erreur
        req.user = null;
        req.token = null;
        req.tokenData = null;
        next();
    }
};

/**
 * Middleware pour vérifier les permissions administrateur
 */
const requireAdmin = (req, res, next) => {
    try {
        console.log('👑 Vérification permissions administrateur');
        
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentification requise pour cette action',
                error: 'AUTH_REQUIRED',
                timestamp: new Date().toISOString()
            });
        }

        // Note: Ajoutez un champ "role" dans votre table users si besoin
        // Pour l'instant, on peut considérer que certains emails sont admin
        const adminEmails = (process.env.ADMIN_EMAILS || '').split(',');
        const isAdmin = adminEmails.includes(req.user.email);

        if (!isAdmin) {
            console.log('❌ Accès admin refusé pour:', req.user.email);
            return res.status(403).json({
                success: false,
                message: 'Droits administrateur requis pour cette action',
                error: 'ADMIN_REQUIRED',
                timestamp: new Date().toISOString()
            });
        }

        console.log('✅ Accès admin autorisé pour:', req.user.email);
        next();

    } catch (error) {
        console.error('🔥 Erreur middleware admin:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la vérification des permissions',
            error: 'ADMIN_CHECK_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Middleware pour vérifier que l'utilisateur accède à ses propres ressources
 * @param {string} paramName - Nom du paramètre contenant l'ID utilisateur
 */
const requireSelfOrAdmin = (paramName = 'userId') => {
    return (req, res, next) => {
        try {
            console.log('🔒 Vérification accès ressource utilisateur');
            
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentification requise',
                    error: 'AUTH_REQUIRED',
                    timestamp: new Date().toISOString()
                });
            }

            const requestedUserId = parseInt(req.params[paramName]);
            const currentUserId = req.user.id;

            // Vérifier si c'est l'utilisateur lui-même
            if (requestedUserId === currentUserId) {
                console.log('✅ Accès autorisé : ressource propre à l\'utilisateur');
                return next();
            }

            // Vérifier si c'est un admin (optionnel)
            const adminEmails = (process.env.ADMIN_EMAILS || '').split(',');
            const isAdmin = adminEmails.includes(req.user.email);
            
            if (isAdmin) {
                console.log('✅ Accès autorisé : droits administrateur');
                return next();
            }

            console.log('❌ Accès refusé : ressource d\'un autre utilisateur');
            res.status(403).json({
                success: false,
                message: 'Accès refusé à cette ressource',
                error: 'ACCESS_DENIED',
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('🔥 Erreur middleware self or admin:', error);
            res.status(500).json({
                success: false,
                message: 'Erreur serveur lors de la vérification des permissions',
                error: 'PERMISSION_CHECK_ERROR',
                timestamp: new Date().toISOString()
            });
        }
    };
};

// ==========================================
// UTILITAIRES D'AUTHENTIFICATION
// ==========================================

/**
 * Extraire le token d'une requête
 * @param {Object} req - Objet requête Express
 * @returns {string|null} Token extrait ou null
 */
const extractToken = (req) => {
    // 1. Vérifier l'en-tête Authorization (préféré)
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7);
    }

    // 2. Vérifier les cookies (optionnel)
    if (req.cookies && req.cookies.token) {
        return req.cookies.token;
    }

    // 3. Vérifier les paramètres de requête (moins sécurisé, déconseillé)
    if (req.query && req.query.token) {
        return req.query.token;
    }

    return null;
};

/**
 * Créer une réponse d'authentification réussie
 * @param {Object} user - Données utilisateur
 * @param {string} token - Token JWT
 * @returns {Object} Réponse formatée
 */
const createAuthResponse = (user, token) => {
    return {
        success: true,
        message: 'Authentification réussie',
        token: token,
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
            pseudo: user.pseudo
        },
        expiresIn: process.env.JWT_EXPIRE || '7d',
        timestamp: new Date().toISOString()
    };
};

/**
 * Middleware pour logger les tentatives d'authentification
 */
const logAuthAttempts = (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
        const isAuthRoute = req.path.includes('/auth/');
        const statusCode = res.statusCode;
        
        if (isAuthRoute) {
            console.log(`📝 Tentative auth: ${req.method} ${req.path} - Status: ${statusCode}`);
            if (req.body && req.body.email) {
                console.log(`📝 Email: ${req.body.email}`);
            }
        }
        
        originalSend.call(this, data);
    };
    
    next();
};

// ==========================================
// VALIDATION DE CONFIGURATION
// ==========================================

/**
 * Vérifier que la configuration JWT est correcte
 */
const validateJWTConfig = () => {
    if (!process.env.JWT_SECRET) {
        console.error('❌ ERREUR: JWT_SECRET manquant dans les variables d\'environnement');
        process.exit(1);
    }
    
    if (process.env.JWT_SECRET.length < 32) {
        console.warn('⚠️ ATTENTION: JWT_SECRET trop court, utilisez au moins 32 caractères');
    }
    
    console.log('✅ Configuration JWT valide');
};

module.exports = {
    // Middlewares principaux
    authenticateToken,
    optionalAuth,
    requireAdmin,
    requireSelfOrAdmin,
    
    // Utilitaires JWT
    generateToken,
    verifyToken,
    extractToken,
    createAuthResponse,
    
    // Middlewares utilitaires
    logAuthAttempts,
    
    // Configuration
    validateJWTConfig
};