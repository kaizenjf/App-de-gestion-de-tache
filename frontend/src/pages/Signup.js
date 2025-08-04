import React, { useState } from 'react';
import { Link } from "react-router-dom";
import '../styles/Auth.css';

export default function Signup() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [pseudo, setPseudo] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');
        
        console.log('📤 Tentative d\'inscription:', { email, password, pseudo });

        try {
            // Appel à votre VRAIE API backend avec JWT
            const response = await fetch('http://localhost:5000/api/auth/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    password: password,
                    pseudo: pseudo
                })
            });

            const data = await response.json();
            console.log('📥 Réponse du serveur:', data);

            if (response.ok && data.success) {
                // Succès !
                setMessage(`✅ ${data.message}`);
                setError('');
                console.log('🎉 Utilisateur créé avec succès:', data.user);
                console.log('🎫 Token JWT reçu:', data.token);
                
                // Sauvegarder le token JWT dans localStorage
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // Vider les champs après succès
                setEmail('');
                setPassword('');
                setPseudo('');
                
                // Optionnel : redirection automatique après 2 secondes
                setTimeout(() => {
                    console.log('🔄 Redirection vers dashboard...');
                    window.location.href = '/dashboard'; // Redirection vers dashboard
                }, 2000);
                
            } else {
                // Erreur côté serveur
                setError(`❌ ${data.message || 'Erreur lors de l\'inscription'}`);
                setMessage('');
                console.error('❌ Erreur serveur:', data);
            }
        } catch (error) {
            // Erreur de réseau/connexion
            console.error('🔥 Erreur de connexion:', error);
            setError('❌ Impossible de contacter le serveur. Vérifiez que le backend tourne sur http://localhost:5000');
            setMessage('');
        } finally {
            setLoading(false);
        }
    };

    return (
         <div className='auth-container'>
             <h1 className="auth-title">✨ Inscription</h1>
            
            {/* Messages de feedback */}
            {message && (
                <div style={{ 
                    padding: '10px', 
                    marginBottom: '15px',
                    backgroundColor: '#d4edda', 
                    color: '#155724',
                    border: '1px solid #c3e6cb',
                    borderRadius: '4px'
                }}>
                    {message}
                </div>
            )}
            
            {error && (
                <div style={{ 
                    padding: '10px', 
                    marginBottom: '15px',
                    backgroundColor: '#f8d7da', 
                    color: '#721c24',
                    border: '1px solid #f5c6cb',
                    borderRadius: '4px'
                }}>
                    {error}
                </div>
            )}
            
            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="form-group" > 
                    <label className="form-label" htmlFor="email">
                        📧 Email
                    </label>
                    <input 
                        type='email' 
                        placeholder='Email' 
                        value={email}  
                        onChange={(e) => setEmail(e.target.value)} 
                        required
                        disabled={loading}
                        className="form-input"
                    />
                </div>
                <div className='form-group'> 
                    <label className="form-label" htmlFor="password">
                        🔒 Mot de passe
                    </label>
                    <input 
                        type='password' 
                        placeholder='Mot de passe' 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        required 
                        disabled={loading}
                        className="form-input"
                    />
                </div>
                <div className='form-group'> 
                    <label className="form-label" htmlFor="password">
                        👤 Mot de passe
                    </label>
                    <input 
                        type='text' 
                        placeholder='Pseudo' 
                        value={pseudo} 
                        onChange={(e) => setPseudo(e.target.value)} 
                        required
                        disabled={loading}
                        className="form-input"
                    />
                </div>
                <button 
                    type='submit' 
                    className='auth-button'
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
            
            <p>Si vous êtes déjà inscrit <Link to='/'>Connectez-vous !</Link></p>
            
            {/* Debug info - Retirez en production */}
            <div style={{ 
                marginTop: '20px', 
                padding: '10px', 
                backgroundColor: '#f8f9fa',
                fontSize: '12px',
                borderRadius: '4px'
            }}>
                <strong>🔧 Debug Info:</strong><br/>
                Backend: http://localhost:5000/api/auth/signup<br/>
                État: {loading ? 'En cours...' : 'Prêt'}<br/>
                Console: Ouvrez F12 pour voir les détails
            </div>
        </div>
    );
}