import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

const STYLES = ["casual", "streetwear", "classique", "sportswear", "chic"];
const MORPHS = ["V", "A", "H", "O", "X"];

// Collecte taille, poids, morphologie, carnation, genre, styles -> table profiles.
export default function Onboarding({ onDone }) {
  const { user } = useAuth();
  const [f, setF] = useState({ taille_cm: 175, poids_kg: 70, morphologie: "H", carnation: "medium", genre: "neutre", styles: [] });
  const set = (p) => setF((x) => ({ ...x, ...p }));
  const toggleStyle = (s) => set({ styles: f.styles.includes(s) ? f.styles.filter((x) => x !== s) : [...f.styles, s] });

  const save = async () => {
    await supabase.from("profiles").update({ ...f, updated_at: new Date() }).eq("id", user.id);
    onDone();
  };

  return (
    <div className="onboarding">
      <h2>Votre profil style</h2>

      <label>Taille (cm)
        <input type="number" value={f.taille_cm} onChange={(e) => set({ taille_cm: +e.target.value })} />
      </label>
      <label>Poids (kg)
        <input type="number" value={f.poids_kg} onChange={(e) => set({ poids_kg: +e.target.value })} />
      </label>

      <fieldset>
        <legend>Morphologie</legend>
        {MORPHS.map((m) => (
          <button key={m} className={f.morphologie === m ? "on" : ""} onClick={() => set({ morphologie: m })}>{m}</button>
        ))}
      </fieldset>

      <fieldset>
        <legend>Carnation</legend>
        {["light", "medium", "tan", "deep"].map((c) => (
          <button key={c} className={f.carnation === c ? "on" : ""} onClick={() => set({ carnation: c })}>{c}</button>
        ))}
      </fieldset>

      <fieldset>
        <legend>Genre</legend>
        {["femme", "homme", "neutre"].map((g) => (
          <button key={g} className={f.genre === g ? "on" : ""} onClick={() => set({ genre: g })}>{g}</button>
        ))}
      </fieldset>

      <fieldset>
        <legend>Styles préférés</legend>
        {STYLES.map((s) => (
          <button key={s} className={f.styles.includes(s) ? "on" : ""} onClick={() => toggleStyle(s)}>{s}</button>
        ))}
      </fieldset>

      <button className="primary" disabled={!f.styles.length} onClick={save}>Entrer dans mon dressing</button>
    </div>
  );
}
