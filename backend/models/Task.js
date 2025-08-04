// models/Task.js - Modèle Task professionnel
const { query } = require('../config/database');

class Task {
    constructor(taskData) {
        this.user_id = taskData.user_id;
        this.title = taskData.title;
        this.description = taskData.description;
        this.status = taskData.status || 'pending';
        this.priority = taskData.priority || 'medium';
        this.due_date = taskData.due_date;
    }

    // ==========================================
    // MÉTHODES DE CRÉATION ET SAUVEGARDE
    // ==========================================

    /**
     * Sauvegarder une nouvelle tâche
     * @returns {Object} Tâche créée avec son ID
     */
    async save() {
        try {
            console.log('💾 Création nouvelle tâche pour utilisateur:', this.user_id);
            
            // Validation avant sauvegarde
            const validation = Task.validate({
                user_id: this.user_id,
                title: this.title,
                description: this.description,
                status: this.status,
                priority: this.priority,
                due_date: this.due_date
            });
            
            if (!validation.isValid) {
                throw new Error(`Données invalides: ${validation.errors.join(', ')}`);
            }

            // Insérer en base
            const sql = `
                INSERT INTO tasks (user_id, title, description, status, priority, due_date) 
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            
            const result = await query(sql, [
                this.user_id,
                this.title,
                this.description,
                this.status,
                this.priority,
                this.due_date
            ]);

            console.log('✅ Tâche créée avec ID:', result.insertId);

            // Retourner la tâche créée
            return {
                id: result.insertId,
                user_id: this.user_id,
                title: this.title,
                description: this.description,
                status: this.status,
                priority: this.priority,
                due_date: this.due_date,
                created_at: new Date()
            };

        } catch (error) {
            console.error('❌ Erreur création tâche:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES DE RECHERCHE
    // ==========================================

    /**
     * Récupérer toutes les tâches d'un utilisateur
     * @param {number} userId 
     * @param {Object} options - Options de filtrage et tri
     * @returns {Array} Liste des tâches
     */
    static async findByUserId(userId, options = {}) {
        try {
            console.log('🔍 Récupération tâches pour utilisateur:', userId);
            
            if (!userId || isNaN(userId)) {
                throw new Error('ID utilisateur invalide');
            }

            // Options par défaut
            const {
                status = null,
                priority = null,
                limit = 100,
                offset = 0,
                orderBy = 'created_at',
                orderDirection = 'DESC'
            } = options;

            // Construction de la requête
            let sql = `
                SELECT t.*, u.pseudo as user_pseudo 
                FROM tasks t 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE t.user_id = ?
            `;
            const params = [parseInt(userId)];

            // Filtres optionnels
            if (status) {
                sql += ' AND t.status = ?';
                params.push(status);
            }
            
            if (priority) {
                sql += ' AND t.priority = ?';
                params.push(priority);
            }

            // Tri et pagination
            sql += ` ORDER BY t.${orderBy} ${orderDirection} LIMIT ? OFFSET ?`;
            params.push(parseInt(limit), parseInt(offset));

            const results = await query(sql, params);
            console.log(`✅ ${results.length} tâche(s) récupérée(s)`);
            
            return results;
        } catch (error) {
            console.error('❌ Erreur récupération tâches par utilisateur:', error.message);
            throw error;
        }
    }

    /**
     * Récupérer une tâche par ID (avec vérification utilisateur)
     * @param {number} taskId 
     * @param {number} userId 
     * @returns {Object|null} Tâche trouvée ou null
     */
    static async findById(taskId, userId) {
        try {
            console.log('🔍 Recherche tâche ID:', taskId, 'pour utilisateur:', userId);
            
            if (!taskId || isNaN(taskId) || !userId || isNaN(userId)) {
                throw new Error('ID tâche ou utilisateur invalide');
            }

            const sql = `
                SELECT t.*, u.pseudo as user_pseudo 
                FROM tasks t 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE t.id = ? AND t.user_id = ?
            `;
            
            const results = await query(sql, [parseInt(taskId), parseInt(userId)]);
            
            if (results.length > 0) {
                console.log('✅ Tâche trouvée:', taskId);
                return results[0];
            } else {
                console.log('❌ Tâche non trouvée ou accès refusé');
                return null;
            }
        } catch (error) {
            console.error('❌ Erreur recherche tâche par ID:', error.message);
            throw error;
        }
    }

    /**
     * Récupérer toutes les tâches (admin)
     * @param {Object} options 
     * @returns {Array}
     */
    static async findAll(options = {}) {
        try {
            console.log('📋 Récupération toutes les tâches');
            
            const {
                limit = 100,
                offset = 0,
                orderBy = 'created_at',
                orderDirection = 'DESC'
            } = options;

            const sql = `
                SELECT t.*, u.pseudo as user_pseudo, u.email as user_email 
                FROM tasks t 
                LEFT JOIN users u ON t.user_id = u.id 
                ORDER BY t.${orderBy} ${orderDirection} 
                LIMIT ? OFFSET ?
            `;
            
            const results = await query(sql, [parseInt(limit), parseInt(offset)]);
            console.log(`✅ ${results.length} tâche(s) récupérée(s) (toutes)`);
            
            return results;
        } catch (error) {
            console.error('❌ Erreur récupération toutes les tâches:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES DE MISE À JOUR
    // ==========================================

    /**
     * Mettre à jour une tâche
     * @param {number} taskId 
     * @param {number} userId 
     * @param {Object} updateData 
     * @returns {boolean}
     */
    static async update(taskId, userId, updateData) {
        try {
            console.log('📝 Mise à jour tâche:', taskId, 'pour utilisateur:', userId);
            
            // Vérifier que la tâche existe et appartient à l'utilisateur
            const existingTask = await Task.findById(taskId, userId);
            if (!existingTask) {
                throw new Error('Tâche non trouvée ou accès refusé');
            }

            // Champs autorisés pour la mise à jour
            const allowedFields = ['title', 'description', 'status', 'priority', 'due_date'];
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

            // Gestion spéciale pour completed_at
            if (updateData.status === 'completed' && existingTask.status !== 'completed') {
                fields.push('completed_at = CURRENT_TIMESTAMP');
            } else if (updateData.status !== 'completed' && existingTask.status === 'completed') {
                fields.push('completed_at = NULL');
            }

            values.push(taskId, userId);
            const sql = `
                UPDATE tasks 
                SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP 
                WHERE id = ? AND user_id = ?
            `;

            const result = await query(sql, values);
            const updated = result.affectedRows > 0;
            
            console.log('📝 Tâche mise à jour:', updated);
            return updated;

        } catch (error) {
            console.error('❌ Erreur mise à jour tâche:', error.message);
            throw error;
        }
    }

    /**
     * Supprimer une tâche
     * @param {number} taskId 
     * @param {number} userId 
     * @returns {boolean}
     */
    static async delete(taskId, userId) {
        try {
            console.log('🗑️ Suppression tâche:', taskId, 'pour utilisateur:', userId);
            
            if (!taskId || isNaN(taskId) || !userId || isNaN(userId)) {
                throw new Error('ID tâche ou utilisateur invalide');
            }

            const sql = 'DELETE FROM tasks WHERE id = ? AND user_id = ?';
            const result = await query(sql, [parseInt(taskId), parseInt(userId)]);
            
            const deleted = result.affectedRows > 0;
            console.log('🗑️ Tâche supprimée:', deleted);
            
            return deleted;
        } catch (error) {
            console.error('❌ Erreur suppression tâche:', error.message);
            throw error;
        }
    }

    // ==========================================
    // MÉTHODES DE VALIDATION
    // ==========================================

    /**
     * Valider les données d'une tâche
     * @param {Object} taskData 
     * @returns {Object} Résultat de validation
     */
    static validate(taskData) {
        const errors = [];
        
        // Validation user_id
        if (!taskData.user_id) {
            errors.push('ID utilisateur requis');
        } else if (isNaN(taskData.user_id)) {
            errors.push('ID utilisateur invalide');
        }
        
        // Validation titre
        if (!taskData.title) {
            errors.push('Titre requis');
        } else if (taskData.title.length < 3) {
            errors.push('Titre trop court (minimum 3 caractères)');
        } else if (taskData.title.length > 200) {
            errors.push('Titre trop long (maximum 200 caractères)');
        }
        
        // Validation statut
        const validStatuses = ['pending', 'in_progress', 'completed', 'Block'];
        if (taskData.status && !validStatuses.includes(taskData.status)) {
            errors.push(`Statut invalide. Valeurs autorisées: ${validStatuses.join(', ')}`);
        }
        
        // Validation priorité
        const validPriorities = ['low', 'medium', 'high'];
        if (taskData.priority && !validPriorities.includes(taskData.priority)) {
            errors.push(`Priorité invalide. Valeurs autorisées: ${validPriorities.join(', ')}`);
        }
        
        // Validation date d'échéance
        if (taskData.due_date) {
            const dueDate = new Date(taskData.due_date);
            if (isNaN(dueDate.getTime())) {
                errors.push('Format de date d\'échéance invalide');
            }
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    // ==========================================
    // MÉTHODES UTILITAIRES ET STATISTIQUES
    // ==========================================

    /**
     * Compter les tâches d'un utilisateur par statut
     * @param {number} userId 
     * @returns {Object}
     */
    static async getStatsByUser(userId) {
        try {
            console.log('📊 Récupération statistiques pour utilisateur:', userId);
            
            const sql = `
                SELECT 
                    status,
                    COUNT(*) as count
                FROM tasks 
                WHERE user_id = ? 
                GROUP BY status
            `;
            
            const results = await query(sql, [parseInt(userId)]);
            
            // Formater les résultats
            const stats = {
                pending: 0,
                in_progress: 0,
                completed: 0,
                Block: 0,
                total: 0
            };
            
            results.forEach(row => {
                stats[row.status] = row.count;
                stats.total += row.count;
            });
            
            console.log('📊 Statistiques calculées:', stats);
            return stats;
            
        } catch (error) {
            console.error('❌ Erreur calcul statistiques:', error.message);
            throw error;
        }
    }

    /**
     * Rechercher des tâches par mots-clés
     * @param {number} userId 
     * @param {string} searchTerm 
     * @returns {Array}
     */
    static async search(userId, searchTerm) {
        try {
            console.log('🔍 Recherche tâches pour:', searchTerm);
            
            if (!searchTerm || searchTerm.trim().length < 2) {
                throw new Error('Terme de recherche trop court (minimum 2 caractères)');
            }
            
            const sql = `
                SELECT t.*, u.pseudo as user_pseudo 
                FROM tasks t 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE t.user_id = ? 
                AND (t.title LIKE ? OR t.description LIKE ?)
                ORDER BY t.created_at DESC
            `;
            
            const searchPattern = `%${searchTerm.trim()}%`;
            const results = await query(sql, [
                parseInt(userId), 
                searchPattern, 
                searchPattern
            ]);
            
            console.log(`✅ ${results.length} tâche(s) trouvée(s) pour "${searchTerm}"`);
            return results;
            
        } catch (error) {
            console.error('❌ Erreur recherche tâches:', error.message);
            throw error;
        }
    }

    /**
     * Récupérer les tâches en retard
     * @param {number} userId 
     * @returns {Array}
     */
    static async getOverdueTasks(userId) {
        try {
            console.log('⏰ Récupération tâches en retard pour utilisateur:', userId);
            
            const sql = `
                SELECT t.*, u.pseudo as user_pseudo 
                FROM tasks t 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE t.user_id = ? 
                AND t.due_date < CURDATE() 
                AND t.status != 'completed'
                ORDER BY t.due_date ASC
            `;
            
            const results = await query(sql, [parseInt(userId)]);
            console.log(`⏰ ${results.length} tâche(s) en retard trouvée(s)`);
            
            return results;
        } catch (error) {
            console.error('❌ Erreur récupération tâches en retard:', error.message);
            throw error;
        }
    }

    /**
     * Nettoyer et formater les données de tâche
     * @param {Object} taskData 
     * @returns {Object}
     */
    static sanitize(taskData) {
        return {
            user_id: taskData.user_id ? parseInt(taskData.user_id) : null,
            title: taskData.title ? taskData.title.trim() : null,
            description: taskData.description ? taskData.description.trim() : null,
            status: taskData.status || 'pending',
            priority: taskData.priority || 'medium',
            due_date: taskData.due_date || null
        };
    }

    /**
     * Compter le nombre total de tâches d'un utilisateur
     * @param {number} userId 
     * @returns {number}
     */
    static async countByUser(userId) {
        try {
            const sql = 'SELECT COUNT(*) as total FROM tasks WHERE user_id = ?';
            const results = await query(sql, [parseInt(userId)]);
            return results[0].total;
        } catch (error) {
            console.error('❌ Erreur comptage tâches utilisateur:', error.message);
            throw error;
        }
    }

    /**
     * Marquer une tâche comme terminée
     * @param {number} taskId 
     * @param {number} userId 
     * @returns {boolean}
     */
    static async markAsCompleted(taskId, userId) {
        try {
            console.log('✅ Marquage tâche terminée:', taskId);
            
            const sql = `
                UPDATE tasks 
                SET status = 'completed', 
                    completed_at = CURRENT_TIMESTAMP,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND user_id = ?
            `;
            
            const result = await query(sql, [parseInt(taskId), parseInt(userId)]);
            const updated = result.affectedRows > 0;
            
            console.log('✅ Tâche marquée comme terminée:', updated);
            return updated;
        } catch (error) {
            console.error('❌ Erreur marquage tâche terminée:', error.message);
            throw error;
        }
    }

    /**
     * Récupérer les tâches par priorité
     * @param {number} userId 
     * @param {string} priority 
     * @returns {Array}
     */
    static async findByPriority(userId, priority) {
        try {
            console.log(`🔍 Récupération tâches priorité ${priority} pour utilisateur:`, userId);
            
            const validPriorities = ['low', 'medium', 'high'];
            if (!validPriorities.includes(priority)) {
                throw new Error('Priorité invalide');
            }
            
            const sql = `
                SELECT t.*, u.pseudo as user_pseudo 
                FROM tasks t 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE t.user_id = ? AND t.priority = ?
                ORDER BY t.created_at DESC
            `;
            
            const results = await query(sql, [parseInt(userId), priority]);
            console.log(`✅ ${results.length} tâche(s) priorité ${priority} trouvée(s)`);
            
            return results;
        } catch (error) {
            console.error('❌ Erreur récupération tâches par priorité:', error.message);
            throw error;
        }
    }
}

module.exports = Task;