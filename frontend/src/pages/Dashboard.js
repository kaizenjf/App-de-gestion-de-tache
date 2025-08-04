import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";

export default function Dashboard() {
    // États pour l'utilisateur et l'authentification
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // États pour les tâches
    const [tasks, setTasks] = useState([]);
    const [stats, setStats] = useState({});
    const [loadingTasks, setLoadingTasks] = useState(false);
    
    // États pour le formulaire de création
    const [showForm, setShowForm] = useState(false);
    const [taskForm, setTaskForm] = useState({
        title: '',
        description: '',
        priority: 'medium',
        status: 'pending',
        due_date: ''
    });
    const [submitting, setSubmitting] = useState(false);
    
    // États pour les messages
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    // Récupérer le token
    const getToken = () => localStorage.getItem('token');

    // Headers pour les requêtes authentifiées
    const getAuthHeaders = () => ({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
    });

    // Vérifier l'authentification au chargement
    useEffect(() => {
        const savedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        if (savedUser && token) {
            setUser(JSON.parse(savedUser));
            loadTasks();
        }
        setLoading(false);
    }, []);

    // Charger les tâches depuis l'API
    const loadTasks = async () => {
        setLoadingTasks(true);
        try {
            const response = await fetch('http://localhost:5000/api/tasks', {
                headers: getAuthHeaders()
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                setTasks(data.tasks);
                setStats(data.stats);
                console.log('📋 Tâches chargées:', data.tasks);
            } else {
                setError('Erreur lors du chargement des tâches');
                console.error('Erreur API:', data);
            }
        } catch (error) {
            setError('Erreur de connexion lors du chargement des tâches');
            console.error('Erreur:', error);
        } finally {
            setLoadingTasks(false);
        }
    };

    // Créer une nouvelle tâche
    const createTask = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage('');
        setError('');
        
        try {
            const response = await fetch('http://localhost:5000/api/tasks', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(taskForm)
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                setMessage('✅ Tâche créée avec succès !');
                setTaskForm({
                    title: '',
                    description: '',
                    priority: 'medium',
                    status: 'pending',
                    due_date: ''
                });
                setShowForm(false);
                loadTasks(); // Recharger la liste
                console.log('✅ Tâche créée:', data.task);
            } else {
                setError(`❌ ${data.message || 'Erreur lors de la création'}`);
            }
        } catch (error) {
            setError('❌ Erreur de connexion lors de la création');
            console.error('Erreur:', error);
        } finally {
            setSubmitting(false);
        }
    };

    // Supprimer une tâche
    const deleteTask = async (taskId) => {
        if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette tâche ?')) {
            return;
        }
        
        try {
            const response = await fetch(`http://localhost:5000/api/tasks/${taskId}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                setMessage('✅ Tâche supprimée avec succès !');
                loadTasks(); // Recharger la liste
            } else {
                setError(`❌ ${data.message || 'Erreur lors de la suppression'}`);
            }
        } catch (error) {
            setError('❌ Erreur de connexion lors de la suppression');
            console.error('Erreur:', error);
        }
    };

    // Changer le statut d'une tâche
    const changeTaskStatus = async (taskId, newStatus) => {
        try {
            const response = await fetch(`http://localhost:5000/api/tasks/${taskId}/status`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                body: JSON.stringify({ status: newStatus })
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                setMessage(`✅ Statut changé vers "${newStatus}"`);
                loadTasks(); // Recharger la liste
            } else {
                setError(`❌ ${data.message || 'Erreur lors du changement de statut'}`);
            }
        } catch (error) {
            setError('❌ Erreur de connexion');
            console.error('Erreur:', error);
        }
    };

    // Déconnexion
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        console.log('👋 Déconnexion...');
        window.location.href = '/';
    };

    // Gestion des changements de formulaire
    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setTaskForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Couleurs pour les priorités
    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return '#dc3545';
            case 'medium': return '#ffc107';
            case 'low': return '#28a745';
            default: return '#6c757d';
        }
    };

    // Couleurs pour les statuts
    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return '#28a745';
            case 'in_progress': return '#007bff';
            case 'pending': return '#ffc107';
            case 'Block': return '#dc3545';
            default: return '#6c757d';
        }
    };

    // Formatage de la date
    const formatDate = (dateString) => {
        if (!dateString) return 'Pas de date';
        return new Date(dateString).toLocaleDateString('fr-FR');
    };

    if (loading) {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <h2>⏳ Chargement...</h2>
            </div>
        );
    }
    
    if (!user) {
        return (
            <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
                <h2>❌ Accès non autorisé</h2>
                <p>Vous devez être connecté pour accéder à cette page.</p>
                <Link to="/" style={{ color: '#007bff', textDecoration: 'none' }}>
                    ← Se connecter
                </Link>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
            {/* En-tête */}
            <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                marginBottom: '30px',
                padding: '20px',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <div>
                    <h1 style={{ margin: '0 0 5px 0', color: '#333' }}>
                        🎉 Bonjour {user.pseudo} !
                    </h1>
                    <p style={{ margin: 0, color: '#666' }}>
                        Gérez vos tâches efficacement
                    </p>
                </div>
                <div>
                    <button 
                        onClick={() => setShowForm(!showForm)}
                        style={{ 
                            marginRight: '10px',
                            padding: '10px 20px',
                            backgroundColor: '#007bff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '14px'
                        }}
                    >
                        {showForm ? '❌ Annuler' : '➕ Nouvelle Tâche'}
                    </button>
                    <button 
                        onClick={handleLogout}
                        style={{ 
                            padding: '10px 20px',
                            backgroundColor: '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '14px'
                        }}
                    >
                        🚪 Déconnexion
                    </button>
                </div>
            </div>

            {/* Messages */}
            {message && (
                <div style={{ 
                    padding: '15px',
                    marginBottom: '20px',
                    backgroundColor: '#d4edda',
                    color: '#155724',
                    border: '1px solid #c3e6cb',
                    borderRadius: '5px'
                }}>
                    {message}
                </div>
            )}
            
            {error && (
                <div style={{ 
                    padding: '15px',
                    marginBottom: '20px',
                    backgroundColor: '#f8d7da',
                    color: '#721c24',
                    border: '1px solid #f5c6cb',
                    borderRadius: '5px'
                }}>
                    {error}
                </div>
            )}

            {/* Statistiques */}
            {stats && Object.keys(stats).length > 0 && (
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '15px',
                    marginBottom: '30px'
                }}>
                    <div style={{ 
                        padding: '20px', 
                        backgroundColor: '#fff3cd', 
                        borderRadius: '8px',
                        textAlign: 'center',
                        border: '1px solid #ffeaa7'
                    }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#856404' }}>📋 Total</h3>
                        <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{stats.total || 0}</p>
                    </div>
                    <div style={{ 
                        padding: '20px', 
                        backgroundColor: '#d1ecf1', 
                        borderRadius: '8px',
                        textAlign: 'center',
                        border: '1px solid #bee5eb'
                    }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#0c5460' }}>⏳ En cours</h3>
                        <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{stats.in_progress || 0}</p>
                    </div>
                    <div style={{ 
                        padding: '20px', 
                        backgroundColor: '#d4edda', 
                        borderRadius: '8px',
                        textAlign: 'center',
                        border: '1px solid #c3e6cb'
                    }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#155724' }}>✅ Terminées</h3>
                        <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{stats.completed || 0}</p>
                    </div>
                    <div style={{ 
                        padding: '20px', 
                        backgroundColor: '#f8d7da', 
                        borderRadius: '8px',
                        textAlign: 'center',
                        border: '1px solid #f5c6cb'
                    }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#721c24' }}>⭕ En attente</h3>
                        <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{stats.pending || 0}</p>
                    </div>
                </div>
            )}

            {/* Formulaire de création de tâche */}
            {showForm && (
                <div style={{ 
                    marginBottom: '30px',
                    padding: '25px',
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    border: '1px solid #e9ecef'
                }}>
                    <h3 style={{ marginBottom: '20px', color: '#333' }}>📝 Créer une nouvelle tâche</h3>
                    <form onSubmit={createTask}>
                        <div style={{ 
                            display: 'grid', 
                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                            gap: '15px',
                            marginBottom: '20px'
                        }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                                    Titre *
                                </label>
                                <input 
                                    type='text'
                                    name='title'
                                    value={taskForm.title}
                                    onChange={handleFormChange}
                                    placeholder='Titre de la tâche'
                                    required
                                    disabled={submitting}
                                    style={{ 
                                        width: '100%', 
                                        padding: '10px', 
                                        border: '1px solid #ddd',
                                        borderRadius: '4px',
                                        fontSize: '14px'
                                    }}
                                />
                            </div>
                            
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                                    Priorité
                                </label>
                                <select 
                                    name='priority'
                                    value={taskForm.priority}
                                    onChange={handleFormChange}
                                    disabled={submitting}
                                    style={{ 
                                        width: '100%', 
                                        padding: '10px', 
                                        border: '1px solid #ddd',
                                        borderRadius: '4px',
                                        fontSize: '14px'
                                    }}
                                >
                                    <option value='low'>🟢 Basse</option>
                                    <option value='medium'>🟡 Moyenne</option>
                                    <option value='high'>🔴 Haute</option>
                                </select>
                            </div>
                            
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                                    Statut
                                </label>
                                <select 
                                    name='status'
                                    value={taskForm.status}
                                    onChange={handleFormChange}
                                    disabled={submitting}
                                    style={{ 
                                        width: '100%', 
                                        padding: '10px', 
                                        border: '1px solid #ddd',
                                        borderRadius: '4px',
                                        fontSize: '14px'
                                    }}
                                >
                                    <option value='pending'>⭕ En attente</option>
                                    <option value='in_progress'>⏳ En cours</option>
                                    <option value='completed'>✅ Terminée</option>
                                    <option value='Block'>🚫 Bloquée</option>
                                </select>
                            </div>
                            
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                                    Date d'échéance
                                </label>
                                <input 
                                    type='date'
                                    name='due_date'
                                    value={taskForm.due_date}
                                    onChange={handleFormChange}
                                    disabled={submitting}
                                    style={{ 
                                        width: '100%', 
                                        padding: '10px', 
                                        border: '1px solid #ddd',
                                        borderRadius: '4px',
                                        fontSize: '14px'
                                    }}
                                />
                            </div>
                        </div>
                        
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                                Description
                            </label>
                            <textarea 
                                name='description'
                                value={taskForm.description}
                                onChange={handleFormChange}
                                placeholder='Description détaillée de la tâche (optionnelle)'
                                disabled={submitting}
                                rows={3}
                                style={{ 
                                    width: '100%', 
                                    padding: '10px', 
                                    border: '1px solid #ddd',
                                    borderRadius: '4px',
                                    fontSize: '14px',
                                    resize: 'vertical'
                                }}
                            />
                        </div>
                        
                        <div style={{ textAlign: 'right' }}>
                            <button 
                                type='submit' 
                                disabled={submitting || !taskForm.title.trim()}
                                style={{ 
                                    padding: '12px 30px',
                                    backgroundColor: submitting ? '#6c757d' : '#28a745',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '5px',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    fontSize: '16px',
                                    fontWeight: 'bold'
                                }}
                            >
                                {submitting ? '⏳ Création...' : '✅ Créer la Tâche'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Tableau des tâches */}
            <div style={{ 
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                overflow: 'hidden'
            }}>
                <div style={{ 
                    padding: '20px',
                    backgroundColor: '#f8f9fa',
                    borderBottom: '1px solid #dee2e6',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h3 style={{ margin: 0, color: '#333' }}>📋 Mes Tâches</h3>
                    <button 
                        onClick={loadTasks}
                        disabled={loadingTasks}
                        style={{ 
                            padding: '8px 15px',
                            backgroundColor: '#007bff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        {loadingTasks ? '⏳' : '🔄'} Actualiser
                    </button>
                </div>
                
                {loadingTasks ? (
                    <div style={{ padding: '40px', textAlign: 'center' }}>
                        <p>⏳ Chargement des tâches...</p>
                    </div>
                ) : tasks.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center' }}>
                        <p style={{ color: '#666', fontSize: '16px' }}>
                            📝 Aucune tâche trouvée. Créez votre première tâche !
                        </p>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#e9ecef' }}>
                                    <th style={{ padding: '15px', textAlign: 'left', fontWeight: 'bold' }}>Titre</th>
                                    <th style={{ padding: '15px', textAlign: 'center', fontWeight: 'bold' }}>Priorité</th>
                                    <th style={{ padding: '15px', textAlign: 'center', fontWeight: 'bold' }}>Statut</th>
                                    <th style={{ padding: '15px', textAlign: 'center', fontWeight: 'bold' }}>Échéance</th>
                                    <th style={{ padding: '15px', textAlign: 'center', fontWeight: 'bold' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map((task, index) => (
                                    <tr 
                                        key={task.id}
                                        style={{ 
                                            borderBottom: '1px solid #dee2e6',
                                            backgroundColor: index % 2 === 0 ? '#ffffff' : '#f8f9fa'
                                        }}
                                    >
                                        <td style={{ padding: '15px' }}>
                                            <div>
                                                <strong style={{ color: '#333', fontSize: '14px' }}>
                                                    {task.title}
                                                </strong>
                                                {task.description && (
                                                    <div style={{ 
                                                        color: '#666', 
                                                        fontSize: '12px', 
                                                        marginTop: '5px',
                                                        maxWidth: '300px'
                                                    }}>
                                                        {task.description.length > 100 
                                                            ? task.description.substring(0, 100) + '...'
                                                            : task.description
                                                        }
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px', textAlign: 'center' }}>
                                            <span style={{ 
                                                padding: '4px 8px',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                fontWeight: 'bold',
                                                color: 'white',
                                                backgroundColor: getPriorityColor(task.priority)
                                            }}>
                                                {task.priority === 'high' && '🔴 Haute'}
                                                {task.priority === 'medium' && '🟡 Moyenne'}
                                                {task.priority === 'low' && '🟢 Basse'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '15px', textAlign: 'center' }}>
                                            <select 
                                                value={task.status}
                                                onChange={(e) => changeTaskStatus(task.id, e.target.value)}
                                                style={{ 
                                                    padding: '5px',
                                                    border: '1px solid #ddd',
                                                    borderRadius: '4px',
                                                    backgroundColor: getStatusColor(task.status),
                                                    color: 'white',
                                                    fontSize: '12px',
                                                    fontWeight: 'bold'
                                                }}
                                            >
                                                <option value='pending'>⭕ En attente</option>
                                                <option value='in_progress'>⏳ En cours</option>
                                                <option value='completed'>✅ Terminée</option>
                                                <option value='Block'>🚫 Bloquée</option>
                                            </select>
                                        </td>
                                        <td style={{ padding: '15px', textAlign: 'center' }}>
                                            <span style={{ 
                                                fontSize: '12px', 
                                                color: task.due_date && new Date(task.due_date) < new Date() 
                                                    ? '#dc3545' 
                                                    : '#666'
                                            }}>
                                                {formatDate(task.due_date)}
                                            </span>
                                        </td>
                                        <td style={{ padding: '15px', textAlign: 'center' }}>
                                            <button 
                                                onClick={() => deleteTask(task.id)}
                                                style={{ 
                                                    padding: '5px 10px',
                                                    backgroundColor: '#dc3545',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '4px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px'
                                                }}
                                                title="Supprimer cette tâche"
                                            >
                                                🗑️ Supprimer
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <div style={{ 
                marginTop: '30px', 
                padding: '20px',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                textAlign: 'center'
            }}>
                <h4 style={{ marginBottom: '15px', color: '#333' }}>🔗 Navigation</h4>
                <Link 
                    to="/" 
                    style={{ 
                        marginRight: '15px',
                        color: '#007bff', 
                        textDecoration: 'none',
                        fontSize: '14px'
                    }}
                >
                    ← Retour Login
                </Link>
                <Link 
                    to="/signup" 
                    style={{ 
                        color: '#007bff', 
                        textDecoration: 'none',
                        fontSize: '14px'
                    }}
                >
                    Inscription
                </Link>
            </div>

            {/* Debug Info */}
            <div style={{ 
                marginTop: '20px', 
                padding: '15px', 
                backgroundColor: '#f8f9fa',
                fontSize: '12px',
                borderRadius: '4px',
                color: '#666'
            }}>
                <strong>🔧 Debug :</strong><br/>
                Token: {getToken() ? '✅ Présent' : '❌ Manquant'}<br/>
                Utilisateur: {user ? `✅ ${user.email}` : '❌ Non connecté'}<br/>
                Tâches chargées: {tasks.length}<br/>
                API Backend: http://localhost:5000/api/tasks
            </div>
        </div>
    );
}