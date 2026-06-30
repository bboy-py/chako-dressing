import { createClient } from "@supabase/supabase-js";

// Variables d'environnement (voir .env.example). Avec Vite : VITE_*
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.warn("Supabase non configuré : ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans .env");
}

// La clé "anon" est publique par design : la sécurité repose sur la Row Level
// Security définie dans supabase/schema.sql, pas sur le secret de la clé.
export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
