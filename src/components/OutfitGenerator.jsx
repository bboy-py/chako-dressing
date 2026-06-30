import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { generateOutfit } from "../lib/outfitEngine";
import { getWeatherHere } from "../lib/weather";

const OCCASIONS = ["travail", "casual", "soiree", "sport"];

// Cœur de l'app : compose une tenue parmi les pièces propres.
export default function OutfitGenerator({ profile }) {
  const { user } = useAuth();
  const [garments, setGarments] = useState([]);
  const [weather, setWeather] = useState({ temp: 18, rain: false, label: "—" });
  const [occasion, setOccasion] = useState("casual");
  const [outfit, setOutfit] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    supabase.from("garments").select("*").eq("user_id", user.id).then(({ data }) => setGarments(data || []));
    getWeatherHere().then(setWeather).catch(() => {});
  }, []);

  const generate = (avoid = false) => {
    const recentSigs = avoid && outfit ? [outfit.sig, ...recent].slice(0, 6) : recent;
    const o = generateOutfit(garments, occasion, weather, profile?.styles || [], recentSigs);
    if (o.error) { setOutfit(o); return; }
    setOutfit(o);
    setRecent((r) => [o.sig, ...r].slice(0, 6));
  };

  // "Je la porte" : +1 worn_count, pièces -> au linge, ligne d'historique.
  const wearIt = async () => {
    const pieces = [outfit.outer, outfit.haut, outfit.bas, outfit.chaussure, outfit.accessoire].filter(Boolean);
    const ids = pieces.map((p) => p.id);
    await Promise.all(pieces.map((p) =>
      supabase.from("garments").update({ worn_count: (p.worn_count || 0) + 1, is_clean: false }).eq("id", p.id)
    ));
    await supabase.from("wear_history").insert({ user_id: user.id, garment_ids: ids, occasion, weather_temp: weather.temp });
    setOutfit(null);
  };

  const like = async () => {
    const ids = [outfit.outer, outfit.haut, outfit.bas, outfit.chaussure, outfit.accessoire].filter(Boolean).map((p) => p.id);
    await supabase.from("outfits").insert({ user_id: user.id, garment_ids: ids, occasion, liked: true });
  };

  const share = async () => {
    const pieces = [outfit.outer, outfit.haut, outfit.bas, outfit.chaussure, outfit.accessoire].filter(Boolean);
    const text = "Ma tenue Chako : " + pieces.map((p) => p.name).join(" · ");
    if (navigator.share) await navigator.share({ text });
    else await navigator.clipboard.writeText(text);
  };

  return (
    <div className="generator">
      <div className="weather">{weather.label} · {weather.temp}°</div>

      <div className="occasions">
        {OCCASIONS.map((o) => (
          <button key={o} className={occasion === o ? "on" : ""} onClick={() => setOccasion(o)}>{o}</button>
        ))}
      </div>

      {!outfit && <button className="primary" onClick={() => generate(false)}>Générer une tenue</button>}

      {outfit?.error === "missing_basics" && (
        <p>Marquez au moins un haut, un bas et une paire de chaussures comme propres.</p>
      )}

      {outfit && !outfit.error && (
        <>
          <div className="lookbook">
            {["outer", "haut", "bas", "chaussure", "accessoire"].map((slot) =>
              outfit[slot] ? (
                <div key={slot} className="piece">
                  <div className="swatch" style={{ background: outfit[slot].color_hex }} />
                  <span>{outfit[slot].name}</span>
                </div>
              ) : null
            )}
          </div>
          <div className="actions">
            <button onClick={like}>♥ J'aime</button>
            <button onClick={share}>Partager</button>
            <button onClick={() => generate(true)}>Autre proposition</button>
            <button className="primary" onClick={wearIt}>Je la porte aujourd'hui</button>
          </div>
        </>
      )}
    </div>
  );
}
