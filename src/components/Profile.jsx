import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

const STYLES = ["casual", "streetwear", "classique", "sportswear", "chic"];

// Page de profil modifiable.
export default function Profile() {
  const { user, signOut } = useAuth();
  const [p, setP] = useState(null);

  useEffect(() => {
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => setP(data));
  }, []);

  if (!p) return <p>Chargement…</p>;
  const set = (patch) => setP({ ...p, ...patch });
  const toggleStyle = (s) => set({ styles: p.styles.includes(s) ? p.styles.filter((x) => x !== s) : [...p.styles, s] });
  const save = () => supabase.from("profiles").update({ ...p, updated_at: new Date() }).eq("id", user.id);

  return (
    <div className="profile">
      <h2>Mon profil</h2>
      <p>{user.email}</p>

      <label>Taille (cm) <input type="number" value={p.taille_cm || ""} onChange={(e) => set({ taille_cm: +e.target.value })} /></label>
      <label>Poids (kg) <input type="number" value={p.poids_kg || ""} onChange={(e) => set({ poids_kg: +e.target.value })} /></label>

      <fieldset>
        <legend>Styles</legend>
        {STYLES.map((s) => (
          <button key={s} className={p.styles?.includes(s) ? "on" : ""} onClick={() => toggleStyle(s)}>{s}</button>
        ))}
      </fieldset>

      <button className="primary" onClick={save}>Enregistrer</button>
      <button className="link" onClick={signOut}>Se déconnecter</button>
    </div>
  );
}
