import { useState, useCallback, useEffect, useRef } from "react";
import { ChatRepository } from "../api/chat.repository";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../providers/useAuth";
import { toast } from "sonner";

export function useChat() {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth();
  const channelRef = useRef(null);
  const messagesEndRef = useRef(null);

  const fetchChats = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await ChatRepository.getChats(user.id);
      setChats(data);
    } catch {
      toast.error("Error cargando conversaciones");
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchMessages = useCallback(async (chatId) => {
    try {
      const data = await ChatRepository.getMessages(chatId);
      setMessages(data);
      if (user) {
        await ChatRepository.markAsRead(chatId, user.id);
      }
    } catch {
      toast.error("Error cargando mensajes");
    }
  }, [user]);

  const selectChat = useCallback(async (chat) => {
    setActiveChat(chat);
    await fetchMessages(chat.id);
  }, [fetchMessages]);

  const sendMessage = useCallback(async (chatId, message) => {
    if (!user || !message.trim()) return;
    setSending(true);
    try {
      const newMsg = await ChatRepository.sendMessage(chatId, user.id, message);
      setMessages((prev) => [...prev, newMsg]);
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, updated_at: new Date().toISOString() }
            : c,
        ),
      );
      return { success: true };
    } catch (err) {
      toast.error("Error enviando mensaje");
      return { success: false, error: err.message };
    } finally {
      setSending(false);
    }
  }, [user]);

  const closeChat = useCallback(async (chatId) => {
    try {
      await ChatRepository.closeChat(chatId);
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, status: "closed" } : c)),
      );
      toast.success("Conversación cerrada");
    } catch {
      toast.error("Error cerrando conversación");
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    try {
      channelRef.current = supabase
        .channel("chat-messages")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "chat_messages",
          },
          (payload) => {
            const newMsg = payload.new;
            setMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
            setChats((prev) =>
              prev.map((c) =>
                c.id === newMsg.chat_id
                  ? { ...c, updated_at: newMsg.created_at }
                  : c,
              ),
            );
            if (newMsg.sender_id !== user.id) {
              setUnreadCount((prev) => prev + 1);
            }
          },
        )
        .subscribe();
    } catch {
      // Realtime not available
    }

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [user]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  return {
    chats,
    activeChat,
    messages,
    loading,
    sending,
    unreadCount,
    fetchChats,
    selectChat,
    sendMessage,
    closeChat,
    messagesEndRef,
  };
}
