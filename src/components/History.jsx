import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

// Historique des tenues portées + stats simples + suggestion capsule.
export default function History() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [garments, setGarments] = useState([]);

  useEffect(() => {
    supabase.from("wear_history").select("*").eq("user_id", user.id)
      .order("worn_on", { ascending: false }).then(({ data }) => setHistory(data || []));
    supabase.from("garments").select("*").eq("user_id", user.id)
      .then(({ data }) => setGarments(data || []));
  }, []);

  const byWorn = [...garments].sort((a, b) => (b.worn_count || 0) - (a.worn_count || 0));
  const mostWorn = byWorn[0];
  const neverWorn = garments.filter((g) => !g.worn_count);
  const capsule = [...garments].sort((a, b) => (a.worn_count || 0) - (b.worn_count || 0)).slice(0, 3); // les moins portées

  return (
    <div className="history">
      <h2>Statistiques</h2>
      <div className="stats">
        <div><b>{history.length}</b> tenues portées</div>
        <div><b>{neverWorn.length}</b> jamais portées</div>
        {mostWorn && mostWorn.worn_count > 0 && <div>Pièce phare : <b>{mostWorn.name}</b> ({mostWorn.worn_count}×)</div>}
      </div>

      <h3>Garde-robe capsule — à ressortir</h3>
      <ul>
        {capsule.map((g) => (
          <li key={g.id}>
            <span className="swatch" style={{ background: g.color_hex }} /> {g.name} — portée {g.worn_count || 0} fois
          </li>
        ))}
      </ul>

      <h3>Historique</h3>
      <ul>
        {history.map((h) => (
          <li key={h.id}>{h.worn_on} · {h.occasion} · {h.garment_ids.length} pièces</li>
        ))}
      </ul>
    </div>
  );
}
