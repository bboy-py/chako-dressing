/* =====================================================================
 *  weather.js — météo du jour via OpenWeather
 *  On utilise l'endpoint CLASSIQUE GRATUIT /data/2.5/weather :
 *    • 60 appels/minute, 1 000 000 appels/mois
 *    • aucune carte bancaire requise
 *  (On évite One Call 3.0/4.0 qui exige une carte en garantie.)
 *
 *  ⚠️ Clé API : idéalement proxifiée par une Supabase Edge Function pour
 *  ne pas l'exposer. Pour un usage perso, une clé front bridée à 1000
 *  appels/jour dans le dashboard OpenWeather reste acceptable.
 *  On met en cache 30 min pour rester loin des limites (météo lente).
 * ===================================================================== */

const KEY = import.meta.env.VITE_OPENWEATHER_KEY;
const CACHE_MS = 30 * 60 * 1000;
let _cache = null; // { key, at, data }

export async function getWeather(lat, lon) {
  const ck = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  if (_cache && _cache.key === ck && Date.now() - _cache.at < CACHE_MS) return _cache.data;

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&lang=fr&appid=${KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    // 401 = clé inactive/incorrecte · 429 = quota minute dépassé
    throw new Error(`OpenWeather ${res.status}`);
  }
  const j = await res.json();
  const data = {
    temp: Math.round(j.main.temp),
    feels: Math.round(j.main.feels_like),
    rain: /rain|drizzle|thunderstorm|snow/i.test(j.weather?.[0]?.main || ""),
    label: j.weather?.[0]?.description || "",
    icon: j.weather?.[0]?.icon,
    city: j.name,
  };
  _cache = { key: ck, at: Date.now(), data };
  return data;
}

// Géolocalisation navigateur -> météo. Repli sur Paris si refusée.
export function getWeatherHere() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(getWeather(48.85, 2.35));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(getWeather(pos.coords.latitude, pos.coords.longitude)),
      () => resolve(getWeather(48.85, 2.35)),
      { timeout: 6000 }
    );
  });
}
