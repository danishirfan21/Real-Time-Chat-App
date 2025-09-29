import React, { useState, useEffect, useRef } from 'react';
import { Send, Users, LogOut } from 'lucide-react';

// Mock Socket.IO for demonstration (replace with actual socket.io-client in production)
class MockSocket {
  constructor() {
    this.handlers = {};
    this.connected = false;
  }

  on(event, handler) {
    this.handlers[event] = handler;
  }

  emit(event, data) {
    if (event === 'send_message') {
      setTimeout(() => {
        const message = {
          id: Date.now() + Math.random(),
          username: this.username,
          text: data.text,
          timestamp: new Date().toISOString(),
        };
        this.handlers['new_message']?.(message);
      }, 100);
    }
  }

  connect(token, username) {
    this.connected = true;
    this.username = username;
    setTimeout(() => {
      this.handlers['previous_messages']?.([
        {
          id: 1,
          username: 'System',
          text: 'Welcome to the chat room! 👋',
          timestamp: new Date().toISOString(),
        },
      ]);
      this.handlers['users_update']?.([
        { id: '1', username: username },
        { id: '2', username: 'Alice' },
        { id: '3', username: 'Bob' },
      ]);
    }, 500);
  }

  disconnect() {
    this.connected = false;
  }
}

const ChatApp = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [token, setToken] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isWindowFocused = useRef(true);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleFocus = () => {
      isWindowFocused.current = true;
      setShowNotification(false);
    };
    const handleBlur = () => {
      isWindowFocused.current = false;
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  const handleLogin = () => {
    if (!username.trim()) return;

    const mockToken = 'mock-jwt-token-' + username;
    setToken(mockToken);

    const socket = new MockSocket();
    socketRef.current = socket;

    socket.on('previous_messages', (msgs) => {
      setMessages(msgs);
    });

    socket.on('new_message', (message) => {
      setMessages((prev) => [...prev, message]);

      if (!isWindowFocused.current && message.username !== username) {
        setShowNotification(true);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('New Message', {
            body: `${message.username}: ${message.text}`,
            icon: '💬',
          });
        }
      }
    });

    socket.on('users_update', (users) => {
      setOnlineUsers(users);
    });

    socket.on('user_typing', (data) => {
      setTypingUsers(data.typingUsers.filter((u) => u !== username));
    });

    socket.connect(mockToken, username);
    setIsLoggedIn(true);

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  const handleLogout = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    setIsLoggedIn(false);
    setUsername('');
    setMessages([]);
    setOnlineUsers([]);
  };

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    socketRef.current?.emit('send_message', { text: inputMessage });
    setInputMessage('');
    handleStopTyping();
  };

  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      socketRef.current?.emit('typing_start');
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 1000);
  };

  const handleStopTyping = () => {
    setIsTyping(false);
    socketRef.current?.emit('typing_stop');
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoggedIn) {
        handleLogin();
      } else {
        handleSendMessage();
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">💬</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Welcome to ChatRoom
            </h1>
            <p className="text-gray-600">
              Enter your username to join the conversation
            </p>
          </div>

          <div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter your username"
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 mb-4"
              maxLength={20}
            />
            <button
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity"
            >
              Join Chat
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-100 flex flex-col">
      {showNotification && (
        <div className="bg-blue-500 text-white px-4 py-2 text-center text-sm animate-pulse">
          💬 New messages received
        </div>
      )}

      <div className="bg-white shadow-md px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <span className="text-xl">💬</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">ChatRoom</h1>
            <p className="text-xs text-gray-500">Connected as {username}</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="hidden sm:flex items-center space-x-2 bg-green-100 px-3 py-1 rounded-full">
            <Users size={16} className="text-green-600" />
            <span className="text-sm font-medium text-green-700">
              {onlineUsers.length} online
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center space-x-2 text-red-600 hover:text-red-700 transition-colors"
          >
            <LogOut size={20} />
            <span className="hidden sm:inline text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="hidden md:block w-64 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-700 flex items-center">
              <Users size={18} className="mr-2" />
              Online Users ({onlineUsers.length})
            </h2>
          </div>
          <div className="p-2">
            {onlineUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {user.username}
                    {user.username === username && (
                      <span className="text-xs text-gray-500 ml-2">(you)</span>
                    )}
                  </p>
                  <div className="flex items-center">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    <span className="text-xs text-gray-500">Online</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => {
              const isOwnMessage = msg.username === username;

              return (
                <div
                  key={msg.id}
                  className={`flex ${
                    isOwnMessage ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div className={`max-w-xs sm:max-w-md lg:max-w-lg`}>
                    <div className="flex items-baseline space-x-2 mb-1">
                      <span
                        className={`text-xs font-semibold ${
                          isOwnMessage ? 'text-blue-600' : 'text-purple-600'
                        }`}
                      >
                        {msg.username}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <div
                      className={`px-4 py-2 rounded-2xl ${
                        isOwnMessage
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-none'
                          : 'bg-white text-gray-800 rounded-bl-none shadow-md'
                      }`}
                    >
                      <p className="text-sm break-words">{msg.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}

            {typingUsers.length > 0 && (
              <div className="flex justify-start">
                <div className="bg-gray-200 px-4 py-2 rounded-2xl rounded-bl-none">
                  <p className="text-sm text-gray-600 italic">
                    {typingUsers.join(', ')}{' '}
                    {typingUsers.length === 1 ? 'is' : 'are'} typing...
                  </p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="md:hidden bg-gray-50 px-4 py-2 border-t border-gray-200 flex items-center justify-center">
            <Users size={16} className="text-green-600 mr-2" />
            <span className="text-sm font-medium text-green-700">
              {onlineUsers.length} user{onlineUsers.length !== 1 ? 's' : ''}{' '}
              online
            </span>
          </div>

          <div className="bg-white border-t border-gray-200 p-4">
            <div className="flex space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => {
                  setInputMessage(e.target.value);
                  handleTyping();
                }}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:border-blue-500 transition-colors"
                maxLength={500}
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim()}
                className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-3 rounded-full hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatApp;
