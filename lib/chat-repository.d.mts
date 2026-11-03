import type { ChatMessage } from "./chat-engine.mjs";
export type SendMessageCommand = {
  conversationId: string;
  clientMessageId: string;
  body: string;
  replyToMessageId?: string | null;
  createdAt?: string;
};
export type ChatRepository = {
  mode: "local" | "remote";
  sendMessage(input: SendMessageCommand): Promise<void>;
  loadMessages?(conversationId: string): Promise<ChatMessage[]>;
};
export function createLocalChatRepository(store: {
  send(input: SendMessageCommand & { senderId: string; sender: string; mine: boolean }): { duplicate: boolean };
  load(): Record<string, ChatMessage[]>;
}, options?: { senderId?: string; sender?: string }): ChatRepository;
export function createSupabaseChatRepository(client: {
  rpc(name: string, args: Record<string, unknown>): PromiseLike<{ error: Error | null }>;
}): ChatRepository;
