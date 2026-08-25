import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../hooks/useAuth";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ username: "", password: "", displayName: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { refresh } = useAuth();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post(`/auth/${mode}`, mode === "register" ? form : { username: form.username, password: form.password });
      await refresh();
      navigate("/home");
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function guest() {
    await api.post("/auth/guest");
    await refresh();
    navigate("/home");
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-dusk px-6">
      <div className="rise-in w-full max-w-sm space-y-6">
        <Link to="/" className="block text-center font-display text-2xl tracking-wide">Presence</Link>
        <div role="tablist" className="flex justify-center gap-2">
          {(["login", "register"] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 text-sm capitalize ${mode === m ? "bg-sea/20 text-sea" : "bg-veil/70 text-mist/55"}`}>
              {m === "login" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "register" && (
            <input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Display name (optional)" className="w-full rounded-xl border border-mist/15 bg-veil/60 p-3 outline-none placeholder:text-mist/35 focus:border-sea" />
          )}
          <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="Username" autoComplete="username" className="w-full rounded-xl border border-mist/15 bg-veil/60 p-3 outline-none placeholder:text-mist/35 focus:border-sea" />
          <input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="w-full rounded-xl border border-mist/15 bg-veil/60 p-3 outline-none placeholder:text-mist/35 focus:border-sea" />
          {error && <p role="alert" className="text-sm text-ember">{error}</p>}
          <button className="w-full rounded-xl bg-dawn py-3 font-medium text-dusk">{mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <button onClick={guest} className="w-full text-center text-sm text-mist/55 underline-offset-4 hover:text-sea hover:underline">
          Or sit as a guest
        </button>
      </div>
    </div>
  );
}
