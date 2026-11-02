"use client";

import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "../../lib/supabase/browser";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      const { error: updateError } = await createSupabaseBrowserClient().auth.updateUser({ password });
      if (updateError) throw updateError;
      setSuccess(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Password could not be updated. Request a new recovery link.");
    } finally { setBusy(false); }
  }

  return <main className="auth-page"><section className="auth-card">
    <div className="auth-brand"><span>V</span><div><strong>VENDRITH</strong><small>PLAYER MESSENGER</small></div></div>
    <p className="auth-eyebrow">NON-PRODUCTION TEST ENVIRONMENT</p><h1>Choose a new password</h1>
    {success ? <><p className="auth-description" role="status">Your non-production test account password has been updated. You can now return to the sign-in screen.</p><a className="auth-back" href="/login">Back to sign in</a></> : <>
      <p className="auth-description">Use at least 8 characters. This changes only the non-production test account password.</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>
        {error && <p className="auth-feedback" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
      </form>
    </>}
  </section></main>;
}
