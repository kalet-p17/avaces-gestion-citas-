import { supabase } from "../../../lib/supabase";

export class ChatRepository {
  static async getChats(userId) {
    const { data, error } = await supabase
      .from("chats")
      .select(`
        *,
        apprentice:profiles!chats_apprentice_id_fkey (full_name, avatar_url),
        professional:profiles!chats_professional_id_fkey (full_name, avatar_url),
        dependencies (name, color)
      `)
      .or(`apprentice_id.eq.${userId},professional_id.eq.${userId}`)
      .order("updated_at", { ascending: false });

    if (error) throw new Error(`Error fetching chats: ${error.message}`);
    return data || [];
  }

  static async getChatById(chatId) {
    const { data, error } = await supabase
      .from("chats")
      .select(`
        *,
        apprentice:profiles!chats_apprentice_id_fkey (full_name, avatar_url),
        professional:profiles!chats_professional_id_fkey (full_name, avatar_url),
        dependencies (name, color)
      `)
      .eq("id", chatId)
      .single();

    if (error) throw new Error(`Error fetching chat: ${error.message}`);
    return data;
  }

  static async getMessages(chatId, { limit = 50, before = null } = {}) {
    let query = supabase
      .from("chat_messages")
      .select(`
        *,
        sender:profiles!chat_messages_sender_id_fkey (full_name, avatar_url, role_id)
      `)
      .eq("chat_id", chatId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (before) {
      query = query.lt("created_at", before);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Error fetching messages: ${error.message}`);
    return (data || []).reverse();
  }

  static async sendMessage(chatId, senderId, message) {
    const { data, error } = await supabase
      .from("chat_messages")
      .insert({
        chat_id: chatId,
        sender_id: senderId,
        message: message.trim(),
      })
      .select(`
        *,
        sender:profiles!chat_messages_sender_id_fkey (full_name, avatar_url, role_id)
      `)
      .single();

    if (error) throw new Error(`Error sending message: ${error.message}`);

    await supabase
      .from("chats")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", chatId);

    return data;
  }

  static async markAsRead(chatId, userId) {
    const { error } = await supabase
      .from("chat_messages")
      .update({ is_read: true })
      .eq("chat_id", chatId)
      .neq("sender_id", userId)
      .eq("is_read", false);

    if (error) throw new Error(`Error marking read: ${error.message}`);
  }

  static async getUnreadCount(userId) {
    const { data: userChats, error: chatsError } = await supabase
      .from("chats")
      .select("id")
      .or(`apprentice_id.eq.${userId},professional_id.eq.${userId}`);

    if (chatsError) throw chatsError;

    const chatIds = (userChats || []).map((c) => c.id);
    if (chatIds.length === 0) return 0;

    const { count, error } = await supabase
      .from("chat_messages")
      .select("*", { count: "exact", head: true })
      .eq("is_read", false)
      .neq("sender_id", userId)
      .in("chat_id", chatIds);

    if (error) throw error;
    return count || 0;
  }

  static async createChat(apprenticeId, professionalId, dependencyId) {
    const { data, error } = await supabase
      .from("chats")
      .insert({
        apprentice_id: apprenticeId,
        professional_id: professionalId,
        dependency_id: dependencyId,
        status: "open",
      })
      .select()
      .single();

    if (error) throw new Error(`Error creating chat: ${error.message}`);
    return data;
  }

  static async closeChat(chatId) {
    const { error } = await supabase
      .from("chats")
      .update({ status: "closed" })
      .eq("id", chatId);

    if (error) throw new Error(`Error closing chat: ${error.message}`);
  }
}
