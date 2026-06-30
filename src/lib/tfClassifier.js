/* =====================================================================
 *  tfClassifier.js — reconnaissance d'image 100 % gratuite et locale
 *  TensorFlow.js + MobileNet (modèle pré-entraîné ImageNet).
 *  Tout s'exécute dans le navigateur : aucune clé API, aucun coût,
 *  aucune photo envoyée à un serveur.
 *
 *  npm i @tensorflow/tfjs @tensorflow-models/mobilenet
 *
 *  ⚠️ Limite de précision : MobileNet est entraîné sur les 1000 classes
 *  génériques d'ImageNet. Il reconnaît bien "jersey, T-shirt", "jean",
 *  "running shoe", "sandal", "suit", "cardigan", "sweatshirt"... mais
 *  pas finement chaque vêtement. On mappe donc ses labels vers nos
 *  catégories, et l'utilisateur peut TOUJOURS corriger (cf. UI).
 * ===================================================================== */

import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";

let _model = null;
// Le modèle (~16 Mo) est chargé une seule fois puis mis en cache mémoire.
async function getModel() {
  if (!_model) {
    await tf.ready();
    _model = await mobilenet.load({ version: 2, alpha: 1.0 });
  }
  return _model;
}

// Mappage des labels ImageNet -> nos catégories de garde-robe.
const LABEL_MAP = [
  { rx: /(running shoe|sneaker|loafer|sandal|clog|cowboy boot|boot|shoe)/i, category: "chaussure" },
  { rx: /(jean|trouser|sweatpant|pajama|short|skirt|miniskirt)/i,           category: "bas" },
  { rx: /(suit|trench coat|fur coat|coat|cloak|poncho|cardigan|kimono)/i,   category: "outer" },
  { rx: /(jersey|t-shirt|sweatshirt|sweater|jersey|maillot|wool)/i,         category: "haut" },
  { rx: /(sunglass|sunglasses|hat|cap|bow tie|necklace|watch|scarf|tie|bag|wallet)/i, category: "accessoire" },
];

function mapCategory(predictions) {
  for (const p of predictions) {
    for (const m of LABEL_MAP) if (m.rx.test(p.className)) return { category: m.category, label: p.className, confidence: p.probability };
  }
  // défaut prudent : on tombe sur "haut", l'utilisateur corrigera
  return { category: "haut", label: predictions[0]?.className || "vêtement", confidence: predictions[0]?.probability || 0 };
}

/**
 * Analyse une image (HTMLImageElement ou HTMLCanvasElement) et renvoie
 * la catégorie probable, le label brut, la confiance et la couleur dominante.
 */
export async function classifyGarment(imgEl) {
  const model = await getModel();
  const predictions = await model.classify(imgEl, 3); // top 3
  const mapped = mapCategory(predictions);
  const color = dominantColor(imgEl);
  return { ...mapped, ...color, raw: predictions };
}

/* ---- couleur dominante : moyenne pondérée sur un canvas réduit ---- */
function dominantColor(imgEl) {
  const cv = document.createElement("canvas");
  const w = (cv.width = 32), h = (cv.height = 32);
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(imgEl, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;          // ignore les pixels transparents
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
  r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
  const hex = "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return { color_hex: hex, color_name: nameColor(r, g, b), color_family: familyOf(r, g, b) };
}

function familyOf(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  if (sat < 0.18) return "neutre";                       // gris / noir / blanc / beige
  if (r > g && r > b) return g > b ? "orange" : "rouge";
  if (g > r && g > b) return "vert";
  if (b > r && b > g) return "bleu";
  return "neutre";
}
function nameColor(r, g, b) {
  const l = (r + g + b) / 3;
  const fam = familyOf(r, g, b);
  if (fam === "neutre") return l > 200 ? "blanc" : l < 60 ? "noir" : l < 130 ? "gris foncé" : "gris/beige";
  return fam;
}

/* ---------------------------------------------------------------------
 *  ALTERNATIVE (fallback) : Google Cloud Vision API
 *  À n'utiliser que si la précision de MobileNet est insuffisante.
 *  Tier gratuit : 1000 unités / fonctionnalité / mois (Label Detection),
 *  puis ~1,50 $ / 1000 images. Nécessite un compte GCP + carte bancaire,
 *  et la clé DOIT rester côté serveur (Edge Function), jamais dans le front.
 *
 *  // exemple d'appel depuis une Supabase Edge Function :
 *  // POST https://vision.googleapis.com/v1/images:annotate?key=SERVER_KEY
 *  // body: { requests:[{ image:{content: base64}, features:[{type:'LABEL_DETECTION'}] }] }
 * ------------------------------------------------------------------- */
