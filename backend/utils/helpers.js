// utils/helpers.js

// Fonction pour valider l'email
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Fonction pour valider la force du mot de passe
const isStrongPassword = (password) => {
    // Au moins 8 caractères, une majuscule, une minuscule, un chiffre
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
};

// Fonction pour nettoyer les données d'entrée
const sanitizeInput = (input) => {
    if (typeof input !== 'string') return input;
    return input.trim();
};

// Fonction pour formater les erreurs
const formatError = (error) => {
    if (error.code === 'ER_DUP_ENTRY') {
        return 'Cette valeur existe déjà dans la base de données.';
    }
    return error.message || 'Une erreur est survenue.';
};

module.exports = {
    isValidEmail,
    isStrongPassword,
    sanitizeInput,
    formatError
};