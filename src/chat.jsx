import React, { useState, useRef } from "react";

const ChatApp = () => {
  const [chats, setChats] = useState([
    { id: 1, title: "New Chat", messages: [] }
  ]);

  const [activeChatId, setActiveChatId] = useState(1);
  const [message, setMessage] = useState("");
  const recognitionRef = useRef(null);

  const activeChat = chats.find(chat => chat.id === activeChatId);

  // 🎤 Voice Input
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.start();

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setMessage(transcript);
    };

    recognitionRef.current = recognition;
  };

  // 📩 Send Message to Backend
  const sendMessage = async () => {
    if (!message.trim()) return;

    const userText = message;
    const userMessage = { sender: "You", text: userText };

    // Add user message + auto rename
    setChats(prev =>
      prev.map(chat => {
        if (chat.id === activeChatId) {
          const updatedTitle =
            chat.messages.length === 0
              ? userText.slice(0, 30)
              : chat.title;

          return {
            ...chat,
            title: updatedTitle,
            messages: [...chat.messages, userMessage]
          };
        }
        return chat;
      })
    );

    setMessage("");

    try {
      const response = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message: userText })
      });

      const data = await response.json();

      const botMessage = {
        sender: "Gemini",
        text: data.reply || "No response from Gemini"
      };

      // Add bot reply
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? { ...chat, messages: [...chat.messages, botMessage] }
            : chat
        )
      );

    } catch (error) {
      const errorMessage = {
        sender: "Gemini",
        text: "Server error! Is backend running?"
      };

      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? { ...chat, messages: [...chat.messages, errorMessage] }
            : chat
        )
      );
    }
  };

  const createNewChat = () => {
    const newId = Date.now();
    const newChat = { id: newId, title: "New Chat", messages: [] };
    setChats([newChat, ...chats]);
    setActiveChatId(newId);
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: "#000" }}>
      
      {/* Sidebar */}
      <div style={{ width: "260px", background: "#202123", padding: "10px", color: "white" }}>
        <button
          onClick={createNewChat}
          style={{
            width: "100%",
            padding: "10px",
            marginBottom: "10px",
            background: "#343541",
            border: "none",
            color: "white",
            cursor: "pointer"
          }}
        >
          + New Chat
        </button>

        {chats.map(chat => (
          <div
            key={chat.id}
            onClick={() => setActiveChatId(chat.id)}
            style={{
              padding: "10px",
              marginBottom: "5px",
              background: chat.id === activeChatId ? "#343541" : "transparent",
              cursor: "pointer",
              borderRadius: "5px"
            }}
          >
            {chat.title}
          </div>
        ))}
      </div>

      {/* Main Chat Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>

        {/* Messages */}
        <div
          style={{
            flex: 1,
            padding: "20px",
            color: "white",
            overflowY: "auto"
          }}
        >
          {activeChat?.messages.map((msg, index) => (
            <div
              key={index}
              style={{
                marginBottom: "10px",
                textAlign: msg.sender === "You" ? "right" : "left"
              }}
            >
              <b>{msg.sender}:</b> {msg.text}
            </div>
          ))}
        </div>

        {/* Input Area */}
        <div
          style={{
            padding: "15px",
            borderTop: "1px solid #444",
            display: "flex",
            background: "#111"
          }}
        >
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your message..."
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "5px",
              border: "none",
              outline: "none"
            }}
          />

          <button
            onClick={startListening}
            style={{
              marginLeft: "10px",
              padding: "10px",
              borderRadius: "5px",
              border: "none",
              background: "#444",
              color: "white",
              cursor: "pointer"
            }}
          >
            🎤
          </button>

          <button
            onClick={sendMessage}
            style={{
              marginLeft: "10px",
              padding: "10px 15px",
              borderRadius: "5px",
              border: "none",
              background: "#19c37d",
              color: "white",
              cursor: "pointer"
            }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatApp;