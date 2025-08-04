// models/User.js - Modèle User professionnel
const { query } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
    constructor(userData) {
        this.username = userData.username;
        this.email = userData.email;
        this.password = userData.password;
        this.pseudo = userData.pseudo;
    }

    // ==========================================
    // MÉTHODES DE CRÉATION ET SAUVEGARDE
    // ==========================================

    /**
     * Sauvegarder un nouvel utilisateur
     * @returns {Object} Utilisateur créé avec son ID
     */
    async save() {
        try {
            console.log('💾 Création nouvel utilisateur:', this.email);
            
            // Validation avant sauvegarde
            const validation = User.validate({
                username: this.username,
                email: this.email,
                password: this.password,
                pseudo: this.pseudo
            });
            
            if (!validation.isValid) {
                throw new Error(`Données invalides: ${validation.errors.join(', ')}`);
            }

            // Vérifier si l'email existe déjà
            const emailExists = await User.emailExists(this.email);
            if (emailExists) {
                throw new Error('Un compte avec cet email existe déjà');
            }

            // Hasher le mot de passe
            const saltRounds = 12; // Plus sécurisé que 10
            const hashedPassword = await bcrypt.hash(this.password, saltRounds);
            console.log('🔒 Mot de passe hashé avec succès');

            // Insérer en base
            const sql = `
                INSERT INTO users (username, email, password, pseudo) 
                VALUES (?, ?, ?, ?)
            `;
            
            const result = await query(sql, [
                this.username || this.email, // username par défaut = email
                this.email, 
                hashedPassword, 
                this.pseudo
            ]);

            console.log('✅ Utilisateur créé avec ID:', result.insertId);

            // Retourner l'utilisateur créé (sans mot de passe)
            return {
                id: result.insertId,
                username: this.username || this.email,
                email: this.email,
                pseudo: this.pseudo,
                created_at: new Date()
            };

        } catch (error) {
            console.error('❌ Erreur création utilisateur:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES DE RECHERCHE
    // ==========================================

    /**
     * Trouver un utilisateur par email
     * @param {string} email 
     * @returns {Object|null} Utilisateur trouvé ou null
     */
    static async findByEmail(email) {
        try {
            console.log('🔍 Recherche utilisateur par email:', email);
            
            if (!email) {
                throw new Error('Email requis pour la recherche');
            }

            const sql = 'SELECT * FROM users WHERE email = ?';
            const results = await query(sql, [email.toLowerCase().trim()]);
            
            if (results.length > 0) {
                console.log('✅ Utilisateur trouvé:', results[0].id);
                return results[0];
            } else {
                console.log('❌ Aucun utilisateur trouvé avec cet email');
                return null;
            }
        } catch (error) {
            console.error('❌ Erreur recherche par email:', error.message);
            throw error;
        }
    }

    /**
     * Trouver un utilisateur par ID (sans mot de passe)
     * @param {number} id 
     * @returns {Object|null} Utilisateur trouvé ou null
     */
    static async findById(id) {
        try {
            console.log('🔍 Recherche utilisateur par ID:', id);
            
            if (!id || isNaN(id)) {
                throw new Error('ID utilisateur invalide');
            }

            const sql = 'SELECT id, username, email, pseudo FROM users WHERE id = ?';
            const results = await query(sql, [parseInt(id)]);
            
            if (results.length > 0) {
                console.log('✅ Utilisateur trouvé par ID:', id);
                return results[0];
            } else {
                console.log('❌ Aucun utilisateur trouvé avec cet ID');
                return null;
            }
        } catch (error) {
            console.error('❌ Erreur recherche par ID:', error.message);
            throw error;
        }
    }

    /**
     * Lister tous les utilisateurs (admin)
     * @param {number} limit 
     * @param {number} offset 
     * @returns {Array} Liste des utilisateurs
     */
    static async findAll(limit = 50, offset = 0) {
        try {
            console.log(`📋 Récupération liste utilisateurs (${limit} max)`);
            
            const sql = `
                SELECT id, username, email, pseudo 
                FROM users 
                ORDER BY id DESC 
                LIMIT ? OFFSET ?
            `;
            
            const results = await query(sql, [parseInt(limit), parseInt(offset)]);
            console.log(`✅ ${results.length} utilisateur(s) récupéré(s)`);
            
            return results;
        } catch (error) {
            console.error('❌ Erreur récupération liste utilisateurs:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES DE VALIDATION
    // ==========================================

    /**
     * Valider les données d'un utilisateur
     * @param {Object} userData 
     * @returns {Object} Résultat de validation
     */
    static validate(userData) {
        const errors = [];
        
        // Validation email
        if (!userData.email) {
            errors.push('Email requis');
        } else if (!User.isValidEmail(userData.email)) {
            errors.push('Format email invalide');
        }
        
        // Validation mot de passe
        if (!userData.password) {
            errors.push('Mot de passe requis');
        } else if (userData.password.length < 6) {
            errors.push('Mot de passe trop court (minimum 6 caractères)');
        }
        
        // Validation pseudo
        if (!userData.pseudo) {
            errors.push('Pseudo requis');
        } else if (userData.pseudo.length < 2) {
            errors.push('Pseudo trop court (minimum 2 caractères)');
        } else if (userData.pseudo.length > 50) {
            errors.push('Pseudo trop long (maximum 50 caractères)');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Vérifier si un email est valide
     * @param {string} email 
     * @returns {boolean}
     */
    static isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * Vérifier si un email existe déjà
     * @param {string} email 
     * @returns {boolean}
     */
    static async emailExists(email) {
        try {
            if (!email) return false;
            
            const sql = 'SELECT id FROM users WHERE email = ?';
            const results = await query(sql, [email.toLowerCase().trim()]);
            
            const exists = results.length > 0;
            console.log(`🔍 Email ${email} existe:`, exists);
            
            return exists;
        } catch (error) {
            console.error('❌ Erreur vérification email:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES D'AUTHENTIFICATION
    // ==========================================

    /**
     * Comparer un mot de passe avec son hash
     * @param {string} plainPassword 
     * @param {string} hashedPassword 
     * @returns {boolean}
     */
    static async comparePassword(plainPassword, hashedPassword) {
        try {
            console.log('🔒 Vérification mot de passe...');
            
            if (!plainPassword || !hashedPassword) {
                throw new Error('Mot de passe ou hash manquant');
            }
            
            const isMatch = await bcrypt.compare(plainPassword, hashedPassword);
            console.log('🔒 Mot de passe valide:', isMatch);
            
            return isMatch;
        } catch (error) {
            console.error('❌ Erreur comparaison mot de passe:', error.message);
            throw error;
        }
    }

    /**
     * Authentifier un utilisateur
     * @param {string} email 
     * @param {string} password 
     * @returns {Object|null} Utilisateur authentifié ou null
     */
    static async authenticate(email, password) {
        try {
            console.log('🔐 Tentative d\'authentification pour:', email);
            
            // Validation des paramètres
            if (!email || !password) {
                throw new Error('Email et mot de passe requis');
            }
            
            // Trouver l'utilisateur
            const user = await User.findByEmail(email);
            if (!user) {
                console.log('❌ Utilisateur non trouvé');
                return null;
            }
            
            // Vérifier le mot de passe
            const isPasswordValid = await User.comparePassword(password, user.password);
            if (!isPasswordValid) {
                console.log('❌ Mot de passe incorrect');
                return null;
            }
            
            console.log('✅ Authentification réussie pour:', email);
            
            // Retourner l'utilisateur sans le mot de passe
            const { password: _, ...userWithoutPassword } = user;
            return userWithoutPassword;
            
        } catch (error) {
            console.error('❌ Erreur authentification:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES DE MISE À JOUR
    // ==========================================

    /**
     * Mettre à jour un utilisateur
     * @param {number} userId 
     * @param {Object} updateData 
     * @returns {boolean}
     */
    static async update(userId, updateData) {
        try {
            console.log('📝 Mise à jour utilisateur:', userId);
            
            const allowedFields = ['username', 'email', 'pseudo'];
            const fields = [];
            const values = [];
            
            // Construire la requête dynamiquement
            Object.keys(updateData).forEach(key => {
                if (allowedFields.includes(key) && updateData[key] !== undefined) {
                    fields.push(`${key} = ?`);
                    values.push(updateData[key]);
                }
            });
            
            if (fields.length === 0) {
                throw new Error('Aucune donnée valide à mettre à jour');
            }
            
            values.push(userId);
            const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
            
            const result = await query(sql, values);
            const updated = result.affectedRows > 0;
            
            console.log('📝 Utilisateur mis à jour:', updated);
            return updated;
            
        } catch (error) {
            console.error('❌ Erreur mise à jour utilisateur:', error.message);
            throw error;
        }
    }

    /**
     * Supprimer un utilisateur
     * @param {number} userId 
     * @returns {boolean}
     */
    static async delete(userId) {
        try {
            console.log('🗑️ Suppression utilisateur:', userId);
            
            if (!userId || isNaN(userId)) {
                throw new Error('ID utilisateur invalide');
            }
            
            const sql = 'DELETE FROM users WHERE id = ?';
            const result = await query(sql, [parseInt(userId)]);
            
            const deleted = result.affectedRows > 0;
            console.log('🗑️ Utilisateur supprimé:', deleted);
            
            return deleted;
        } catch (error) {
            console.error('❌ Erreur suppression utilisateur:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES UTILITAIRES
    // ==========================================

    /**
     * Compter le nombre total d'utilisateurs
     * @returns {number}
     */
    static async count() {
        try {
            const sql = 'SELECT COUNT(*) as total FROM users';
            const results = await query(sql);
            return results[0].total;
        } catch (error) {
            console.error('❌ Erreur comptage utilisateurs:', error.message);
            throw error;
        }
    }

    /**
     * Nettoyer et formater les données utilisateur
     * @param {Object} userData 
     * @returns {Object}
     */
    static sanitize(userData) {
        return {
            username: userData.username ? userData.username.trim() : null,
            email: userData.email ? userData.email.toLowerCase().trim() : null,
            pseudo: userData.pseudo ? userData.pseudo.trim() : null,
            password: userData.password // Ne pas modifier le mot de passe ici
        };
    }
}

module.exports = User;