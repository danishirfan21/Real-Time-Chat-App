const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

const JWT_SECRET = 'your-secret-key-change-in-production';
const PORT = 5000;

// In-memory storage
const messages = [];
const users = new Map(); // socketId -> user info
const typingUsers = new Set();

// Mock authentication endpoint
app.post('/api/auth/login', (req, res) => {
  const { username } = req.body;

  if (!username || username.trim() === '') {
    return res.status(400).json({ error: 'Username is required' });
  }

  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, username });
});

// Middleware to verify JWT from socket handshake
io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication error'));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.username = decoded.username;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.username}`);

  // Add user to users map
  users.set(socket.id, {
    id: socket.id,
    username: socket.username,
  });

  // Send existing messages to newly connected user
  socket.emit('previous_messages', messages);

  // Broadcast updated user list to all clients
  io.emit('users_update', Array.from(users.values()));

  // Handle new message
  socket.on('send_message', (data) => {
    const message = {
      id: Date.now() + Math.random(),
      username: socket.username,
      text: data.text,
      timestamp: new Date().toISOString(),
    };

    messages.push(message);

    // Keep only last 100 messages in memory
    if (messages.length > 100) {
      messages.shift();
    }

    io.emit('new_message', message);
  });

  // Handle typing indicator
  socket.on('typing_start', () => {
    typingUsers.add(socket.username);
    socket.broadcast.emit('user_typing', {
      username: socket.username,
      typingUsers: Array.from(typingUsers),
    });
  });

  socket.on('typing_stop', () => {
    typingUsers.delete(socket.username);
    socket.broadcast.emit('user_typing', {
      username: socket.username,
      typingUsers: Array.from(typingUsers),
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.username}`);
    users.delete(socket.id);
    typingUsers.delete(socket.username);

    io.emit('users_update', Array.from(users.values()));
    io.emit('user_typing', {
      username: socket.username,
      typingUsers: Array.from(typingUsers),
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
