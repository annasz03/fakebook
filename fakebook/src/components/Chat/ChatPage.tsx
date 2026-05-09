import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUsers, fetchConversation, sendMessage, setSelectedUser, clearMessages, addMessage, selectSelectedUser, type User } from "../../features/chat/chatSlice";
import type { AppDispatch, RootState } from "../../store";
import { Avatar } from "primereact/avatar";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { ScrollPanel } from "primereact/scrollpanel";
import { createEventStreamUrl, resolveAssetUrl } from "../../lib/api";
import "./ChatPage.css";

function ChatPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { messages, users, error, loading } = useSelector((state: RootState) => state.chat);
  const selectedUser = useSelector(selectSelectedUser) as User | null;
  const currentUser = useSelector((state: RootState) => state.auth.user) as { username: string } | null;
  const [messageText, setMessageText] = useState("");
  const [streamStatus, setStreamStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const selectedUserRef = useRef<User | null>(null);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  useEffect(() => {
    if (selectedUser && currentUser?.username) {
      dispatch(clearMessages());
      dispatch(fetchConversation({ user1: currentUser.username, user2: selectedUser.username }));
    }
  }, [selectedUser, currentUser?.username, dispatch]);

  useEffect(() => {
    if (!currentUser?.username) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setStreamStatus("connecting");
    const params = new URLSearchParams({
      username: currentUser.username,
      token,
    });
    const es = new EventSource(createEventStreamUrl("/messages/stream", params));

    es.onopen = () => {
      setStreamStatus("connected");
    };

    es.addEventListener("connected", () => {
      setStreamStatus("connected");
    });

    es.addEventListener("chat-message", (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        const selected = selectedUserRef.current;
        if (!selected) return;

        const isRelevant =
          (data.sender === currentUser.username && data.receiver === selected.username) ||
          (data.sender === selected.username && data.receiver === currentUser.username);

        if (isRelevant) {
          dispatch(addMessage(data));
        }
      } catch {
        /* malformed SSE payload */
      }
    });

    es.onerror = () => {
      setStreamStatus("error");
    };

    return () => {
      setStreamStatus("idle");
      es.close();
    };
  }, [currentUser?.username, dispatch]);

  const handleSendMessage = () => {
    if (messageText.trim() && selectedUser && currentUser?.username) {
      dispatch(sendMessage({
        receiver: selectedUser.username,
        content: messageText.trim()
      }));
      setMessageText("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const filteredUsers = users.filter(user => user.username !== currentUser?.username);

  return (
    <div className="chat-container">
      <div className="chat-sidebar">
        <h3>Üzenetek</h3>
        {loading ? <div className="chat-status chat-status-muted">Beszelgetesek betoltese...</div> : null}
        {error ? <div className="chat-status chat-status-error">{error}</div> : null}
        <ScrollPanel style={{ height: 'calc(100vh - 100px)' }}>
          {filteredUsers.map(user => (
            <div
              key={user.id}
              className={`chat-user-item ${selectedUser?.id === user.id ? 'active' : ''}`}
              onClick={() => dispatch(setSelectedUser(user))}
            >
              <Avatar
                image={resolveAssetUrl(user.profilePictureUrl, true)}
                label={!user.profilePictureUrl ? user.firstName?.[0]?.toUpperCase() : undefined}
                size="normal"
                shape="circle"
                style={{
                  backgroundColor: user.profilePictureUrl ? "transparent" : "#1877f2",
                }}
              />
              <div className="user-info">
                <span className="user-name">{user.firstName} {user.lastName}</span>
                <span className="user-username">@{user.username}</span>
              </div>
            </div>
          ))}
        </ScrollPanel>
      </div>

      <div className="chat-main">
        {selectedUser ? (
          <>
            <div className="chat-header">
              <Avatar
                image={resolveAssetUrl(selectedUser.profilePictureUrl)}
                label={!selectedUser.profilePictureUrl ? selectedUser.firstName?.[0]?.toUpperCase() : undefined}
                size="normal"
                shape="circle"
                style={{
                  backgroundColor: selectedUser.profilePictureUrl ? "transparent" : "#1877f2",
                }}
              />
              <div className="header-info">
                <span className="header-name">{selectedUser.firstName} {selectedUser.lastName}</span>
                <span className="header-username">@{selectedUser.username}</span>
              </div>
              <div className={`chat-stream-indicator chat-stream-${streamStatus}`}>
                {streamStatus === "connected" ? "Elo kapcsolat" : null}
                {streamStatus === "connecting" ? "Kapcsolodas..." : null}
                {streamStatus === "error" ? "Kapcsolat megszakadt" : null}
              </div>
            </div>

            <ScrollPanel className="chat-messages" style={{ height: 'calc(100vh - 200px)' }}>
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`message ${message.sender === currentUser?.username ? 'sent' : 'received'}`}
                >
                  <div className="message-content">{message.content}</div>
                  <div className="message-time">
                    {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
            </ScrollPanel>

            <div className="chat-input">
              <InputText
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Írd be az üzeneted..."
                className="message-input"
              />
              <Button
                icon="pi pi-send"
                onClick={handleSendMessage}
                disabled={!messageText.trim()}
                className="send-button"
              />
            </div>
          </>
        ) : (
          <div className="chat-placeholder">
            <i className="pi pi-comments" style={{ fontSize: '3rem', color: '#ccc' }}></i>
            <h3>Válassz ki egy beszélgetőtársat</h3>
            <p>Kattints egy felhasználóra a bal oldalon az üzenetküldés megkezdéséhez.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatPage;