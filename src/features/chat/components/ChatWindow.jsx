import { useState, useEffect, useRef } from "react";
import { MessageBubble } from "./MessageBubble";
import {
  Send,
  ArrowLeft,
  MoreVertical,
  XCircle,
  MessageCircle,
} from "lucide-react";

export function ChatWindow({
  chat,
  messages,
  currentUserId,
  onSendMessage,
  onBack,
  onCloseChat,
  sending,
}) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const otherUser =
    chat?.apprentice_id === currentUserId
      ? chat?.professional
      : chat?.apprentice;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [chat?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    await onSendMessage(chat.id, input);
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!chat) {
    return (
      <div className="chat-window-empty">
        <div className="chat-empty-icon">
          <MessageCircle size={64} strokeWidth={1} />
        </div>
        <h3>Selecciona una conversación</h3>
        <p>Elige una conversación de la lista izquierda para comenzar a chatear con un profesional de bienestar.</p>
        <div className="chat-empty-hint">
          <span>💡 Las conversaciones se crean automáticamente cuando agendes una cita</span>
        </div>
      </div>
    );
  }

  const isClosed = chat.status === "closed";

  return (
    <div className="chat-window">
      <div className="chat-header">
        <button className="chat-back-btn" onClick={onBack} aria-label="Volver">
          <ArrowLeft size={20} />
        </button>
        <div className="chat-header-info">
          <div
            className="chat-avatar-sm"
            style={{ background: "var(--sena-green, #39a900)" }}
          >
            {otherUser?.full_name
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase() || "?"}
          </div>
          <div>
            <h3 className="chat-header-name">
              {otherUser?.full_name || "Sin asignar"}
            </h3>
            <span className="chat-header-dep">
              {chat.dependencies?.name || "General"}
              {isClosed && " - Cerrado"}
            </span>
          </div>
        </div>
        <div className="chat-header-actions">
          {!isClosed && (
            <button
              className="btn-icon"
              onClick={() => onCloseChat(chat.id)}
              title="Cerrar conversación"
              aria-label="Cerrar conversación"
            >
              <XCircle size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-messages-empty">
            <p>No hay mensajes aún. ¡Envía el primero!</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isOwn = msg.sender_id === currentUserId;
            const prevMsg = messages[idx - 1];
            const showSender =
              !prevMsg || prevMsg.sender_id !== msg.sender_id;

            return (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={isOwn}
                showSender={showSender}
              />
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {!isClosed ? (
        <form className="chat-input" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escribe un mensaje..."
            disabled={sending}
            maxLength={1000}
          />
          <button
            type="submit"
            className="btn-primary btn-icon-only"
            disabled={!input.trim() || sending}
            aria-label="Enviar mensaje"
          >
            <Send size={18} />
          </button>
        </form>
      ) : (
        <div className="chat-closed-notice">
          <p>Esta conversación ha sido cerrada</p>
        </div>
      )}
    </div>
  );
}
