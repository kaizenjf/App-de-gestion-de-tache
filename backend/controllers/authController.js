// controllers/authController.js - Contrôleur d'authentification professionnel
const User = require('../models/User');
const { generateToken, createAuthResponse } = require('../middleware/auth');

// ==========================================
// CONTRÔLEURS D'AUTHENTIFICATION
// ==========================================

/**
 * Inscription d'un nouvel utilisateur
 * POST /api/auth/signup
 */
const signup = async (req, res) => {
    try {
        console.log('📝 Tentative d\'inscription pour:', req.body.email);
        
        // 1. Extraire et nettoyer les données
        const { email, password, pseudo, username } = req.body;
        const userData = User.sanitize({
            username: username || email,
            email: email,
            password: password,
            pseudo: pseudo
        });

        // 2. Validation des données
        if (!userData.email || !userData.password || !userData.pseudo) {
            console.log('❌ Données manquantes pour l\'inscription');
            return res.status(400).json({
                success: false,
                message: 'Email, mot de passe et pseudo sont requis',
                missingFields: {
                    email: !userData.email,
                    password: !userData.password,
                    pseudo: !userData.pseudo
                },
                timestamp: new Date().toISOString()
            });
        }

        // 3. Validation approfondie avec le modèle
        const validation = User.validate(userData);
        if (!validation.isValid) {
            console.log('❌ Données invalides:', validation.errors);
            return res.status(400).json({
                success: false,
                message: 'Données invalides',
                errors: validation.errors,
                timestamp: new Date().toISOString()
            });
        }

        // 4. Vérifier si l'email existe déjà
        const emailExists = await User.emailExists(userData.email);
        if (emailExists) {
            console.log('❌ Email déjà utilisé:', userData.email);
            return res.status(409).json({
                success: false,
                message: 'Un compte avec cet email existe déjà',
                error: 'EMAIL_ALREADY_EXISTS',
                timestamp: new Date().toISOString()
            });
        }

        // 5. Créer le nouvel utilisateur
        const newUser = new User(userData);
        const savedUser = await newUser.save();

        // 6. Générer le token JWT
        const token = generateToken(savedUser);

        // 7. Réponse de succès
        console.log('✅ Inscription réussie pour:', savedUser.email);
        
        res.status(201).json(createAuthResponse(savedUser, token));

    } catch (error) {
        console.error('🔥 Erreur lors de l\'inscription:', error);
        
        // Gestion des erreurs spécifiques
        if (error.message.includes('Duplicate entry')) {
            return res.status(409).json({
                success: false,
                message: 'Un compte avec ces informations existe déjà',
                error: 'DUPLICATE_ENTRY',
                timestamp: new Date().toISOString()
            });
        }

        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de l\'inscription',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Connexion d'un utilisateur existant
 * POST /api/auth/login
 */
const login = async (req, res) => {
    try {
        console.log('🔐 Tentative de connexion pour:', req.body.email);
        
        // 1. Extraire et nettoyer les données
        const { email, password } = req.body;
        
        if (!email || !password) {
            console.log('❌ Données de connexion manquantes');
            return res.status(400).json({
                success: false,
                message: 'Email et mot de passe sont requis',
                missingFields: {
                    email: !email,
                    password: !password
                },
                timestamp: new Date().toISOString()
            });
        }

        // 2. Nettoyer les données
        const cleanEmail = email.toLowerCase().trim();
        
        // 3. Validation format email
        if (!User.isValidEmail(cleanEmail)) {
            console.log('❌ Format email invalide:', cleanEmail);
            return res.status(400).json({
                success: false,
                message: 'Format d\'email invalide',
                error: 'INVALID_EMAIL_FORMAT',
                timestamp: new Date().toISOString()
            });
        }

        // 4. Authentifier l'utilisateur
        const user = await User.authenticate(cleanEmail, password);
        
        if (!user) {
            console.log('❌ Échec d\'authentification pour:', cleanEmail);
            return res.status(401).json({
                success: false,
                message: 'Email ou mot de passe incorrect',
                error: 'INVALID_CREDENTIALS',
                timestamp: new Date().toISOString()
            });
        }

        // 5. Générer le token JWT
        const token = generateToken(user);

        // 6. Réponse de succès
        console.log('✅ Connexion réussie pour:', user.email);
        
        res.status(200).json(createAuthResponse(user, token));

    } catch (error) {
        console.error('🔥 Erreur lors de la connexion:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la connexion',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Récupérer le profil de l'utilisateur connecté
 * GET /api/auth/profile
 * Middleware: authenticateToken
 */
const getProfile = async (req, res) => {
    try {
        console.log('👤 Récupération profil pour utilisateur:', req.user.id);
        
        // L'utilisateur est déjà disponible via le middleware authenticateToken
        const user = req.user;
        
        // Récupérer des informations supplémentaires si nécessaire
        const fullUser = await User.findById(user.id);
        
        if (!fullUser) {
            console.log('❌ Utilisateur non trouvé en base:', user.id);
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouvé',
                error: 'USER_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }

        console.log('✅ Profil récupéré pour:', fullUser.email);
        
        res.status(200).json({
            success: true,
            message: 'Profil récupéré avec succès',
            user: {
                id: fullUser.id,
                username: fullUser.username,
                email: fullUser.email,
                pseudo: fullUser.pseudo,
                created_at: fullUser.created_at
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur récupération profil:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération du profil',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Mettre à jour le profil de l'utilisateur connecté
 * PUT /api/auth/profile
 * Middleware: authenticateToken
 */
const updateProfile = async (req, res) => {
    try {
        console.log('📝 Mise à jour profil pour utilisateur:', req.user.id);
        
        const userId = req.user.id;
        const { username, email, pseudo } = req.body;
        
        // Préparer les données de mise à jour
        const updateData = {};
        if (username !== undefined) updateData.username = username.trim();
        if (email !== undefined) updateData.email = email.toLowerCase().trim();
        if (pseudo !== undefined) updateData.pseudo = pseudo.trim();
        
        // Vérifier qu'il y a des données à mettre à jour
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Aucune donnée à mettre à jour',
                timestamp: new Date().toISOString()
            });
        }
        
        // Validation des nouvelles données
        if (updateData.email && !User.isValidEmail(updateData.email)) {
            return res.status(400).json({
                success: false,
                message: 'Format d\'email invalide',
                error: 'INVALID_EMAIL_FORMAT',
                timestamp: new Date().toISOString()
            });
        }
        
        // Vérifier si le nouvel email existe déjà (si changé)
        if (updateData.email && updateData.email !== req.user.email) {
            const emailExists = await User.emailExists(updateData.email);
            if (emailExists) {
                return res.status(409).json({
                    success: false,
                    message: 'Un compte avec cet email existe déjà',
                    error: 'EMAIL_ALREADY_EXISTS',
                    timestamp: new Date().toISOString()
                });
            }
        }
        
        // Mettre à jour l'utilisateur
        const updated = await User.update(userId, updateData);
        
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'Aucune modification effectuée',
                timestamp: new Date().toISOString()
            });
        }
        
        // Récupérer l'utilisateur mis à jour
        const updatedUser = await User.findById(userId);
        
        console.log('✅ Profil mis à jour pour:', updatedUser.email);
        
        res.status(200).json({
            success: true,
            message: 'Profil mis à jour avec succès',
            user: {
                id: updatedUser.id,
                username: updatedUser.username,
                email: updatedUser.email,
                pseudo: updatedUser.pseudo,
                created_at: updatedUser.created_at
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur mise à jour profil:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la mise à jour du profil',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Changer le mot de passe de l'utilisateur connecté
 * PUT /api/auth/change-password
 * Middleware: authenticateToken
 */
const changePassword = async (req, res) => {
    try {
        console.log('🔒 Changement mot de passe pour utilisateur:', req.user.id);
        
        const { currentPassword, newPassword, confirmPassword } = req.body;
        
        // Validation des données
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Mot de passe actuel, nouveau mot de passe et confirmation requis',
                timestamp: new Date().toISOString()
            });
        }
        
        // Vérifier que les nouveaux mots de passe correspondent
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Les nouveaux mots de passe ne correspondent pas',
                error: 'PASSWORD_MISMATCH',
                timestamp: new Date().toISOString()
            });
        }
        
        // Validation du nouveau mot de passe
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Le nouveau mot de passe doit contenir au moins 6 caractères',
                error: 'PASSWORD_TOO_SHORT',
                timestamp: new Date().toISOString()
            });
        }
        
        // Récupérer l'utilisateur avec mot de passe pour vérification
        const userWithPassword = await User.findByEmail(req.user.email);
        if (!userWithPassword) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouvé',
                error: 'USER_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }
        
        // Vérifier le mot de passe actuel
        const isCurrentPasswordValid = await User.comparePassword(
            currentPassword, 
            userWithPassword.password
        );
        
        if (!isCurrentPasswordValid) {
            console.log('❌ Mot de passe actuel incorrect pour:', req.user.email);
            return res.status(401).json({
                success: false,
                message: 'Mot de passe actuel incorrect',
                error: 'CURRENT_PASSWORD_INVALID',
                timestamp: new Date().toISOString()
            });
        }
        
        // Hasher le nouveau mot de passe
        const bcrypt = require('bcryptjs');
        const saltRounds = 12;
        const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);
        
        // Mettre à jour le mot de passe en base
        const { query } = require('../config/database');
        await query(
            'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [hashedNewPassword, req.user.id]
        );
        
        console.log('✅ Mot de passe changé pour:', req.user.email);
        
        res.status(200).json({
            success: true,
            message: 'Mot de passe changé avec succès',
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur changement mot de passe:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors du changement de mot de passe',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Déconnexion de l'utilisateur (côté serveur)
 * POST /api/auth/logout
 * Middleware: authenticateToken
 */
const logout = async (req, res) => {
    try {
        console.log('🚪 Déconnexion pour utilisateur:', req.user.email);
        
        // Note: Avec JWT, la déconnexion est principalement côté client
        // Le token reste valide jusqu'à expiration
        // Pour une déconnexion complète côté serveur, il faudrait implémenter
        // une blacklist de tokens ou réduire la durée de vie des tokens
        
        res.status(200).json({
            success: true,
            message: 'Déconnexion réussie',
            instructions: 'Supprimez le token côté client',
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur déconnexion:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la déconnexion',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Vérifier la validité d'un token
 * GET /api/auth/verify
 * Middleware: authenticateToken
 */
const verifyToken = async (req, res) => {
    try {
        console.log('🔍 Vérification token pour utilisateur:', req.user.id);
        
        // Si on arrive ici, c'est que le token est valide (grâce au middleware)
        res.status(200).json({
            success: true,
            message: 'Token valide',
            user: {
                id: req.user.id,
                username: req.user.username,
                email: req.user.email,
                pseudo: req.user.pseudo
            },
            tokenData: {
                expiresIn: req.tokenData.exp,
                issuedAt: req.tokenData.iat
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur vérification token:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la vérification du token',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Rafraîchir un token (générer un nouveau token)
 * POST /api/auth/refresh
 * Middleware: authenticateToken
 */
const refreshToken = async (req, res) => {
    try {
        console.log('🔄 Rafraîchissement token pour utilisateur:', req.user.id);
        
        // Générer un nouveau token avec les données actuelles de l'utilisateur
        const freshUser = await User.findById(req.user.id);
        
        if (!freshUser) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouvé',
                error: 'USER_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }
        
        const newToken = generateToken(freshUser);
        
        console.log('✅ Token rafraîchi pour:', freshUser.email);
        
        res.status(200).json({
            success: true,
            message: 'Token rafraîchi avec succès',
            token: newToken,
            user: {
                id: freshUser.id,
                username: freshUser.username,
                email: freshUser.email,
                pseudo: freshUser.pseudo
            },
            expiresIn: process.env.JWT_EXPIRE || '7d',
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur rafraîchissement token:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors du rafraîchissement du token',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

// ==========================================
// CONTRÔLEURS ADMINISTRATEUR
// ==========================================

/**
 * Lister tous les utilisateurs (admin seulement)
 * GET /api/auth/users
 * Middleware: authenticateToken + requireAdmin
 */
const getAllUsers = async (req, res) => {
    try {
        console.log('👑 Liste utilisateurs demandée par admin:', req.user.email);
        
        const { limit = 50, offset = 0 } = req.query;
        
        const users = await User.findAll(parseInt(limit), parseInt(offset));
        const totalUsers = await User.count();
        
        console.log(`✅ ${users.length} utilisateur(s) récupéré(s) sur ${totalUsers}`);
        
        res.status(200).json({
            success: true,
            message: `${users.length} utilisateur(s) récupéré(s)`,
            users: users,
            pagination: {
                total: totalUsers,
                limit: parseInt(limit),
                offset: parseInt(offset),
                hasMore: (parseInt(offset) + users.length) < totalUsers
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('🔥 Erreur récupération liste utilisateurs:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération des utilisateurs',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Supprimer un utilisateur (admin seulement)
 * DELETE /api/auth/users/:userId
 * Middleware: authenticateToken + requireAdmin
 */
const deleteUser = async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const adminId = req.user.id;
        
        console.log(`🗑️ Suppression utilisateur ${userId} par admin:`, req.user.email);
        
        // Empêcher l'admin de se supprimer lui-même
        if (userId === adminId) {
            return res.status(400).json({
                success: false,
                message: 'Vous ne pouvez pas supprimer votre propre compte',
                error: 'SELF_DELETE_FORBIDDEN',
                timestamp: new Date().toISOString()
            });
        }
        
        // Vérifier que l'utilisateur existe
        const userToDelete = await User.findById(userId);
        if (!userToDelete) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouvé',
                error: 'USER_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }
        
        // Supprimer l'utilisateur
        const deleted = await User.delete(userId);
        
        if (deleted) {
            console.log(`✅ Utilisateur ${userId} supprimé par admin`);
            res.status(200).json({
                success: true,
                message: 'Utilisateur supprimé avec succès',
                deletedUser: {
                    id: userToDelete.id,
                    email: userToDelete.email,
                    pseudo: userToDelete.pseudo
                },
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Impossible de supprimer cet utilisateur',
                timestamp: new Date().toISOString()
            });
        }

    } catch (error) {
        console.error('🔥 Erreur suppression utilisateur:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la suppression de l\'utilisateur',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

module.exports = {
    // Authentification de base
    signup,
    login,
    logout,
    
    // Gestion du profil
    getProfile,
    updateProfile,
    changePassword,
    
    // Gestion des tokens
    verifyToken,
    refreshToken,
    
    // Administration
    getAllUsers,
    deleteUser
};