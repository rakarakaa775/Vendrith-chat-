/**
 * Shared message-command boundary for local preview and authenticated remote chat.
 * Adapters own persistence details; callers provide only domain-level message intent.
 */
export function createLocalChatRepository(store, { senderId = "local-player", sender = "You" } = {}) {
  if (!store || typeof store.send !== "function" || typeof store.load !== "function") {
    throw new TypeError("A local chat store adapter is required.");
  }
  return Object.freeze({
    mode: "local",
    async sendMessage(input) {
      store.send({
        conversationId: input.conversationId,
        senderId,
        clientMessageId: input.clientMessageId,
        body: input.body,
        sender,
        mine: true,
        ...(input.createdAt ? { createdAt: input.createdAt } : {})
      });
      return;
    },
    async loadMessages(conversationId) {
      return store.load()[conversationId] ?? [];
    }
  });
}

export function createSupabaseChatRepository(client) {
  if (!client || typeof client.rpc !== "function") {
    throw new TypeError("An authenticated Supabase client is required.");
  }
  return Object.freeze({
    mode: "remote",
    async sendMessage(input) {
      const { error } = await client.rpc(
        input.replyToMessageId ? "chat_send_message_with_reply" : "chat_send_message",
        {
          p_conversation_id: input.conversationId,
          p_client_message_id: input.clientMessageId,
          p_body: input.body,
          ...(input.replyToMessageId ? { p_reply_to_message_id: input.replyToMessageId } : {})
        }
      );
      if (error) throw error;
      return;
    }
  });
}
