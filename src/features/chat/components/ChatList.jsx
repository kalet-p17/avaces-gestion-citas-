import { format, isToday, isYesterday, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { MessageCircle } from "lucide-react";

function formatChatDate(dateStr) {
  if (!dateStr) return "";
  const date = parseISO(dateStr);
  if (isToday(date)) return format(date, "HH:mm", { locale: es });
  if (isYesterday(date)) return "Ayer";
  return format(date, "dd/MM/yy", { locale: es });
}

export function ChatList({ chats, activeChat, onSelectChat, currentUserId }) {
  const getOtherUser = (chat) => {
    if (chat.apprentice_id === currentUserId) {
      return chat.professional;
    }
    return chat.apprentice;
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  if (chats.length === 0) {
    return (
      <div className="chat-list-empty">
        <div className="chat-empty-icon">
          <MessageCircle size={40} strokeWidth={1} />
        </div>
        <p>No tienes conversaciones</p>
        <small>Las conversaciones se crean automáticamente cuando agendes una cita con un profesional</small>
      </div>
    );
  }

  return (
    <div className="chat-list">
      {chats.map((chat) => {
        const other = getOtherUser(chat);
        const isActive = activeChat?.id === chat.id;

        return (
          <button
            key={chat.id}
            className={`chat-list-item ${isActive ? "active" : ""} ${chat.status === "closed" ? "closed" : ""}`}
            onClick={() => onSelectChat(chat)}
          >
            <div
              className="chat-avatar"
              style={{ background: "var(--sena-green, #39a900)" }}
            >
              {getInitials(other?.full_name)}
            </div>
            <div className="chat-info">
              <div className="chat-info-header">
                <span className="chat-name">{other?.full_name || "Sin asignar"}</span>
                <span className="chat-time">{formatChatDate(chat.updated_at)}</span>
              </div>
              <div className="chat-info-footer">
                <span className="chat-dep">{chat.dependencies?.name || "General"}</span>
                {chat.status === "closed" && (
                  <span className="chat-status-badge closed">Cerrado</span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
