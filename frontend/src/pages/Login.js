import React, { useState } from 'react';
import { Link } from "react-router-dom";
import '../styles/Auth.css'; // Import du CSS

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');
        
        console.log('📤 Tentative de connexion:', { email, password });

        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();
            console.log('📥 Réponse du serveur:', data);
            
            if (response.ok && data.success) {
                setMessage(`✅ ${data.message}`);
                setError('');
                
                // Sauvegarder le token JWT et les infos utilisateur
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                console.log('🎉 Connexion réussie:', data.user);
                console.log('🎫 Token JWT sauvegardé:', data.token);
                
                // Redirection vers dashboard après 1 seconde
                setTimeout(() => {
                    console.log('🔄 Redirection vers dashboard...');
                    window.location.href = '/dashboard';
                }, 1000);
                
            } else {
                setError(`❌ ${data.message || 'Erreur de connexion'}`);
                setMessage('');
                console.error('❌ Erreur de connexion:', data);
            }
        } catch (error) {
            console.error('🔥 Erreur de réseau:', error);
            setError('❌ Impossible de contacter le serveur. Vérifiez que le backend tourne.');
            setMessage('');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`auth-container ${loading ? 'loading' : ''}`}>
            {/* En-tête */}
            <div className="auth-header">
                <h1 className="auth-title">🔐 Connexion</h1>
                <p className="auth-subtitle">Accédez à votre espace de gestion des tâches</p>
            </div>

            {/* Messages de feedback */}
            {message && (
                <div className="message success">
                    {message}
                </div>
            )}
            
            {error && (
                <div className="message error">
                    {error}
                </div>
            )}

            {/* Formulaire */}
            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label className="form-label" htmlFor="email">
                        📧 Email
                    </label>
                    <input 
                        id="email"
                        type="email" 
                        className="form-input"
                        placeholder="votre-email@exemple.com"
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        required 
                        disabled={loading}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="password">
                        🔒 Mot de passe
                    </label>
                    <input 
                        id="password"
                        type="password" 
                        className="form-input"
                        placeholder="Votre mot de passe"
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        required 
                        disabled={loading}
                    />
                </div>

                <button 
                    type="submit" 
                    className="auth-button"
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <span className="button-icon">⏳</span>
                            Connexion en cours...
                        </>
                    ) : (
                        <>
                            <span className="button-icon">🚀</span>
                            Se connecter
                        </>
                    )}
                </button>
            </form>

            {/* Lien vers inscription */}
            <div className="auth-link">
                <p>Vous n'avez pas encore de compte ?</p>
                <Link to="/signup">
                    ✨ Créer un compte
                </Link>
            </div>

            {/* Debug info */}
            <div className="debug-info">
                <strong>🔧 Debug :</strong><br/>
                Backend: http://localhost:5000/api/auth/login<br/>
                État: {loading ? 'En cours...' : 'Prêt'}<br/>
                Console: Ouvrez F12 pour voir les détails
            </div>
        </div>
    );
}