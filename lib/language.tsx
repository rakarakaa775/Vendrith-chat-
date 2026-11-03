"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "en" | "id";

const messages = {
  en: {
    language: "Language",
    english: "English",
    indonesian: "Bahasa Indonesia",
    chat: "Chat",
    community: "Community",
    notifications: "Notifications",
    account: "Account",
    refresh: "Refresh",
    signOut: "Sign out",
    conversations: "Conversations",
    archived: "Archived",
    showActive: "Show active",
    showArchived: "Show archived",
    noConversations: "No conversations yet.",
    startConversation: "Start a direct conversation",
    createOpen: "Create / open",
    recipientUuid: "Recipient player UUID",
    messageComposer: "Message composer",
    writeMessage: "Write a message…",
    send: "Send",
    attachFile: "Attach a file",
    pinnedMessages: "Pinned messages",
    unpin: "Unpin",
    pin: "Pin",
    reply: "Reply",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    loadOlder: "Load older messages",
    loadingOlder: "Loading older messages…",
    archiveForMe: "Archive for me",
    restoreForMe: "Restore for me",
    backToChat: "Back to chat",
    findPlayers: "Find players",
    search: "Search",
    inbox: "Inbox",
    markAllRead: "Mark all read",
    markRead: "Mark read",
    preferences: "Notification preferences",
    save: "Save",
    accountSessions: "Account & sessions",
    changePassword: "Change password",
    currentPassword: "Current password",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    updatePassword: "Update password",
    skipToContent: "Skip to main content",
    discover: "Discover", friends: "Friends", requests: "Requests", blocked: "Blocked",
    groups: "Groups", profile: "My profile", unreadCount: "unread notification(s)",
    edited: "Edited", you: "You", otherPlayer: "Other player",
    messageCategory: "Messages", friendCategory: "Friends", groupCategory: "Groups", moderationCategory: "Moderation",
  },
  id: {
    language: "Bahasa",
    english: "Inggris",
    indonesian: "Bahasa Indonesia",
    chat: "Percakapan",
    community: "Komunitas",
    notifications: "Notifikasi",
    account: "Akun",
    refresh: "Muat ulang",
    signOut: "Keluar",
    conversations: "Percakapan",
    archived: "Diarsipkan",
    showActive: "Tampilkan aktif",
    showArchived: "Tampilkan arsip",
    noConversations: "Belum ada percakapan.",
    startConversation: "Mulai percakapan langsung",
    createOpen: "Buat / buka",
    recipientUuid: "UUID pemain penerima",
    messageComposer: "Kolom pesan",
    writeMessage: "Tulis pesan…",
    send: "Kirim",
    attachFile: "Lampirkan berkas",
    pinnedMessages: "Pesan disematkan",
    unpin: "Lepas sematan",
    pin: "Sematkan",
    reply: "Balas",
    cancel: "Batal",
    edit: "Edit",
    delete: "Hapus",
    loadOlder: "Muat pesan sebelumnya",
    loadingOlder: "Memuat pesan sebelumnya…",
    archiveForMe: "Arsipkan untuk saya",
    restoreForMe: "Pulihkan untuk saya",
    backToChat: "Kembali ke percakapan",
    findPlayers: "Cari pemain",
    search: "Cari",
    inbox: "Kotak masuk",
    markAllRead: "Tandai semua dibaca",
    markRead: "Tandai dibaca",
    preferences: "Preferensi notifikasi",
    save: "Simpan",
    accountSessions: "Akun & sesi",
    changePassword: "Ubah kata sandi",
    currentPassword: "Kata sandi saat ini",
    newPassword: "Kata sandi baru",
    confirmPassword: "Konfirmasi kata sandi",
    updatePassword: "Perbarui kata sandi",
    skipToContent: "Lewati ke konten utama",
    discover: "Temukan", friends: "Teman", requests: "Permintaan", blocked: "Diblokir",
    groups: "Grup", profile: "Profil saya", unreadCount: "notifikasi belum dibaca",
    edited: "Diedit", you: "Anda", otherPlayer: "Pemain lain",
    messageCategory: "Pesan", friendCategory: "Teman", groupCategory: "Grup", moderationCategory: "Moderasi",
  },
} as const;

type MessageKey = keyof typeof messages.en;
type LanguageContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (key: MessageKey) => string };
const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  setLocale: () => undefined,
  t: (key) => messages.en[key],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("vendrith-chat-locale");
      if (stored === "en" || stored === "id") setLocaleState(stored);
    } catch {
      // The language selector remains usable for this session if storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem("vendrith-chat-locale", locale);
    } catch {
      // Do not block the application when browser storage is disabled.
    }
  }, [locale]);

  const value = useMemo<LanguageContextValue>(() => ({
    locale,
    setLocale: setLocaleState,
    t: (key) => messages[locale][key],
  }), [locale]);

  return <LanguageContext.Provider value={value}>
    <a className="skip-to-content" href="#main-content">{messages[locale].skipToContent}</a>
    <div className="language-toolbar">
    <div className="language-switcher">
      <label htmlFor="vendrith-language">{messages[locale].language}</label>
      <select id="vendrith-language" value={locale} onChange={(event) => setLocaleState(event.target.value as Locale)}>
        <option value="en">{messages[locale].english}</option>
        <option value="id">{messages[locale].indonesian}</option>
      </select>
    </div>
    </div>
    {children}
  </LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
