"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "../../../lib/supabase/browser";
import { getSupabaseConfig } from "../../../lib/supabase/config";
import { useLanguage } from "../../../lib/language";

function formatSessionTimestamp(value: string) {
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : value + "Z";
  return new Date(normalized).toLocaleString();
}

type AccountSession = {
  id: string;
  created_at: string;
  updated_at: string;
  refreshed_at: string | null;
  user_agent: string | null;
  tag: string | null;
  is_current: boolean;
};

export default function AccountSettingsClient() {
  const { t } = useLanguage();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [sessions, setSessions] = useState<AccountSession[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deletionPassword, setDeletionPassword] = useState("");
  const [exportPassword, setExportPassword] = useState("");
  const [deletionConfirmation, setDeletionConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("Loading account security details…");

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      supabase.auth.getUser(),
      supabase.auth.getSession(),
      supabase.rpc("chat_list_my_sessions")
    ]).then(([userResult, sessionResult, sessionsResult]) => {
      if (cancelled) return;
      if (userResult.error) setError(userResult.error.message);
      else setEmail(userResult.data.user?.email ?? "");
      if (sessionResult.error) setError(sessionResult.error.message);
      else setExpiresAt(sessionResult.data.session?.expires_at ?? null);
      if (sessionsResult.error) setError(sessionsResult.error.message);
      else setSessions((sessionsResult.data ?? []) as AccountSession[]);
      setNotice("Authenticated account and session inventory loaded.");
    }).catch((cause) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load account security details.");
    });
    return () => { cancelled = true; };
  }, [supabase]);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!currentPassword) { setError("Enter your current password to confirm this change."); return; }
    if (password.length < 12) { setError("Use at least 12 characters for the new password."); return; }
    if (password !== confirmPassword) { setError("The password confirmation does not match."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password, current_password: currentPassword });
      if (updateError) throw updateError;
      setCurrentPassword(""); setPassword(""); setConfirmPassword("");
      setNotice("Password updated for this account.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update password."); }
    finally { setBusy(false); }
  }

  async function exportPersonalData() {
    if (busy) return;
    if (!exportPassword) { setError("Enter your current password to confirm the export."); return; }
    setBusy(true); setError(""); setNotice("Reauthenticating and preparing your personal data export…");
    try {
      const { data, error: reauthError } = await supabase.auth.signInWithPassword({ email, password: exportPassword });
      if (reauthError || !data.session?.access_token) throw new Error("Reauthentication failed. Check your current password.");
      const config = getSupabaseConfig();
      if (!config) throw new Error("The Non-Production Chat service is not configured.");
      const response = await fetch(`${config.url}/functions/v1/export-chat-account`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          apikey: config.publishableKey,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const messages: Record<string, string> = {
          recent_sign_in_required: "Sign in again with your password, then retry the export.",
          export_limit_exceeded: "This account has too much data for one export. Contact support for a managed export.",
          export_unavailable: "The export service is temporarily unavailable. Try again later.",
        };
        throw new Error(messages[payload?.error] ?? "Could not create the personal data export.");
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? "vendrith-chat-export.json";
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl; anchor.download = filename;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setExportPassword("");
      setNotice("Your personal data export was downloaded. Keep the file private and delete it when no longer needed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not export personal data.");
    } finally { setBusy(false); }
  }

  async function deleteAccount() {
    if (busy) return;
    if (deletionConfirmation !== "DELETE MY VENDRITH ACCOUNT") {
      setError("Type DELETE MY VENDRITH ACCOUNT exactly to confirm.");
      return;
    }
    if (!deletionPassword) { setError("Enter your current password to reauthenticate."); return; }
    if (!window.confirm("Permanently delete this Vendrith Chat account? Your messages remain visible to other participants as Deleted account. Your uploaded attachments, profile, friends, and sessions will be removed. This cannot be undone.")) return;

    setBusy(true); setError(""); setNotice("Reauthenticating and preparing account deletion…");
    try {
      const { error: reauthError } = await supabase.auth.signInWithPassword({ email, password: deletionPassword });
      if (reauthError) throw new Error("Reauthentication failed. Check your current password.");
      const { data, error: invokeError } = await supabase.functions.invoke("delete-chat-account", {
        body: { confirmation: "DELETE MY VENDRITH ACCOUNT" },
      });
      if (invokeError) {
        let message = invokeError.message;
        if (invokeError.context instanceof Response) {
          const payload = await invokeError.context.json().catch(() => null);
          if (typeof payload?.error === "string") {
            const messages: Record<string, string> = {
              transfer_group_ownership_before_deletion: "Transfer ownership of every group you own before deleting this account.",
              shared_auth_identity_has_world_data: "This Auth account also owns World of Vendrith data. Deletion is blocked to protect that data; Chat and World accounts must be separated first.",
              recent_sign_in_required: "Sign in again with your password, then retry account deletion.",
              storage_remove_failed: "An uploaded file could not be removed. Your account was not fully deleted; retry after the storage issue is resolved.",
            };
            message = messages[payload.error] ?? payload.error;
          }
        }
        throw new Error(message);
      }
      if (data?.status !== "completed") throw new Error("Deletion did not reach its completed state. Contact support before retrying.");
      await supabase.auth.signOut({ scope: "local" });
      window.location.assign("/?account-deleted=1");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not complete account deletion.");
      setNotice("Account deletion did not complete. If the server reports a retryable failure, try again after resolving the reported issue.");
    } finally { setBusy(false); }
  }

  async function signOutOtherSessions() {
    if (busy) return;
    if (!window.confirm("Sign out every other session for this account? This current session will remain signed in.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
      if (signOutError) throw signOutError;
      setSessions((current) => current.filter((session) => session.is_current));
      setNotice("Other refresh-token sessions were revoked. Previously issued access tokens can remain valid until they expire.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not revoke other sessions."); }
    finally { setBusy(false); }
  }

  return <main id="main-content" tabIndex={-1} className="account-settings-page">
    <header className="community-header"><div><p className="auth-eyebrow">VENDRITH CHAT SECURITY</p><h1>{t("accountSessions")}</h1><p>Manage the password and active sign-in sessions for this Non-Production Chat account.</p></div><div className="community-header-actions"><a href="/">{t("backToChat")}</a></div></header>
    <section className="account-settings-card">
      <h2>Current account</h2><p><strong>Email:</strong> {email || "Unavailable"}</p><p><strong>Current session expires:</strong> {expiresAt ? new Date(expiresAt * 1000).toLocaleString() : "Unavailable"}</p>
      <p className="community-profile-note">Session inventory is loaded by an authenticated server-side database function scoped to your Auth UUID. Tokens and IP addresses are never displayed.</p>
      <div className="account-session-list" aria-label="Signed-in sessions">
        <h3>Signed-in devices ({sessions.length})</h3>
        {sessions.length === 0 && <p>No active sessions were returned.</p>}
        {sessions.map((session) => <article className="account-session-item" key={session.id}>
          <div><strong>{session.is_current ? "This device" : "Other session"}</strong>{session.tag && <span> · {session.tag}</span>}</div>
          <p>{session.user_agent || "Device and browser details unavailable"}</p>
          <p>Signed in: {new Date(session.created_at).toLocaleString()}</p>
          <p>Last refreshed: {session.refreshed_at ? formatSessionTimestamp(session.refreshed_at) : "Not reported"}</p>
          <p>Session record updated: {new Date(session.updated_at).toLocaleString()}</p>
        </article>)}
      </div>
      <button type="button" className="community-danger-button" disabled={busy || sessions.every((session) => session.is_current)} onClick={() => void signOutOtherSessions()}>Sign out all other sessions</button>
    </section>
    <section className="account-settings-card">
      <h2>{t("changePassword")}</h2>
      <form className="account-password-form" onSubmit={updatePassword}>
        <label>{t("currentPassword")}<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
        <label>{t("newPassword")}<input type="password" autoComplete="new-password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <label>{t("confirmPassword")}<input type="password" autoComplete="new-password" minLength={12} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
        <button type="submit" disabled={busy || !currentPassword || !password || !confirmPassword}>{busy ? "Saving…" : t("updatePassword")}</button>
      </form>
    </section>
    <section className="account-settings-card">
      <h2>Export personal data</h2>
      <p>Download a JSON copy of your Chat profile, conversation membership and metadata, messages you authored, relationships, notifications, reactions, pins, invitation activity, submitted reports, and uploaded-file metadata. Other people’s messages and private profile data, attachment bytes, credentials, and World of Vendrith game data are excluded.</p>
      <p className="community-profile-note">Export requires your current password and a recent sign-in. The file is generated for this request and is not stored as a persistent download link.</p>
      <label>{t("currentPassword")}<input type="password" autoComplete="current-password" value={exportPassword} onChange={(event) => setExportPassword(event.target.value)} /></label>
      <button type="button" disabled={busy || !exportPassword} onClick={() => void exportPersonalData()}>{busy ? "Preparing export…" : "Download my Chat data"}</button>
    </section>
    <section className="account-settings-card">
      <h2>Delete Vendrith Chat account</h2>
      <p>This permanently removes your Chat account, public profile, friendships, notifications, presence, and uploaded attachments. Messages already sent remain in other participants’ conversations and show the author as <strong>Deleted account</strong>.</p>
      <p className="community-profile-note">For security, deletion requires your current password and a recent sign-in. If you own a group, transfer ownership before continuing. This action cannot be undone.</p>
      <label>{t("currentPassword")}<input type="password" autoComplete="current-password" value={deletionPassword} onChange={(event) => setDeletionPassword(event.target.value)} /></label>
      <label>Type DELETE MY VENDRITH ACCOUNT<input value={deletionConfirmation} onChange={(event) => setDeletionConfirmation(event.target.value)} autoComplete="off" /></label>
      <button type="button" className="community-danger-button" disabled={busy || !deletionPassword || deletionConfirmation !== "DELETE MY VENDRITH ACCOUNT"} onClick={() => void deleteAccount()}>{busy ? "Deleting account…" : "Permanently delete account"}</button>
    </section>
    <footer className="community-status" role="status" aria-live="polite"><strong>{notice}</strong>{error && <p>{error}</p>}</footer>
  </main>;
}
