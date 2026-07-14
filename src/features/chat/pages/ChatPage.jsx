import { useChat } from "../hooks/useChat";
import { useAuth } from "../../../providers/useAuth";
import { ChatList } from "../components/ChatList";
import { ChatWindow } from "../components/ChatWindow";
import { MessageCircle } from "lucide-react";

export default function ChatPage() {
  const {
    chats,
    activeChat,
    messages,
    loading,
    sending,
    selectChat,
    sendMessage,
    closeChat,
  } = useChat();
  const { user } = useAuth();

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>
            <MessageCircle size={24} />
            Chat
          </h1>
          <p>Comunícate con los profesionales de bienestar</p>
        </div>
      </header>

      <div className="chat-layout">
        <div
          className={`chat-sidebar ${activeChat ? "hide-mobile" : ""}`}
        >
          {loading ? (
            <div className="chat-loading">
              <div className="spinner" />
              <p>Cargando conversaciones...</p>
            </div>
          ) : (
            <ChatList
              chats={chats}
              activeChat={activeChat}
              onSelectChat={selectChat}
              currentUserId={user?.id}
            />
          )}
        </div>

        <div
          className={`chat-main ${!activeChat ? "hide-mobile" : ""}`}
        >
          <ChatWindow
            chat={activeChat}
            messages={messages}
            currentUserId={user?.id}
            onSendMessage={sendMessage}
            onBack={() => selectChat(null)}
            onCloseChat={closeChat}
            sending={sending}
          />
        </div>
      </div>
    </div>
  );
}
