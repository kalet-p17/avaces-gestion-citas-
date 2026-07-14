import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

export function MessageBubble({ message, isOwn, showSender }) {
  const senderName = message.sender?.full_name || "Desconocido";
  const time = message.created_at
    ? format(parseISO(message.created_at), "HH:mm", { locale: es })
    : "";

  return (
    <div className={`message-bubble ${isOwn ? "own" : "other"}`}>
      {showSender && !isOwn && (
        <span className="message-sender">{senderName}</span>
      )}
      <div className="message-content">
        <p className="message-text">{message.message}</p>
        <span className="message-time">{time}</span>
      </div>
    </div>
  );
}
