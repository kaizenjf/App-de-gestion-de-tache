# 📋 Task Manager - Application de Gestion des Tâches

Une application complète de gestion des tâches avec authentification JWT, développée avec React (frontend) et Node.js/Express (backend).

## 🏗️ Architecture du Projet

```
task-manager/
├── frontend/                    # Application React
│   ├── src/
│   │   ├── pages/              # Pages principales
│   │   ├── styles/             # Fichiers CSS
│   │   └── App.js              # Routeur principal
│   └── package.json
├── backend/                     # API Node.js/Express
│   ├── config/                 # Configuration (BDD, etc.)
│   ├── controllers/            # Logique métier
│   ├── middleware/             # Middlewares (auth, etc.)
│   ├── models/                 # Modèles de données
│   ├── routes/                 # Routes API
│   ├── utils/                  # Utilitaires
│   ├── server.js               # Serveur principal
│   └── package.json
└── README.md                   # Ce fichier
```

---

## 🚀 Installation et Démarrage

### Prérequis
- **Node.js** (v14+)
- **MySQL** (ou XAMPP/WAMP)
- **Git**

### Installation du Frontend

```bash
# Option 1 : Nouveau projet
npx create-react-app task-manager-frontend
cd task-manager-frontend
npm start

# Option 2 : Dans un dossier existant
cd frontend
npx create-react-app . # Le point = dossier actuel
npm start

# Installation des dépendances supplémentaires
npm install react-router-dom
```

### Installation du Backend

```bash
cd backend
npm init -y
npm install express mysql2 bcryptjs jsonwebtoken cors dotenv
npm install --save-dev nodemon
```

### Configuration PowerShell (Windows)
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

---

## 💻 Frontend (React)

### 📁 Structure Frontend

```
src/
├── pages/
│   ├── Login.js                # Page de connexion
│   ├── Signup.js               # Page d'inscription
│   └── Dashboard.js            # Tableau de bord principal
├── styles/
│   ├── Auth.css                # Styles pour Login/Signup
│   └── App.css                 # Styles globaux (optionnel)
├── App.js                      # Routeur et navigation
└── index.js                    # Point d'entrée React
```

### 🛠️ Technologies Frontend

| Package | Version | Utilité |
|---------|---------|---------|
| **React** | ^18.x | Framework principal pour l'interface utilisateur |
| **react-router-dom** | ^6.x | Navigation entre pages (SPA - Single Page Application) |

### 📄 Fichiers Frontend Détaillés

#### **App.js** - Routeur Principal
```jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
```
- **Rôle :** Point d'entrée de l'application, gère la navigation
- **Contient :** Configuration des routes (/, /signup, /dashboard)
- **Pourquoi :** React Router permet une navigation fluide sans rechargement de page

#### **Login.js** - Page de Connexion
**Classes CSS utilisées :**
- `.auth-container` : Container principal avec glassmorphism
- `.auth-form` : Formulaire avec flexbox
- `.form-input` : Inputs stylisés avec transitions
- `.auth-button` : Bouton avec gradient et animations

**Fonctionnalités :**
- Authentification via API JWT
- Gestion des états (loading, error, success)
- Redirection automatique vers Dashboard
- Sauvegarde du token JWT dans localStorage

#### **Signup.js** - Page d'Inscription
**Similaire à Login.js mais avec :**
- Champ supplémentaire pour le pseudo
- Validation côté client
- Création automatique du compte et connexion

#### **Dashboard.js** - Interface Principale
**Classes CSS utilisées :**
- `.dashboard-container` : Layout principal responsive
- `.task-form` : Formulaire de création de tâches
- `.task-table` : Tableau des tâches avec hover effects
- `.stats-grid` : Grille des statistiques

**Fonctionnalités :**
- CRUD complet des tâches (Create, Read, Update, Delete)
- Statistiques en temps réel
- Changement de statut en direct
- Interface responsive

#### **Auth.css** - Styles Modernes
**Pourquoi ce fichier :**
- **Réutilisabilité :** Même style pour Login et Signup
- **Maintenabilité :** Changements centralisés
- **Performance :** Un seul fichier CSS à charger

**Techniques CSS utilisées :**
- **Glassmorphism :** `backdrop-filter: blur()`
- **Flexbox :** Layout moderne et responsive
- **CSS Animations :** Transitions fluides
- **CSS Variables :** Thème centralisé
- **Mobile-first :** Responsive design

---

## 🔧 Backend (Node.js/Express)

### 📁 Structure Backend

```
backend/
├── config/
│   └── database.js             # Connexion MySQL
├── controllers/
│   ├── authController.js       # Logique authentification
│   └── taskController.js       # Logique gestion tâches
├── middleware/
│   └── auth.js                 # Vérification JWT
├── models/
│   ├── User.js                 # Modèle utilisateur
│   └── Task.js                 # Modèle tâche
├── routes/
│   ├── auth.js                 # Routes authentification
│   └── tasks.js                # Routes tâches
├── utils/
│   └── helpers.js              # Fonctions utilitaires
├── server.js                   # Serveur Express principal
└── .env                        # Variables d'environnement
```

### 🛠️ Technologies Backend

| Package | Version | Utilité |
|---------|---------|---------|
| **Express** | ^4.x | Framework web Node.js |
| **MySQL2** | ^3.x | Driver MySQL avec support promesses |
| **bcryptjs** | ^2.x | Hachage sécurisé des mots de passe |
| **jsonwebtoken** | ^9.x | Génération et vérification JWT |
| **cors** | ^2.x | Gestion Cross-Origin Resource Sharing |
| **dotenv** | ^16.x | Variables d'environnement |
| **nodemon** | ^3.x | Redémarrage auto du serveur en dev |

### 📄 Fichiers Backend Détaillés

#### **server.js** - Serveur Principal
**Rôle :** Point d'entrée du backend
**Contient :**
- Configuration Express (CORS, JSON parsing)
- Connexion à la base de données
- Montage des routes (`/api/auth`, `/api/tasks`)
- Gestion des erreurs globales
- Démarrage du serveur sur le port 5000

#### **config/database.js** - Connexion MySQL
**Pourquoi ce fichier :**
- **Centralisation :** Une seule config de BDD
- **Réutilisabilité :** Fonction `query()` réutilisable
- **Sécurité :** Connexion avec gestion d'erreurs

**Fonctions importantes :**
- `connectDB()` : Établit la connexion MySQL
- `query()` : Exécute des requêtes avec promesses
- `testConnection()` : Vérifie l'état de la connexion

#### **models/User.js** - Modèle Utilisateur
**Architecture MVC :** Couche Model (données)
**Pourquoi cette classe :**
- **Encapsulation :** Toute la logique utilisateur centralisée
- **Réutilisabilité :** Méthodes réutilisables partout
- **Sécurité :** Validation et hachage intégrés

**Méthodes principales :**
- `save()` : Créer un utilisateur (avec hachage password)
- `findByEmail()` : Recherche par email
- `findById()` : Recherche par ID
- `authenticate()` : Vérification email/password
- `validate()` : Validation des données

#### **models/Task.js** - Modèle Tâche
**Même principe que User.js**
**Méthodes principales :**
- `save()` : Créer une tâche
- `findByUserId()` : Tâches d'un utilisateur
- `update()` : Modifier une tâche
- `delete()` : Supprimer une tâche
- `getStatsByUser()` : Statistiques utilisateur

#### **middleware/auth.js** - Sécurité JWT
**Pourquoi ce middleware :**
- **Sécurité :** Protège les routes sensibles
- **Automatisation :** Vérification automatique du token
- **Réutilisabilité :** Utilisable sur toutes les routes

**Fonctions principales :**
- `generateToken()` : Créer un JWT
- `verifyToken()` : Valider un JWT
- `authenticateToken()` : Middleware de vérification
- `requireAdmin()` : Vérification droits admin

#### **controllers/authController.js** - Logique Authentification
**Architecture MVC :** Couche Controller (logique métier)
**Pourquoi ce fichier :**
- **Séparation :** Logique séparée des routes
- **Maintenabilité :** Code organisé et lisible
- **Testabilité :** Fonctions isolées et testables

**Contrôleurs principaux :**
- `signup()` : Inscription utilisateur
- `login()` : Connexion utilisateur
- `getProfile()` : Récupération profil
- `updateProfile()` : Modification profil

#### **controllers/taskController.js** - Logique Tâches
**Contrôleurs CRUD :**
- `getTasks()` : Lister les tâches
- `createTask()` : Créer une tâche
- `updateTask()` : Modifier une tâche
- `deleteTask()` : Supprimer une tâche
- `getTaskStats()` : Statistiques

#### **routes/auth.js** - Routes Authentification
**Architecture MVC :** Couche View/Routes
**Pourquoi séparer les routes :**
- **Organisation :** Routes groupées par fonctionnalité
- **Middleware :** Application sélective des middlewares
- **Documentation :** Routes auto-documentées

**Routes disponibles :**
```
POST /api/auth/signup      # Inscription
POST /api/auth/login       # Connexion
GET  /api/auth/profile     # Profil (protégé)
PUT  /api/auth/profile     # Modifier profil (protégé)
```

#### **routes/tasks.js** - Routes Tâches
**Toutes les routes protégées par `authenticateToken`**
```
GET    /api/tasks          # Lister tâches
POST   /api/tasks          # Créer tâche
PUT    /api/tasks/:id      # Modifier tâche
DELETE /api/tasks/:id      # Supprimer tâche
GET    /api/tasks/stats    # Statistiques
```

---

## 🗄️ Base de Données MySQL

### Structure des Tables

#### Table `users`
```sql
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,  -- Hash bcrypt
    pseudo VARCHAR(50)
);
```

#### Table `tasks`
```sql
CREATE TABLE tasks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status ENUM('pending', 'in_progress', 'completed', 'Block') DEFAULT 'pending',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    due_date DATE,
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## 🔐 Sécurité et Authentification

### JWT (JSON Web Token)
**Pourquoi JWT :**
- **Stateless :** Pas de session côté serveur
- **Scalable :** Fonctionne avec plusieurs serveurs
- **Sécurisé :** Signature cryptée
- **Performance :** Pas de requête BDD à chaque vérification

### Flux d'Authentification
1. **Inscription/Connexion :** API génère un JWT
2. **Stockage :** Token sauvé dans localStorage
3. **Requêtes :** Token envoyé dans header `Authorization: Bearer <token>`
4. **Vérification :** Middleware vérifie le token à chaque requête

### Hachage des Mots de Passe
- **bcryptjs** avec salt rounds = 12
- **Jamais** de mot de passe en clair en base
- **Vérification** par comparaison de hash

---

## 🎨 Styles et Design

### Approche CSS
**Pourquoi cette approche :**
- **Modulaire :** Un fichier par composant logique
- **Réutilisable :** Classes communes entre pages
- **Maintenable :** Modifications centralisées

### Techniques Utilisées
- **Glassmorphism :** Effet de verre moderne
- **CSS Grid/Flexbox :** Layouts responsives
- **CSS Variables :** Thème cohérent
- **Animations CSS :** Transitions fluides
- **Mobile-first :** Design adaptatif

---

## 🚦 Démarrage du Projet

### 1. Configuration Base de Données
```sql
-- Créer la base de données
CREATE DATABASE task_manager;
USE task_manager;

-- Exécuter les scripts SQL des tables
-- (voir section Base de Données)
```

### 2. Configuration Backend
```bash
cd backend

# Créer le fichier .env
echo "DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=task_manager
JWT_SECRET=votre_secret_très_sécurisé_ici
JWT_EXPIRE=7d
PORT=5000" > .env

# Démarrer le serveur
npm run dev
```

### 3. Configuration Frontend
```bash
cd frontend
npm start
```

### 4. Test de l'Application
1. **Backend :** http://localhost:5000 (API)
2. **Frontend :** http://localhost:3000 (Interface)
3. **Test :** Inscription → Connexion → Création tâches

---

## 🔧 Scripts Utiles

### Backend
```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### Frontend
```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build"
  }
}
```

---

## 🐛 Debugging et Problèmes Courants

### Erreurs Fréquentes

#### Backend
- **"Unknown column 'created_at'"** → Colonne manquante en BDD
- **"JWT_SECRET manquant"** → Vérifier le fichier .env
- **"CORS Error"** → Ajouter `app.use(cors())` dans server.js

#### Frontend
- **"Cannot fetch"** → Vérifier que le backend tourne sur port 5000
- **"Token expired"** → Se reconnecter pour obtenir un nouveau token
- **"Routes not found"** → Vérifier react-router-dom installation

### Logs de Debug
- **Backend :** Console serveur avec emojis 📍🔍❌✅
- **Frontend :** Console navigateur (F12)
- **BDD :** Logs SQL avec paramètres

---

## 🚀 Fonctionnalités

### ✅ Implémentées
- [x] Authentification JWT complète
- [x] CRUD tâches avec validation
- [x] Interface responsive moderne
- [x] Sécurité et protection des routes
- [x] Statistiques en temps réel
- [x] Gestion des états et erreurs

### 🔄 Améliorations Possibles
- [ ] Recherche et filtres avancés
- [ ] Notifications push
- [ ] Mode sombre
- [ ] Export des tâches
- [ ] Partage de tâches entre utilisateurs
- [ ] Application mobile (React Native)

---

## 📚 Concepts Clés pour Retenir

### Architecture MVC
- **Model** (models/) : Gestion des données
- **View** (pages/) : Interface utilisateur  
- **Controller** (controllers/) : Logique métier

### Flux de Données
Frontend → API Routes → Controllers → Models → Database

### Sécurité
- Hash des mots de passe (bcrypt)
- Authentification stateless (JWT)
- Validation côté serveur
- Protection CORS

### Performance
- Requêtes optimisées SQL
- États React optimisés
- CSS moderne et léger
- Images et ressources optimisées

---

## 🎯 Conclusion

Ce projet démontre une architecture complète et professionnelle pour une application web moderne. La séparation des responsabilités, la sécurité JWT, et l'interface utilisateur moderne en font un excellent template pour d'autres projets.

**Technologies maîtrisées :**
- React (hooks, routing, state management)
- Node.js/Express (API REST, middleware)
- MySQL (relations, requêtes optimisées)
- JWT (authentification stateless)
- CSS moderne (glassmorphism, responsive)

**Utilisez ce README comme référence pour comprendre et reproduire l'architecture ! 🚀**