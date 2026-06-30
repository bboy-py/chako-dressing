import { useState } from "react";
import { useAuth } from "../context/AuthContext";

// Inscription / connexion par email + mot de passe (Supabase Auth).
export default function Auth() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null); setBusy(true);
    const fn = mode === "signin" ? signIn : signUp;
    const { error } = await fn(email, password);
    setBusy(false);
    if (error) setErr(error.message);
    // En cas de succès, AuthContext met à jour la session et l'app bascule.
  };

  return (
    <div className="auth">
      <h1>Chako Dressing</h1>
      <p>{mode === "signin" ? "Connectez-vous à votre dressing." : "Créez votre dressing."}</p>
      <form onSubmit={submit}>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
        {err && <div className="error">{err}</div>}
        <button disabled={busy}>{busy ? "..." : mode === "signin" ? "Se connecter" : "Créer un compte"}</button>
      </form>
      <button className="link" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
        {mode === "signin" ? "Pas de compte ? Inscrivez-vous" : "Déjà un compte ? Connectez-vous"}
      </button>
    </div>
  );
}
