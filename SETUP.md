# Chako Dressing — Démarrage pas à pas (déploiement direct sur Vercel)

Prérequis : **Node.js** (LTS, nodejs.org) + comptes gratuits **Supabase**,
**OpenWeather**, **GitHub** et **Vercel**.
Vérifier Node : `node --version` doit afficher un numéro.

---

## 1. Récupérer le projet
Décompresser `chako-dressing.zip` → dossier `chako-dressing`.

## 2. Créer le projet Supabase
1. supabase.com → **New project**
2. Nom + mot de passe de base (le noter) + région proche → **Create**
3. Attendre ~2 min.

## 3. Installer la base de données
1. Supabase → **SQL Editor**
2. Copier tout le contenu de `supabase/schema.sql`
3. Coller → **Run** → « Success »
4. **Authentication → Providers → Email** : activé.
   Pour tester vite : désactiver « Confirm email ».

## 4. Récupérer les 3 clés
- Supabase → **Project Settings → API** : `Project URL` + clé `anon public`
- openweathermap.org → compte → **API keys** → ta clé (1–2 h pour s'activer)

> Tu NE colles PAS les clés dans un fichier `.env` ici :
> en déploiement Vercel, elles vont directement dans Vercel (étape 7).
> Garde simplement les 3 valeurs sous la main.

## 5. Envoyer le projet sur GitHub
Terminal dans le dossier `chako-dressing` :
```bash
git init
git add .
git commit -m "chako dressing"
```
Créer un dépôt vide sur github.com (bouton **New**, ne rien cocher), puis :
```bash
git remote add origin https://github.com/TON-COMPTE/chako-dressing.git
git push -u origin main
```
Un fichier `.gitignore` est inclus : il empêche `.env` et `node_modules`
de partir sur GitHub. Tes clés restent privées.

## 6. Déployer sur Vercel
1. vercel.com → connexion avec GitHub (gratuit)
2. **Add New Project** → choisir le dépôt `chako-dressing`
3. Vercel détecte Vite automatiquement → **Deploy**

## 7. Coller les 3 clés dans Vercel  ⚠️ étape clé
Projet Vercel → **Settings → Environment Variables**, ajouter :
```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_OPENWEATHER_KEY
```
Puis **Deployments → Redeploy** pour les prendre en compte.
Sans ça, le site s'affiche mais l'inscription et la météo ne marchent pas.

## 8. Autoriser l'URL dans Supabase
Une fois l'URL obtenue (ex. https://chako-dressing.vercel.app) :
Supabase → **Authentication → URL Configuration** → ajouter cette URL
dans **Redirect URLs** et **Site URL**. Sinon la connexion est refusée en ligne.

→ Ton app est en ligne. Tu peux l'ouvrir depuis ton téléphone.

---

## (Optionnel) Tester en local avant de déployer
Si un jour tu veux lancer sur ta machine : copier `.env.example` en `.env`,
y coller les 3 clés, puis `npm install && npm run dev`.

## Rappels tiers gratuits
- Vercel : gratuit, **usage non commercial** · 100 Go bande passante/mois
- Supabase : projet **mis en pause après 7 j d'inactivité** (réveil manuel)
- OpenWeather : rester sur `/data/2.5` (pas de carte bancaire)
- TensorFlow.js : reconnaissance approximative → correction manuelle prévue
