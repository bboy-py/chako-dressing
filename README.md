# Chako Dressing — Kit de production

Application web React : garde-robe virtuelle + générateur de tenues basé sur des règles.
100 % construit sur des outils gratuits / tiers gratuits.

## Stack
- **React 18 + Vite** (frontend, mobile-first)
- **Supabase** (Auth + base Postgres + Storage photos) — tier gratuit
- **TensorFlow.js + MobileNet** (reconnaissance d'image côté client, sans clé, sans coût)
- **OpenWeather** (météo, endpoint classique gratuit `/data/2.5/weather`)
- Styles maison légers (pas de dépendance CSS lourde)

## Arborescence
```
chako-dressing/
├── index.html
├── package.json
├── vite.config.js
├── .env.example              → à copier en .env
├── supabase/
│   └── schema.sql            → à exécuter dans Supabase SQL Editor
└── src/
    ├── main.jsx
    ├── App.jsx               → routing auth → onboarding → tabs
    ├── index.css
    ├── lib/
    │   ├── supabaseClient.js
    │   ├── outfitEngine.js   → moteur de tenues (règles + couleurs)
    │   ├── tfClassifier.js   → TensorFlow.js / MobileNet + couleur dominante
    │   └── weather.js        → OpenWeather + cache 30 min + géoloc
    ├── context/
    │   └── AuthContext.jsx   → session utilisateur
    └── components/
        ├── Auth.jsx
        ├── Onboarding.jsx
        ├── Dressing.jsx      → upload, reconnaissance, propre/sale
        ├── OutfitGenerator.jsx
        ├── History.jsx       → stats + capsule
        └── Profile.jsx
```

## Installation
```bash
npm install
cp .env.example .env       # puis remplir les 3 valeurs
npm run dev
```

## Configuration (.env)
```
VITE_SUPABASE_URL=...        # Supabase → Project Settings → API
VITE_SUPABASE_ANON_KEY=...   # idem (clé "anon public")
VITE_OPENWEATHER_KEY=...     # openweathermap.org → API keys
```

## Mise en route Supabase
1. Créer un projet sur supabase.com (gratuit).
2. SQL Editor → coller et exécuter `supabase/schema.sql`
   (crée les tables, les politiques RLS « propriétaire seulement », le bucket
   `garments` privé, et le trigger qui crée le profil à l'inscription).
3. Authentication → Providers → Email : activé par défaut.
   Pour tester vite, désactiver « Confirm email ».

## Limites des tiers gratuits (à connaître)
| Service | Gratuit | Risque principal |
|---|---|---|
| Supabase | 500 Mo DB · 1 Go Storage · 5 Go egress/mois · 50 000 MAU | **Le projet se met en pause après 7 j d'inactivité** — à réveiller manuellement |
| OpenWeather | 60 appels/min · 1 000 000/mois (endpoint `/data/2.5`) | Ne **pas** utiliser One Call 3.0 (exige une carte bancaire) |
| TensorFlow.js / MobileNet | 100 % gratuit, côté client | Reconnaissance approximative → correction manuelle prévue |
| Google Vision (option) | 1 000 unités/mois puis ~1,50 $/1000 | Carte bancaire requise, clé à garder côté serveur |

Voir le détail et l'analyse de montée en charge dans la réponse d'accompagnement.
