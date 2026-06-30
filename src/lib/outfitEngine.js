/* =====================================================================
 *  outfitEngine.js — moteur de génération de tenues 100 % local
 *  Aucune IA payante : règles de style, théorie des couleurs, météo.
 *  Entrée : garments[] (depuis Supabase), occasion, weather, profil.
 *  Sortie : { outer, haut, bas, chaussure, accessoire, sig, score }
 * ===================================================================== */

const OCC_STYLE = {
  travail: ["classique", "chic"],
  soiree:  ["chic", "classique"],
  casual:  ["casual", "streetwear"],
  sport:   ["sportswear"],
};

// Duos complémentaires acceptables ; tout autre choc de couleurs vives est pénalisé.
const COMPLEMENT = { rouge: "vert", vert: "rouge", bleu: "orange", orange: "bleu", jaune: "violet", violet: "jaune" };

function colorScore(items) {
  const fams = items.filter(Boolean).filter((i) => i.color_family !== "neutre").map((i) => i.color_family);
  const uniq = [...new Set(fams)];
  if (uniq.length <= 1) return 6;                                   // tonal ou neutre : net
  if (uniq.length === 2 && COMPLEMENT[uniq[0]] === uniq[1]) return 2;
  return -5;
}

function scoreOutfit(set, occ, weather, userStyles) {
  const pieces = [set.outer, set.haut, set.bas, set.chaussure].filter(Boolean);
  let s = colorScore(pieces);
  const needOuter = weather.temp <= 13 || weather.rain;
  const hot = weather.temp >= 23;

  for (const i of pieces) {
    if ((i.occasions || []).includes(occ)) s += 2; else s -= 1.5;
    if ((i.styles || []).some((x) => userStyles.includes(x))) s += 1;
    if ((i.styles || []).some((x) => OCC_STYLE[occ].includes(x))) s += 1.5;
    if (hot && i.warmth === 2) s -= 3;
    if (weather.temp <= 6 && i.warmth === 0) s -= 1.5;
    s += Math.max(0, 1.5 - (i.worn_count || 0) * 0.2);             // favorise la rotation
  }
  if (needOuter) s += set.outer ? 3 : -4;
  if (!needOuter && set.outer && hot) s -= 3;
  if (occ === "sport" && set.chaussure && !isSportShoe(set.chaussure)) s -= 4;
  return s;
}

const isSportShoe = (shoe) =>
  (shoe.styles || []).includes("sportswear") || /basket|running|sneaker|sport/i.test(shoe.name || "");

const sigOf = (o) =>
  [o.outer, o.haut, o.bas, o.chaussure, o.accessoire].filter(Boolean).map((i) => i.id).sort().join("-");

/**
 * Génère la meilleure tenue cohérente parmi les vêtements PROPRES.
 * @param {Array}  garments        garde-robe complète (objets de la table garments)
 * @param {string} occasion        'travail' | 'casual' | 'soiree' | 'sport'
 * @param {object} weather         { temp:number, rain:boolean }
 * @param {string[]} userStyles    styles préférés du profil
 * @param {string[]} recentSigs    signatures récentes à éviter (anti-répétition)
 */
export function generateOutfit(garments, occasion, weather, userStyles = [], recentSigs = []) {
  const clean = garments.filter((g) => g.is_clean);
  const byCat = (c) => clean.filter((g) => g.category === c);
  const tops = byCat("haut"), bottoms = byCat("bas"), shoes = byCat("chaussure");
  const outers = [null, ...byCat("outer")], accs = [null, ...byCat("accessoire")];

  if (!tops.length || !bottoms.length || !shoes.length) {
    return { error: "missing_basics" }; // pas assez de pièces propres
  }

  const combos = [];
  for (const haut of tops)
    for (const bas of bottoms)
      for (const chaussure of shoes)
        for (const outer of outers) {
          const base = { outer, haut, bas, chaussure };
          let best = { ...base, accessoire: null, score: scoreOutfit(base, occasion, weather, userStyles) };
          for (const a of accs) {
            if (!a) continue;
            const cand = { ...base, accessoire: a };
            const sc = scoreOutfit(cand, occasion, weather, userStyles);
            if (sc > best.score) best = { ...cand, score: sc };
          }
          combos.push(best);
        }

  combos.sort((a, b) => b.score - a.score);
  const fresh = combos.filter((o) => !recentSigs.includes(sigOf(o)));
  const pool = (fresh.length ? fresh : combos).slice(0, 5);        // diversité : top 5
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return { ...chosen, sig: sigOf(chosen) };
}
