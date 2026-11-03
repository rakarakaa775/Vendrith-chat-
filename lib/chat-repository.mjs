/** Shared domain repository; Supabase RLS/RPCs remain the authorization authority. */
function unsupported(operation) { throw new Error(operation + " is available only in authenticated chat mode."); }
export function createLocalChatRepository(store, { senderId = "local-player", sender = "You" } = {}) {
  if (!store || typeof store.send !== "function" || typeof store.load !== "function") throw new TypeError("A local chat store adapter is required.");
  return Object.freeze({
    mode: "local",
    async sendMessage(input) { store.send({ conversationId: input.conversationId, senderId, clientMessageId: input.clientMessageId, body: input.body, sender, mine: true, ...(input.createdAt ? { createdAt: input.createdAt } : {}) }); },
    async loadMessages(conversationId) { return store.load()[conversationId] ?? []; },
    async loadConversations() { return Object.entries(store.load()).map(([id, messages]) => ({ id, messages })); },
    async loadOlderMessages(conversationId, cursor, limit = 50) {
      const messages = store.load()[conversationId] ?? [];
      const before = cursor ? messages.filter((m) => m.createdAt < cursor.createdAt || (m.createdAt === cursor.createdAt && m.id < cursor.id)) : messages;
      const items = before.slice(-limit);
      return { items, hasMore: before.length > items.length, nextCursor: before.length > items.length && items.length ? { createdAt: items[0].createdAt, id: items[0].id } : null };
    },
    subscribeToMessages() { return () => {}; },
    async createDirectConversation() { return unsupported("Creating remote conversations"); },
    async markConversationRead() { return unsupported("Read receipts"); },
    async setConversationArchived() { return unsupported("Conversation archive"); },
    async editMessage() { return unsupported("Editing messages"); },
    async deleteMessage() { return unsupported("Deleting messages"); },
    async toggleReaction() { return unsupported("Reactions"); },
    async listReactions() { return unsupported("Reactions"); },
    async togglePinnedMessage() { return unsupported("Pinned messages"); },
    async listPinnedMessages() { return unsupported("Pinned messages"); }
  });
}
export function createSupabaseChatRepository(client) {
  if (!client || typeof client.rpc !== "function" || typeof client.from !== "function" || typeof client.channel !== "function") throw new TypeError("An authenticated Supabase client is required.");
  const rpc = async (name, args = {}) => { const { data, error } = await client.rpc(name, args); if (error) throw error; return data; };
  const checked = async (query) => { const { data, error } = await query; if (error) throw error; return data; };
  return Object.freeze({
    mode: "remote",
    async sendMessage(input) { await rpc(input.replyToMessageId ? "chat_send_message_with_reply" : "chat_send_message", { p_conversation_id: input.conversationId, p_client_message_id: input.clientMessageId, p_body: input.body, ...(input.replyToMessageId ? { p_reply_to_message_id: input.replyToMessageId } : {}) }); },
    async loadMessages(id) { return (await this.loadRecentMessages(id, 50)).reverse(); },
    async loadConversations({ userId, archived = false }) { const rows = await checked(client.from("chat_members").select("conversation_id,archived_at").eq("user_id", userId)); return (rows ?? []).filter((r) => archived ? Boolean(r.archived_at) : !r.archived_at); },
    async loadConversationProfiles(ids) { return rpc("chat_get_conversation_profiles", { p_conversation_ids: ids }); },
    async loadConversation(id) { return checked(client.from("chat_conversations").select("id,kind,title,created_at,closed_at").eq("id", id).single()); },
    async loadMembers(id) { return checked(client.from("chat_members").select("user_id,role").eq("conversation_id", id)); },
    async loadRecentMessages(id, limit = 50) { return checked(client.from("chat_messages").select("id,conversation_id,sender_id,client_message_id,body,created_at,reply_to_message_id,edited_at,is_deleted").eq("conversation_id", id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit)); },
    async loadUnreadCounts() { return rpc("chat_list_unread_counts"); },
    async loadOlderMessages(id, cursor, limit = 50) { return checked(client.from("chat_messages").select("id,conversation_id,sender_id,client_message_id,body,created_at,reply_to_message_id,edited_at,is_deleted").eq("conversation_id", id).or("created_at.lt." + cursor.created_at + ",and(created_at.eq." + cursor.created_at + ",id.lt." + cursor.id + ")").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit)); },
    async createDirectConversation(id) { return rpc("chat_create_direct_conversation", { p_other_user_id: id }); },
    async markConversationRead(id) { return rpc("chat_mark_conversation_read", { p_conversation_id: id }); },
    async setConversationArchived(id, archived) { return rpc("chat_set_conversation_archived", { p_conversation_id: id, p_archived: archived }); },
    async editMessage(id, body) { return rpc("chat_edit_message", { p_message_id: id, p_body: body }); },
    async deleteMessage(id) { return rpc("chat_delete_message", { p_message_id: id }); },
    async toggleReaction(id, emoji) { return rpc("chat_toggle_message_reaction", { p_message_id: id, p_emoji: emoji }); },
    async listReactions(id) { return checked(client.from("chat_message_reactions").select("id,message_id,user_id,emoji").eq("conversation_id", id)); },
    async togglePinnedMessage(id, pinned) { return rpc(pinned ? "chat_pin_message" : "chat_unpin_message", { p_message_id: id }); },
    async listPinnedMessages(id) { return checked(client.from("chat_message_pins").select("id,conversation_id,message_id,pinned_by,pinned_at,message:chat_messages!chat_message_pins_message_id_fkey(id,body,sender_id,created_at,is_deleted)").eq("conversation_id", id).order("pinned_at", { ascending: false })); },
    subscribeToMessages(ids, handlers = {}) {
      const channels = ids.map((id) => client.channel("vendrith-chat:" + id).on("postgres_changes", { event: "*", schema: "public", table: "chat_messages", filter: "conversation_id=eq." + id }, (payload) => {
        if (payload.eventType === "INSERT") handlers.onInsert?.(id, payload.new);
        else handlers.onChange?.(id, payload);
      }).subscribe((status, error) => handlers.onStatus?.(id, status, error)));
      let removed = false;
      return () => { if (removed) return; removed = true; channels.forEach((channel) => { void client.removeChannel(channel); }); };
    }
  });
}
