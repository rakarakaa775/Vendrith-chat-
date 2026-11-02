"use client";

import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "../../lib/supabase/browser";

type Mode = "sign-in" | "sign-up" | "forgot-password";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "forgot-password") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`
        });
        if (resetError) throw resetError;
        setNotice("If an account exists for this email, a password recovery link has been requested. Check your inbox and spam folder.");
        return;
      }
      const result = mode === "sign-in"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/` } });
      if (result.error) throw result.error;
      if (mode === "sign-up" && !result.data.session) {
        setNotice("Registration received. Check your test email inbox to confirm your account, then sign in."); return;
      }
      window.location.assign("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed. Please try again.");
    } finally { setBusy(false); }
  }

  const title = mode === "sign-in" ? "Welcome back" : mode === "sign-up" ? "Create a test account" : "Reset your password";
  return (
    <main className="auth-page"><section className="auth-card">
      <div className="auth-brand"><span>V</span><div><strong>VENDRITH</strong><small>PLAYER MESSENGER</small></div></div>
      <p className="auth-eyebrow">NON-PRODUCTION TEST ENVIRONMENT</p><h1>{title}</h1>
      <p className="auth-description">{mode === "forgot-password" ? "Enter the email address for your dedicated non-production test account. We will request a recovery link." : "Sign in with a dedicated test account. This environment is separate from your production World of Vendrith account."}</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        {mode !== "forgot-password" && <label>Password<input type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
        {error && <p className="auth-feedback" role="alert">{error}</p>}
        {notice && <p className="auth-feedback" role="status">{notice}</p>}
        <button type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create test account" : "Send recovery link"}</button>
      </form>
      {mode === "sign-in" && <button className="auth-switch" type="button" onClick={() => { setMode("forgot-password"); setError(""); setNotice(""); }}>Forgot password?</button>}
      <button className="auth-switch" type="button" onClick={() => { setMode(mode === "sign-up" ? "sign-in" : "sign-up"); setError(""); setNotice(""); }}>{mode === "sign-up" ? "Already registered? Sign in" : mode === "forgot-password" ? "Back to sign in" : "Need a test account? Create one"}</button>
    </section></main>
  );
}
