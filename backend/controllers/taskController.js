// controllers/taskController.js - Contrôleur complet de gestion des tâches
const Task = require('../models/Task');

// ==========================================
// CONTRÔLEURS PRINCIPAUX (CRUD)
// ==========================================

/**
 * Récupérer toutes les tâches de l'utilisateur connecté
 * GET /api/tasks
 * Middleware: authenticateToken
 */
const getTasks = async (req, res) => {
    try {
        console.log('📋 Récupération tâches pour utilisateur:', req.user.id);
        
        // Paramètres de filtrage optionnels
        const { 
            status, 
            priority, 
            search,
            limit = 50, 
            offset = 0,
            orderBy = 'created_at',
            orderDirection = 'DESC'
        } = req.query;

        // Options de recherche
        const options = {
            status: status || null,
            priority: priority || null,
            limit: parseInt(limit),
            offset: parseInt(offset),
            orderBy: orderBy,
            orderDirection: orderDirection
        };

        let tasks;

        // Recherche par mots-clés si paramètre fourni
        if (search && search.trim()) {
            tasks = await Task.search(req.user.id, search.trim());
        } else {
            tasks = await Task.findByUserId(req.user.id, options);
        }

        // Statistiques des tâches
        const stats = await Task.getStatsByUser(req.user.id);

        console.log(`✅ ${tasks.length} tâche(s) récupérée(s)`);

        res.status(200).json({
            success: true,
            message: `${tasks.length} tâche(s) récupérée(s)`,
            tasks: tasks,
            stats: stats,
            filters: {
                status: status || 'all',
                priority: priority || 'all',
                search: search || null
            },
            pagination: {
                limit: parseInt(limit),
                offset: parseInt(offset),
                total: tasks.length
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur récupération tâches:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération des tâches',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Créer une nouvelle tâche
 * POST /api/tasks
 * Middleware: authenticateToken
 */
const createTask = async (req, res) => {
    try {
        console.log('💾 Création nouvelle tâche pour utilisateur:', req.user.id);
        console.log('📦 Données reçues:', req.body);
        
        const { title, description, status, priority, due_date } = req.body;

        // Validation des données requises
        if (!title || title.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Le titre de la tâche est requis',
                error: 'MISSING_TITLE',
                timestamp: new Date().toISOString()
            });
        }

        // Préparer les données de la tâche
        const taskData = Task.sanitize({
            user_id: req.user.id, // Automatiquement depuis le JWT
            title: title.trim(),
            description: description ? description.trim() : null,
            status: status || 'pending',
            priority: priority || 'medium',
            due_date: due_date || null
        });

        // Validation avec le modèle
        const validation = Task.validate(taskData);
        if (!validation.isValid) {
            console.log('❌ Données invalides:', validation.errors);
            return res.status(400).json({
                success: false,
                message: 'Données de tâche invalides',
                errors: validation.errors,
                timestamp: new Date().toISOString()
            });
        }

        // Créer la tâche
        const newTask = new Task(taskData);
        const savedTask = await newTask.save();

        console.log('✅ Tâche créée avec succès, ID:', savedTask.id);

        res.status(201).json({
            success: true,
            message: 'Tâche créée avec succès',
            task: savedTask,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur création tâche:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la création de la tâche',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Récupérer une tâche spécifique
 * GET /api/tasks/:id
 * Middleware: authenticateToken
 */
const getTask = async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.user.id;

        console.log(`🔍 Récupération tâche ${taskId} pour utilisateur ${userId}`);

        if (!taskId || isNaN(taskId)) {
            return res.status(400).json({
                success: false,
                message: 'ID de tâche invalide',
                error: 'INVALID_TASK_ID',
                timestamp: new Date().toISOString()
            });
        }

        const task = await Task.findById(taskId, userId);

        if (!task) {
            console.log(`❌ Tâche ${taskId} non trouvée ou accès refusé`);
            return res.status(404).json({
                success: false,
                message: 'Tâche non trouvée ou accès refusé',
                error: 'TASK_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }

        console.log(`✅ Tâche ${taskId} récupérée`);

        res.status(200).json({
            success: true,
            message: 'Tâche récupérée avec succès',
            task: task,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur récupération tâche:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération de la tâche',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Mettre à jour une tâche
 * PUT /api/tasks/:id
 * Middleware: authenticateToken
 */
const updateTask = async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.user.id;

        console.log(`📝 Mise à jour tâche ${taskId} pour utilisateur ${userId}`);
        console.log('📦 Données reçues:', req.body);

        if (!taskId || isNaN(taskId)) {
            return res.status(400).json({
                success: false,
                message: 'ID de tâche invalide',
                error: 'INVALID_TASK_ID',
                timestamp: new Date().toISOString()
            });
        }

        // Vérifier que la tâche existe et appartient à l'utilisateur
        const existingTask = await Task.findById(taskId, userId);
        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: 'Tâche non trouvée ou accès refusé',
                error: 'TASK_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }

        const { title, description, status, priority, due_date } = req.body;

        // Préparer les données de mise à jour
        const updateData = {};
        if (title !== undefined) updateData.title = title.trim();
        if (description !== undefined) updateData.description = description ? description.trim() : null;
        if (status !== undefined) updateData.status = status;
        if (priority !== undefined) updateData.priority = priority;
        if (due_date !== undefined) updateData.due_date = due_date;

        // Vérifier qu'il y a des données à mettre à jour
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Aucune donnée à mettre à jour',
                timestamp: new Date().toISOString()
            });
        }

        // Validation des nouvelles données
        if (updateData.title && updateData.title.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Le titre ne peut pas être vide',
                error: 'EMPTY_TITLE',
                timestamp: new Date().toISOString()
            });
        }

        // Mettre à jour la tâche
        const updated = await Task.update(taskId, userId, updateData);

        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'Aucune modification effectuée',
                timestamp: new Date().toISOString()
            });
        }

        // Récupérer la tâche mise à jour
        const updatedTask = await Task.findById(taskId, userId);

        console.log(`✅ Tâche ${taskId} mise à jour avec succès`);

        res.status(200).json({
            success: true,
            message: 'Tâche mise à jour avec succès',
            task: updatedTask,
            changes: Object.keys(updateData),
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur mise à jour tâche:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la mise à jour de la tâche',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Supprimer une tâche
 * DELETE /api/tasks/:id
 * Middleware: authenticateToken
 */
const deleteTask = async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.user.id;

        console.log(`🗑️ Suppression tâche ${taskId} pour utilisateur ${userId}`);

        if (!taskId || isNaN(taskId)) {
            return res.status(400).json({
                success: false,
                message: 'ID de tâche invalide',
                error: 'INVALID_TASK_ID',
                timestamp: new Date().toISOString()
            });
        }

        // Vérifier que la tâche existe et appartient à l'utilisateur
        const existingTask = await Task.findById(taskId, userId);
        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: 'Tâche non trouvée ou accès refusé',
                error: 'TASK_NOT_FOUND',
                timestamp: new Date().toISOString()
            });
        }

        // Supprimer la tâche
        const deleted = await Task.delete(taskId, userId);

        if (deleted) {
            console.log(`✅ Tâche ${taskId} supprimée avec succès`);
            
            res.status(200).json({
                success: true,
                message: 'Tâche supprimée avec succès',
                deletedTask: {
                    id: existingTask.id,
                    title: existingTask.title,
                    status: existingTask.status
                },
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Impossible de supprimer cette tâche',
                timestamp: new Date().toISOString()
            });
        }

    } catch (error) {
        console.error('❌ Erreur suppression tâche:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la suppression de la tâche',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

// ==========================================
// CONTRÔLEURS SPÉCIALISÉS
// ==========================================

/**
 * Marquer une tâche comme terminée
 * PATCH /api/tasks/:id/complete
 * Middleware: authenticateToken
 */
const completeTask = async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.user.id;

        console.log(`✅ Marquage tâche ${taskId} comme terminée`);

        if (!taskId || isNaN(taskId)) {
            return res.status(400).json({
                success: false,
                message: 'ID de tâche invalide',
                error: 'INVALID_TASK_ID',
                timestamp: new Date().toISOString()
            });
        }

        // Marquer comme terminée
        const completed = await Task.markAsCompleted(taskId, userId);

        if (!completed) {
            return res.status(404).json({
                success: false,
                message: 'Tâche non trouvée ou déjà terminée',
                error: 'TASK_NOT_FOUND_OR_COMPLETED',
                timestamp: new Date().toISOString()
            });
        }

        // Récupérer la tâche mise à jour
        const updatedTask = await Task.findById(taskId, userId);

        console.log(`✅ Tâche ${taskId} marquée comme terminée`);

        res.status(200).json({
            success: true,
            message: 'Tâche marquée comme terminée',
            task: updatedTask,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur marquage tâche terminée:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors du marquage de la tâche',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Rechercher des tâches
 * GET /api/tasks/search
 * Middleware: authenticateToken
 */
const searchTasks = async (req, res) => {
    try {
        const { q: searchTerm } = req.query;
        const userId = req.user.id;

        console.log(`🔍 Recherche tâches: "${searchTerm}" pour utilisateur ${userId}`);

        if (!searchTerm || searchTerm.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Terme de recherche requis (minimum 2 caractères)',
                error: 'INVALID_SEARCH_TERM',
                timestamp: new Date().toISOString()
            });
        }

        const tasks = await Task.search(userId, searchTerm.trim());

        console.log(`✅ ${tasks.length} tâche(s) trouvée(s) pour "${searchTerm}"`);

        res.status(200).json({
            success: true,
            message: `${tasks.length} tâche(s) trouvée(s)`,
            tasks: tasks,
            searchTerm: searchTerm.trim(),
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur recherche tâches:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la recherche',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Récupérer les statistiques des tâches
 * GET /api/tasks/stats
 * Middleware: authenticateToken
 */
const getTaskStats = async (req, res) => {
    try {
        const userId = req.user.id;

        console.log(`📊 Récupération statistiques pour utilisateur ${userId}`);

        const stats = await Task.getStatsByUser(userId);
        const overdueTasks = await Task.getOverdueTasks(userId);

        console.log('✅ Statistiques récupérées');

        res.status(200).json({
            success: true,
            message: 'Statistiques récupérées avec succès',
            stats: {
                ...stats,
                overdue: overdueTasks.length,
                overdueTasks: overdueTasks
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur récupération statistiques:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération des statistiques',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Récupérer les tâches par priorité
 * GET /api/tasks/priority/:priority
 * Middleware: authenticateToken
 */
const getTasksByPriority = async (req, res) => {
    try {
        const { priority } = req.params;
        const userId = req.user.id;

        console.log(`📌 Récupération tâches priorité "${priority}" pour utilisateur ${userId}`);

        const validPriorities = ['low', 'medium', 'high'];
        if (!validPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: `Priorité invalide. Valeurs autorisées: ${validPriorities.join(', ')}`,
                error: 'INVALID_PRIORITY',
                timestamp: new Date().toISOString()
            });
        }

        const tasks = await Task.findByPriority(userId, priority);

        console.log(`✅ ${tasks.length} tâche(s) priorité "${priority}" récupérée(s)`);

        res.status(200).json({
            success: true,
            message: `${tasks.length} tâche(s) de priorité "${priority}" récupérée(s)`,
            tasks: tasks,
            priority: priority,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur récupération tâches par priorité:', error);
        
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération des tâches par priorité',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
};

module.exports = {
    // CRUD principal
    getTasks,
    createTask,
    getTask,
    updateTask,
    deleteTask,
    
    // Fonctionnalités spécialisées
    completeTask,
    searchTasks,
    getTaskStats,
    getTasksByPriority
};