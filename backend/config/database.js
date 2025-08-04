// config/database.js
const mysql = require('mysql2');

// Configuration de la connexion MySQL
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'task_manager',
    port: process.env.DB_PORT || 3306,
    charset: 'utf8mb4',
    timezone: '+00:00'
};

console.log('🔧 Configuration MySQL:', {
    host: dbConfig.host,
    user: dbConfig.user,
    database: dbConfig.database,
    port: dbConfig.port
});

// Créer la connexion
const connection = mysql.createConnection(dbConfig);

// Fonction pour se connecter avec gestion d'erreurs
const connectDB = () => {
    return new Promise((resolve, reject) => {
        connection.connect((err) => {
            if (err) {
                console.error('❌ Erreur de connexion MySQL:', err.message);
                console.error('📋 Détails:', {
                    code: err.code,
                    errno: err.errno,
                    sqlState: err.sqlState
                });
                reject(err);
            } else {
                console.log('✅ Connecté à MySQL avec succès !');
                console.log(`📍 Base de données: ${dbConfig.database}`);
                resolve(connection);
            }
        });
    });
};

// Fonction pour tester la connexion
const testConnection = async () => {
    try {
        const result = await query('SELECT 1 + 1 AS test');
        console.log('✅ Test connexion MySQL réussi:', result[0]);
        return true;
    } catch (error) {
        console.error('❌ Test connexion MySQL échoué:', error.message);
        return false;
    }
};

// Fonction pour exécuter des requêtes avec promesses
const query = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        console.log('🔍 Exécution requête SQL:', sql);
        if (params.length > 0) {
            console.log('📋 Paramètres:', params);
        }
        
        connection.execute(sql, params, (err, results) => {
            if (err) {
                console.error('❌ Erreur SQL:', err.message);
                console.error('📋 Requête:', sql);
                reject(err);
            } else {
                console.log('✅ Requête SQL réussie');
                resolve(results);
            }
        });
    });
};

// Fonction pour vérifier si les tables existent
const checkTables = async () => {
    try {
        console.log('🔍 Vérification des tables...');
        
        // Vérifier table users
        const usersCheck = await query("SHOW TABLES LIKE 'users'");
        const usersExists = usersCheck.length > 0;
        console.log(`📋 Table 'users': ${usersExists ? '✅ Existe' : '❌ Manquante'}`);
        
        // Vérifier table tasks
        const tasksCheck = await query("SHOW TABLES LIKE 'tasks'");
        const tasksExists = tasksCheck.length > 0;
        console.log(`📋 Table 'tasks': ${tasksExists ? '✅ Existe' : '❌ Manquante'}`);
        
        if (usersExists && tasksExists) {
            console.log('🎉 Toutes les tables sont présentes !');
            
            // Compter les enregistrements
            const userCount = await query('SELECT COUNT(*) as count FROM users');
            const taskCount = await query('SELECT COUNT(*) as count FROM tasks');
            
            console.log(`👥 Utilisateurs: ${userCount[0].count}`);
            console.log(`📝 Tâches: ${taskCount[0].count}`);
        }
        
        return { usersExists, tasksExists };
    } catch (error) {
        console.error('❌ Erreur lors de la vérification des tables:', error.message);
        return { usersExists: false, tasksExists: false };
    }
};

// Fonction pour fermer la connexion proprement
const closeConnection = () => {
    return new Promise((resolve) => {
        connection.end(() => {
            console.log('🔌 Connexion MySQL fermée');
            resolve();
        });
    });
};

// Gestion de l'arrêt du processus
process.on('SIGINT', async () => {
    console.log('\n🛑 Fermeture de la connexion MySQL...');
    await closeConnection();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Fermeture de la connexion MySQL...');
    await closeConnection();
    process.exit(0);
});

module.exports = {
    connection,
    connectDB,
    testConnection,
    checkTables,
    query,
    closeConnection
};