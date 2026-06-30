import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { classifyGarment } from "../lib/tfClassifier";

// Garde-robe : upload photo -> reconnaissance locale -> stockage Supabase.
// Gestion de la disponibilité "propre" + bouton "tout remettre propre".
export default function Dressing() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(null); // pièce détectée en attente de validation
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const load = async () => {
    const { data } = await supabase.from("garments").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setItems(data || []);
  };
  useEffect(() => { load(); }, []);

  // 1) sélection d'une photo -> classification côté client (gratuit, local)
  const onFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    const img = await fileToImage(file);
    const res = await classifyGarment(img);           // TensorFlow.js / MobileNet
    setDraft({ file, ...res, name: res.label, category: res.category });
    setBusy(false);
  };

  // 2) validation : upload de la photo + insertion en base
  const confirm = async () => {
    const path = `${user.id}/${crypto.randomUUID()}.jpg`;
    await supabase.storage.from("garments").upload(path, draft.file, { contentType: draft.file.type });
    await supabase.from("garments").insert({
      user_id: user.id,
      name: draft.name,
      category: draft.category,
      detected_type: draft.label,
      color_name: draft.color_name,
      color_hex: draft.color_hex,
      color_family: draft.color_family,
      image_path: path,
      is_clean: true,
    });
    setDraft(null);
    load();
  };

  const toggleClean = async (it) => {
    await supabase.from("garments").update({ is_clean: !it.is_clean }).eq("id", it.id);
    load();
  };
  const allClean = async () => {
    await supabase.from("garments").update({ is_clean: true }).eq("user_id", user.id);
    load();
  };
  const fixCategory = async (it, category) => {
    await supabase.from("garments").update({ category }).eq("id", it.id);
    load();
  };
  const remove = async (it) => {
    if (it.image_path) await supabase.storage.from("garments").remove([it.image_path]);
    await supabase.from("garments").delete().eq("id", it.id);
    load();
  };

  return (
    <div className="dressing">
      <header>
        <h2>Ma garde-robe</h2>
        <button onClick={allClean}>Tout remettre propre</button>
      </header>

      <button onClick={() => fileRef.current.click()}>+ Ajouter une pièce</button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      {busy && <p>Analyse de l'image…</p>}

      {draft && (
        <div className="draft">
          <strong>Détecté : {draft.label} ({Math.round(draft.confidence * 100)}%)</strong>
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
            {["haut", "bas", "chaussure", "outer", "accessoire"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <button onClick={confirm}>Enregistrer</button>
        </div>
      )}

      <ul className="grid">
        {items.map((it) => (
          <li key={it.id} className={it.is_clean ? "" : "dirty"}>
            <div className="swatch" style={{ background: it.color_hex }} />
            <span>{it.name}</span>
            <select value={it.category} onChange={(e) => fixCategory(it, e.target.value)}>
              {["haut", "bas", "chaussure", "outer", "accessoire"].map((c) => <option key={c}>{c}</option>)}
            </select>
            <button onClick={() => toggleClean(it)}>{it.is_clean ? "Propre ✓" : "À laver"}</button>
            <button onClick={() => remove(it)}>Suppr.</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function fileToImage(file) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = URL.createObjectURL(file);
  });
}
