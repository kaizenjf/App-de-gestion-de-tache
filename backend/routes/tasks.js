// routes/tasks.js - Routes complètes de gestion des tâches
const express = require('express');
const router = express.Router();

// Importer les contrôleurs
const {
    getTasks,
    createTask,
    getTask,
    updateTask,
    deleteTask,
    completeTask,
    searchTasks,
    getTaskStats,
    getTasksByPriority
} = require('../controllers/taskController');

// Importer les middlewares
const { authenticateToken } = require('../middleware/auth');

// ==========================================
// MIDDLEWARE GLOBAL POUR TOUTES LES ROUTES
// ==========================================

// Toutes les routes des tâches nécessitent une authentification
router.use(authenticateToken);

// Middleware de logging spécifique aux tâches
router.use((req, res, next) => {
    console.log(`📝 [TASKS] ${req.method} ${req.path} - User: ${req.user.id} (${req.user.email})`);
    next();
});

// ==========================================
// ROUTES PRINCIPALES (CRUD)
// ==========================================

/**
 * @route   GET /api/tasks
 * @desc    Récupérer toutes les tâches de l'utilisateur connecté
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @query   ?status=pending&priority=high&search=mot&limit=50&offset=0
 */
router.get('/', getTasks);

/**
 * @route   POST /api/tasks
 * @desc    Créer une nouvelle tâche
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @body    { title, description?, status?, priority?, due_date? }
 */
router.post('/', createTask);

/**
 * @route   GET /api/tasks/:id
 * @desc    Récupérer une tâche spécifique
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  id - ID de la tâche
 */
router.get('/:id', getTask);

/**
 * @route   PUT /api/tasks/:id
 * @desc    Mettre à jour une tâche complètement
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  id - ID de la tâche
 * @body    { title?, description?, status?, priority?, due_date? }
 */
router.put('/:id', updateTask);

/**
 * @route   DELETE /api/tasks/:id
 * @desc    Supprimer une tâche
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  id - ID de la tâche
 */
router.delete('/:id', deleteTask);

// ==========================================
// ROUTES SPÉCIALISÉES
// ==========================================

/**
 * @route   GET /api/tasks/stats/overview
 * @desc    Récupérer les statistiques des tâches de l'utilisateur
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.get('/stats/overview', getTaskStats);

/**
 * @route   GET /api/tasks/search
 * @desc    Rechercher des tâches par mots-clés
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @query   ?q=mot-clé
 */
router.get('/search', searchTasks);

/**
 * @route   GET /api/tasks/priority/:priority
 * @desc    Récupérer les tâches par priorité
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  priority - low|medium|high
 */
router.get('/priority/:priority', getTasksByPriority);

/**
 * @route   PATCH /api/tasks/:id/complete
 * @desc    Marquer une tâche comme terminée
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  id - ID de la tâche
 */
router.patch('/:id/complete', completeTask);

// ==========================================
// ROUTES DE GESTION RAPIDE
// ==========================================

/**
 * @route   PATCH /api/tasks/:id/status
 * @desc    Changer rapidement le statut d'une tâche
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  id - ID de la tâche
 * @body    { status: "pending"|"in_progress"|"completed"|"Block" }
 */
router.patch('/:id/status', async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        const { status } = req.body;
        const userId = req.user.id;

        console.log(`🔄 Changement statut tâche ${taskId} vers "${status}"`);

        // Validation du statut
        const validStatuses = ['pending', 'in_progress', 'completed', 'Block'];
        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Statut invalide. Valeurs autorisées: ${validStatuses.join(', ')}`,
                error: 'INVALID_STATUS',
                timestamp: new Date().toISOString()
            });
        }

        // Utiliser le contrôleur updateTask avec seulement le statut
        req.body = { status };
        return updateTask(req, res);

    } catch (error) {
        console.error('❌ Erreur changement statut:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors du changement de statut',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   PATCH /api/tasks/:id/priority
 * @desc    Changer rapidement la priorité d'une tâche
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  id - ID de la tâche
 * @body    { priority: "low"|"medium"|"high" }
 */
router.patch('/:id/priority', async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        const { priority } = req.body;
        const userId = req.user.id;

        console.log(`📌 Changement priorité tâche ${taskId} vers "${priority}"`);

        // Validation de la priorité
        const validPriorities = ['low', 'medium', 'high'];
        if (!priority || !validPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: `Priorité invalide. Valeurs autorisées: ${validPriorities.join(', ')}`,
                error: 'INVALID_PRIORITY',
                timestamp: new Date().toISOString()
            });
        }

        // Utiliser le contrôleur updateTask avec seulement la priorité
        req.body = { priority };
        return updateTask(req, res);

    } catch (error) {
        console.error('❌ Erreur changement priorité:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors du changement de priorité',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
});

// ==========================================
// ROUTES DE FILTRAGE AVANCÉ
// ==========================================

/**
 * @route   GET /api/tasks/filter/status/:status
 * @desc    Filtrer les tâches par statut
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @params  status - pending|in_progress|completed|Block
 */
router.get('/filter/status/:status', async (req, res) => {
    try {
        const { status } = req.params;
        
        // Valider le statut
        const validStatuses = ['pending', 'in_progress', 'completed', 'Block'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Statut invalide. Valeurs autorisées: ${validStatuses.join(', ')}`,
                error: 'INVALID_STATUS',
                timestamp: new Date().toISOString()
            });
        }

        // Ajouter le statut aux paramètres de requête et utiliser getTasks
        req.query.status = status;
        return getTasks(req, res);

    } catch (error) {
        console.error('❌ Erreur filtrage par statut:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors du filtrage par statut',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/tasks/filter/overdue
 * @desc    Récupérer les tâches en retard
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.get('/filter/overdue', async (req, res) => {
    try {
        const userId = req.user.id;
        console.log(`⏰ Récupération tâches en retard pour utilisateur ${userId}`);

        const Task = require('../models/Task');
        const overdueTasks = await Task.getOverdueTasks(userId);

        console.log(`⏰ ${overdueTasks.length} tâche(s) en retard trouvée(s)`);

        res.status(200).json({
            success: true,
            message: `${overdueTasks.length} tâche(s) en retard`,
            tasks: overdueTasks,
            filter: 'overdue',
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Erreur récupération tâches en retard:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur lors de la récupération des tâches en retard',
            error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_ERROR',
            timestamp: new Date().toISOString()
        });
    }
});

// ==========================================
// MIDDLEWARE DE GESTION D'ERREURS SPÉCIFIQUE AUX TÂCHES
// ==========================================

/**
 * Middleware de gestion d'erreurs pour les routes de tâches
 */
router.use((error, req, res, next) => {
    console.error('🔥 Erreur dans les routes de tâches:', error);
    
    // Erreurs de validation de tâche
    if (error.name === 'TaskValidationError') {
        return res.status(400).json({
            success: false,
            message: 'Erreur de validation de la tâche',
            errors: error.details || error.message,
            error: 'TASK_VALIDATION_ERROR',
            timestamp: new Date().toISOString()
        });
    }
    
    // Erreurs d'accès aux tâches
    if (error.name === 'TaskAccessError') {
        return res.status(403).json({
            success: false,
            message: 'Accès refusé à cette tâche',
            error: 'TASK_ACCESS_DENIED',
            timestamp: new Date().toISOString()
        });
    }
    
    // Erreurs de base de données liées aux tâches
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
            success: false,
            message: 'Utilisateur invalide pour cette tâche',
            error: 'INVALID_USER_REFERENCE',
            timestamp: new Date().toISOString()
        });
    }
    
    // Erreur générique
    res.status(500).json({
        success: false,
        message: 'Erreur serveur interne dans la gestion des tâches',
        error: process.env.NODE_ENV === 'development' ? error.message : 'INTERNAL_TASK_ERROR',
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// ROUTES DE DOCUMENTATION/DEBUG (développement seulement)
// ==========================================

if (process.env.NODE_ENV === 'development') {
    /**
     * @route   GET /api/tasks/routes
     * @desc    Lister toutes les routes de tâches disponibles
     * @access  Private (développement seulement)
     */
    router.get('/routes', (req, res) => {
        const routes = [
            {
                method: 'GET',
                path: '/api/tasks',
                description: 'Récupérer toutes les tâches',
                access: 'Private',
                query: { status: 'string?', priority: 'string?', search: 'string?', limit: 'number?', offset: 'number?' }
            },
            {
                method: 'POST',
                path: '/api/tasks',
                description: 'Créer une nouvelle tâche',
                access: 'Private',
                body: { title: 'string', description: 'string?', status: 'string?', priority: 'string?', due_date: 'date?' }
            },
            {
                method: 'GET',
                path: '/api/tasks/:id',
                description: 'Récupérer une tâche spécifique',
                access: 'Private'
            },
            {
                method: 'PUT',
                path: '/api/tasks/:id',
                description: 'Mettre à jour une tâche',
                access: 'Private',
                body: { title: 'string?', description: 'string?', status: 'string?', priority: 'string?', due_date: 'date?' }
            },
            {
                method: 'DELETE',
                path: '/api/tasks/:id',
                description: 'Supprimer une tâche',
                access: 'Private'
            },
            {
                method: 'PATCH',
                path: '/api/tasks/:id/complete',
                description: 'Marquer une tâche comme terminée',
                access: 'Private'
            },
            {
                method: 'PATCH',
                path: '/api/tasks/:id/status',
                description: 'Changer le statut d\'une tâche',
                access: 'Private',
                body: { status: 'pending|in_progress|completed|Block' }
            },
            {
                method: 'PATCH',
                path: '/api/tasks/:id/priority',
                description: 'Changer la priorité d\'une tâche',
                access: 'Private',
                body: { priority: 'low|medium|high' }
            },
            {
                method: 'GET',
                path: '/api/tasks/stats/overview',
                description: 'Récupérer les statistiques des tâches',
                access: 'Private'
            },
            {
                method: 'GET',
                path: '/api/tasks/search',
                description: 'Rechercher des tâches',
                access: 'Private',
                query: { q: 'string' }
            },
            {
                method: 'GET',
                path: '/api/tasks/priority/:priority',
                description: 'Filtrer par priorité',
                access: 'Private'
            },
            {
                method: 'GET',
                path: '/api/tasks/filter/status/:status',
                description: 'Filtrer par statut',
                access: 'Private'
            },
            {
                method: 'GET',
                path: '/api/tasks/filter/overdue',
                description: 'Récupérer les tâches en retard',
                access: 'Private'
            }
        ];
        
        res.json({
            success: true,
            message: 'Routes de gestion des tâches disponibles',
            environment: 'development',
            totalRoutes: routes.length,
            routes: routes,
            notes: [
                'Toutes les routes nécessitent un token JWT valide',
                'Chaque utilisateur ne peut accéder qu\'à ses propres tâches',
                'Les paramètres optionnels sont marqués avec "?"',
                'Cette route /routes n\'est disponible qu\'en développement'
            ],
            statusValues: ['pending', 'in_progress', 'completed', 'Block'],
            priorityValues: ['low', 'medium', 'high'],
            timestamp: new Date().toISOString()
        });
    });
}

module.exports = router;