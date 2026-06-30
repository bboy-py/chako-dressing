import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { supabase } from "./lib/supabaseClient";
import Auth from "./components/Auth";
import Onboarding from "./components/Onboarding";
import Dressing from "./components/Dressing";
import OutfitGenerator from "./components/OutfitGenerator";
import History from "./components/History";
import Profile from "./components/Profile";

function Shell() {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [tab, setTab] = useState("tenue");

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => {
      setProfile(data);
      setNeedsOnboarding(!data?.styles?.length);    // pas encore complété
    });
  }, [user]);

  if (loading) return <div className="loading">Chargement…</div>;
  if (!user) return <Auth />;
  if (needsOnboarding) return <Onboarding onDone={() => setNeedsOnboarding(false)} />;

  return (
    <div className="app">
      <main>
        {tab === "tenue" && <OutfitGenerator profile={profile} />}
        {tab === "dressing" && <Dressing />}
        {tab === "stats" && <History />}
        {tab === "profil" && <Profile />}
      </main>
      <nav className="tabbar">
        {[["tenue", "Tenue"], ["dressing", "Dressing"], ["stats", "Stats"], ["profil", "Profil"]].map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
