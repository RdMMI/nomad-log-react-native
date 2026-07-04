Bonjour, suite à une crise de panique lundi 29 juin, je n'ai pas pu assister au cours. Olivier (élève de la classe) m'a donc donné le code en fin de journée pour que je puisse initier le projet. J'ai repris ce code pour créer ce projet. C'est pour cela que l'on le voit dans les contributeurs sur GitHub. Le code d'Olivier sert juste à créer le projet, ensuite c'est moi qui ai tout fait bien sûr.

# 🚀 NomadLog - Documentation Technique

NomadLog est une application mobile de carnet de voyages permettant aux utilisateurs de documenter leurs souvenirs via des polaroïds géolocalisés.

## 🛠 Stack Technique
* **Framework :** React Native avec Expo (SDK 52+)
* **Navigation :** Expo Router
* **Backend & Base de données :** Supabase (Auth, Database, Storage)
* **État & Requêtes :** TanStack Query
* **Tests :** Jest & React Native Testing Library

---

## 📋 Prérequis

Avant de lancer le projet, assurez-vous d'avoir installé les éléments suivants :
* **Node.js** (version 20 ou supérieure recommandée)
* L'application mobile **Expo Go** installée sur votre smartphone (disponible sur iOS et Android)
* Un projet **Supabase** actif pour faire fonctionner le backend

---

## 🚀 Installation du projet

1. Cloner le dépôt Git sur votre machine locale.
2. Ouvrir un terminal à la racine du projet.
3. Installer les dépendances du projet avec la commande suivante :
   ```bash
   npm install
   ```
4. Créer un fichier `.env.local` à la racine du projet et y ajouter les variables d'environnement nécessaires pour Supabase :
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://vuxjkfjnxqewhqsxwkrs.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_29_--zsf-E3E0IF_nhSbpA_5jvCyZtX
   ```

---

## 📱 Lancement en développement (Test sur smartphone)

Pour tester l'application en conditions réelles sur votre propre téléphone, nous utilisons le serveur de développement d'Expo.

1. Lancer le serveur local avec la commande :
   ```bash
   npx expo start
   ```
2. Un grand QR Code va s'afficher directement dans votre terminal.
3. Sur votre smartphone, connectez-vous au même réseau Wi-Fi que votre ordinateur.
4. Ouvrez l'application Expo Go sur votre téléphone.
5. Scannez le QR code affiché à l'écran. L'application va se compiler et se lancer automatiquement sur votre appareil !

---

## 🧪 Exécution des Tests

L'application intègre une suite de tests unitaires et d'intégration (située dans le dossier `/tests`) pour garantir la robustesse des composants et de la logique métier (gestion des polaroïds, authentification, etc.).

* Pour exécuter l'ensemble de la suite de tests, utilisez la commande :
   ```bash
   npx jest
   ```

---

## 🏗 Architecture du Projet

* `/app` : Contient la logique de navigation (Expo Router) et les écrans principaux.
* `/contexts` : Gestion des états globaux de l'application (ex: Contexte d'authentification).
* `/lib` : Fichiers de configuration externe (Initialisation du client Supabase).
* `/components` : Composants graphiques réutilisables (PolaroidCard, PolaroidList, etc.).
* `/tests` : Fichiers de tests séparés du code de production pour optimiser le build final.

---

## 📦 Plan de Publication (Voie A)

Ce projet est configuré pour être compilé via EAS (Expo Application Services) afin de générer une archive de production pour le Play Store. Le fichier `app.json` et les dépendances ont été optimisés pour un déploiement Android propre.

* Commande de build utilisée pour générer l'archive `.aab` :
   ```bash
   eas build -p android --profile production
   ```
