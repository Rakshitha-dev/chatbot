import React, { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [message, setMessage] = useState("");
  const recognitionRef = useRef(null);

  // 🔹 Load chats from storage
  useEffect(() => {
    const savedChats = localStorage.getItem("geminiChats");
    if (savedChats) {
      const parsed = JSON.parse(savedChats);
      setChats(parsed);
      setActiveChatId(parsed[0]?.id || null);
    } else {
      createNewChat();
    }
  }, []);

  // 🔹 Save chats
  useEffect(() => {
    localStorage.setItem("geminiChats", JSON.stringify(chats));
  }, [chats]);

  // 🔹 Create new chat
  const createNewChat = () => {
    const newChat = {
      id: Date.now(),
      title: "New Chat",
      messages: []
    };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newChat.id);
  };

  const activeChat = chats.find(chat => chat.id === activeChatId);

  // 🎙 Voice input
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice not supported in this browser");
      return;
    }

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.lang = "en-US";
    recognitionRef.current.start();

    recognitionRef.current.onresult = (event) => {
      const voiceText = event.results[0][0].transcript;
      setMessage(voiceText);
    };
  };

  // 📩 Send message
  const sendMessage = async () => {
    if (!message.trim() || !activeChat) return;

    const userText = message;
    const userMessage = { sender: "You", text: userText };

    setChats(prev =>
      prev.map(chat =>
        chat.id === activeChatId
          ? {
              ...chat,
              title:
                chat.messages.length === 0
                  ? userText.slice(0, 25)
                  : chat.title,
              messages: [...chat.messages, userMessage]
            }
          : chat
      )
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
        text: data.reply || "No response"
      };

      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? { ...chat, messages: [...chat.messages, botMessage] }
            : chat
        )
      );
    } catch (error) {
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  { sender: "Gemini", text: "Server error!" }
                ]
              }
            : chat
        )
      );
    }
  };

  const clearChat = () => {
    setChats(prev =>
      prev.map(chat =>
        chat.id === activeChatId
          ? { ...chat, messages: [] }
          : chat
      )
    );
  };

  return (
    <div className="container">
      {/* Sidebar */}
      <div className="sidebar">
        <button className="new-chat" onClick={createNewChat}>
          + New Chat
        </button>

        {chats.map(chat => (
          <div
            key={chat.id}
            className={
              chat.id === activeChatId
                ? "chat-item active"
                : "chat-item"
            }
            onClick={() => setActiveChatId(chat.id)}
          >
            {chat.title}
          </div>
        ))}
      </div>

      {/* Main Chat */}
      <div className="chat-area">
        <div className="chat-header">
          ✨ Gemini AI
          <button onClick={clearChat} className="clear-btn">
            Clear
          </button>
        </div>

        <div className="messages">
          {activeChat?.messages.map((msg, index) => (
            <div
              key={index}
              className={
                msg.sender === "You"
                  ? "message user"
                  : "message bot"
              }
            >
              {msg.text}
            </div>
          ))}
        </div>

        <div className="input-area">
          <input
            type="text"
            placeholder="Type message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button onClick={startListening}>🎙</button>
          <button onClick={sendMessage}>Send</button>
        </div>
      </div>
    </div>
  );
}

export default App;