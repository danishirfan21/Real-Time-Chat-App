# Real-Time Chat App - Setup Guide

## 🚀 Features Implemented

✅ **Real-time messaging** with Socket.IO  
✅ **JWT Authentication** (mock login)  
✅ **Online users list** with real-time updates  
✅ **Typing indicators** showing who's typing  
✅ **Auto-scroll** to latest messages  
✅ **Message timestamps**  
✅ **In-memory message storage**  
✅ **Mobile responsive** design  
✅ **Browser notifications** for new messages when tab is inactive  
✅ **Clean UI** with Tailwind CSS  

---

## 📁 Project Structure

```
chat-app/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── .env
└── frontend/
    ├── src/
    │   ├── App.js
    │   ├── components/
    │   │   └── ChatApp.jsx
    │   └── index.js
    ├── package.json
    ├── tailwind.config.js
    └── public/
```

---

## 🛠️ Backend Setup

### 1. Initialize Backend

```bash
mkdir chat-backend
cd chat-backend
npm init -y
npm install express socket.io cors jsonwebtoken
npm install --save-dev nodemon
```

### 2. Create server.js

Copy the provided `server.js` code.

### 3. Run Backend

```bash
npm start
# or for development with auto-reload:
npm run dev
```

Backend will run on `http://localhost:5000`

---

## 🎨 Frontend Setup

### 1. Create React App

```bash
npx create-react-app chat-frontend
cd chat-frontend
npm install socket.io-client lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### 2. Configure Tailwind CSS

**tailwind.config.js:**
```javascript
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

**src/index.css:**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 3. Replace Mock Socket with Real Socket.IO

In the React component, replace the `MockSocket` class with real Socket.IO:

```javascript
import io from 'socket.io-client';

// Remove MockSocket class and replace with:
const SOCKET_URL = 'http://localhost:5000';

// In handleLogin function:
const socket = io(SOCKET_URL, {
  auth: { token: mockToken }
});

socketRef.current = socket;

// Rest of the code remains the same
```

### 4. Run Frontend

```bash
npm start
```

Frontend will run on `http://localhost:3000`

---

## 🔐 Authentication Flow

1. User enters username on login screen
2. Frontend sends POST request to `/api/auth/login`
3. Backend generates JWT token
4. Frontend stores token and connects to Socket.IO with token
5. Backend verifies token on socket connection
6. User joins chat room

---

## 🔌 Socket.IO Events

### Client → Server

| Event | Data | Description |
|-------|------|-------------|
| `send_message` | `{ text: string }` | Send a new message |
| `typing_start` | - | User started typing |
| `typing_stop` | - | User stopped typing |

### Server → Client

| Event | Data | Description |
|-------|------|-------------|
| `previous_messages` | `Message[]` | Load chat history |
| `new_message` | `Message` | New message received |
| `users_update` | `User[]` | Updated online users list |
| `user_typing` | `{ username, typingUsers[] }` | Typing status update |

---

## 💾 Optional: MongoDB Integration

To persist messages to MongoDB:

### 1. Install MongoDB

```bash
npm install mongoose
```

### 2. Add to server.js

```javascript
const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/chatapp', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// Message Schema
const messageSchema = new mongoose.Schema({
  username: String,
  text: String,
  timestamp: { type: Date, default: Date.now }
});

const Message = mongoose.model('Message', messageSchema);

// Replace in-memory messages array with:
io.on('connection', (socket) => {
  // Load previous messages from DB
  Message.find()
    .sort({ timestamp: -1 })
    .limit(100)
    .then(messages => {
      socket.emit('previous_messages', messages.reverse());
    });

  // Save new messages to DB
  socket.on('send_message', async (data) => {
    const message = new Message({
      username: socket.username,
      text: data.text
    });
    await message.save();
    io.emit('new_message', message);
  });
});
```

---

## 🔔 Browser Notifications

Notifications are already implemented! They will:
- Request permission on first login
- Show when tab is not focused
- Display sender name and message preview

---

## 🎯 Testing the App

### Test Multiple Users

1. Open `http://localhost:3000` in multiple browser windows
2. Login with different usernames
3. Send messages and see them appear in real-time
4. Try typing to see typing indicators
5. Blur one window and send from another to see notifications

---

## 🚀 Production Deployment

### Backend (Heroku, Railway, Render)

```bash
# Add to package.json
"engines": {
  "node": "18.x"
}

# Update CORS origin
const io = socketIo(server, {
  cors: {
    origin: "https://your-frontend-domain.com",
    methods: ["GET", "POST"]
  }
});
```

### Frontend (Vercel, Netlify)

Update Socket URL:
```javascript
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
```

Add `.env`:
```
REACT_APP_SOCKET_URL=https://your-backend-domain.com
```

---

## 🔧 Customization Ideas

- Add private messaging
- Add message reactions (emoji)
- Add file/image upload
- Add message edit/delete
- Add chat rooms/channels
- Add user avatars
- Add sound notifications
- Add message search
- Add dark mode
- Add message encryption

---

## 📝 Notes

- JWT secret should be stored in environment variables
- Messages are stored in-memory by default (lost on restart)
- Use MongoDB or Redis for production persistence
- Implement rate limiting for production
- Add input sanitization to prevent XSS
- Consider using HTTPS and WSS in production

---

## 🐛 Troubleshooting

**CORS Error:**
- Ensure backend CORS origin matches frontend URL
- Check if both servers are running

**Socket Connection Failed:**
- Verify backend is running on port 5000
- Check browser console for errors
- Ensure JWT token is valid

**Messages Not Appearing:**
- Check socket connection status
- Verify event names match between client/server
- Look at browser console and server logs

---

Enjoy your real-time chat app! 🎉