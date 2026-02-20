  require('dotenv').config();
  const express = require('express');
  const http = require('http');
  const { Server } = require('socket.io');
  const mongoose = require('mongoose');
  const cors = require('cors');
  const { v4: uuidv4 } = require('uuid');

  const authRoutes = require('./routes/auth');
  const meetingRoutes = require('./routes/meetings');
  const recordingRoutes = require('./routes/recordings');
  const userRoutes = require('./routes/users');

  const app = express();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Middleware
  app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true
  }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static('uploads'));

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/meetings', meetingRoutes);
  app.use('/api/recordings', recordingRoutes);
  app.use('/api/users', userRoutes);

  app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

  // =============================================
  // SIGNALING SERVER (WebRTC)
  // =============================================
  const rooms = new Map(); // roomId -> { participants: Map<socketId, userInfo> }
  const chatMessages = new Map(); // roomId -> messages[]

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join a room
    socket.on('join-room', ({ roomId, userId, userName, avatar }) => {
      socket.join(roomId);

      if (!rooms.has(roomId)) {
        rooms.set(roomId, { participants: new Map(), hostId: socket.id, startedAt: new Date() });
      }

      const room = rooms.get(roomId);
      room.participants.set(socket.id, { userId, userName, avatar, socketId: socket.id, joinedAt: new Date(), isMuted: false, isVideoOff: false });

      // Notify existing participants about the new peer
      const existingParticipants = Array.from(room.participants.values()).filter(p => p.socketId !== socket.id);
      socket.emit('existing-participants', existingParticipants);

      // Notify others about the new participant
      socket.to(roomId).emit('user-joined', {
        socketId: socket.id,
        userId,
        userName,
        avatar,
        joinedAt: new Date()
      });

      // Send chat history to new participant
      if (chatMessages.has(roomId)) {
        socket.emit('chat-history', chatMessages.get(roomId));
      }

      // Send current room info
      socket.emit('room-info', {
        roomId,
        participantCount: room.participants.size,
        hostId: room.hostId,
        startedAt: room.startedAt
      });

      console.log(`${userName} joined room ${roomId}. Total: ${room.participants.size}`);
    });

    // WebRTC Signaling
    socket.on('offer', ({ offer, to, roomId }) => {
      socket.to(to).emit('offer', { offer, from: socket.id });
    });

    socket.on('answer', ({ answer, to }) => {
      socket.to(to).emit('answer', { answer, from: socket.id });
    });

    socket.on('ice-candidate', ({ candidate, to }) => {
      socket.to(to).emit('ice-candidate', { candidate, from: socket.id });
    });

    // Media state changes
    socket.on('toggle-audio', ({ roomId, isMuted }) => {
      const room = rooms.get(roomId);
      if (room && room.participants.has(socket.id)) {
        room.participants.get(socket.id).isMuted = isMuted;
        socket.to(roomId).emit('participant-audio-changed', { socketId: socket.id, isMuted });
      }
    });

    socket.on('toggle-video', ({ roomId, isVideoOff }) => {
      const room = rooms.get(roomId);
      if (room && room.participants.has(socket.id)) {
        room.participants.get(socket.id).isVideoOff = isVideoOff;
        socket.to(roomId).emit('participant-video-changed', { socketId: socket.id, isVideoOff });
      }
    });

    socket.on('screen-share-started', ({ roomId }) => {
      socket.to(roomId).emit('participant-screen-share', { socketId: socket.id, isSharing: true });
    });

    socket.on('screen-share-stopped', ({ roomId }) => {
      socket.to(roomId).emit('participant-screen-share', { socketId: socket.id, isSharing: false });
    });

    // Chat
    socket.on('send-message', ({ roomId, message, userName, avatar, encrypted }) => {
      const msg = {
        id: uuidv4(),
        socketId: socket.id,
        userName,
        avatar,
        message,
        encrypted: encrypted || false,
        timestamp: new Date().toISOString()
      };

      if (!chatMessages.has(roomId)) chatMessages.set(roomId, []);
      const msgs = chatMessages.get(roomId);
      msgs.push(msg);
      if (msgs.length > 200) msgs.shift(); // keep last 200

      io.to(roomId).emit('new-message', msg);
    });

    // Reactions
    socket.on('send-reaction', ({ roomId, reaction, userName }) => {
      io.to(roomId).emit('reaction', { socketId: socket.id, reaction, userName });
    });

    // Raise hand
    socket.on('raise-hand', ({ roomId, userName }) => {
      socket.to(roomId).emit('hand-raised', { socketId: socket.id, userName });
    });

    // Recording events
    socket.on('recording-started', ({ roomId, userName }) => {
      socket.to(roomId).emit('recording-started', { startedBy: userName });
    });
    socket.on('recording-stopped', ({ roomId }) => {
      socket.to(roomId).emit('recording-stopped');
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      rooms.forEach((room, roomId) => {
        if (room.participants.has(socket.id)) {
          const user = room.participants.get(socket.id);
          room.participants.delete(socket.id);
          socket.to(roomId).emit('user-left', { socketId: socket.id, userName: user.userName });

          if (room.participants.size === 0) {
            setTimeout(() => {
              if (rooms.has(roomId) && rooms.get(roomId).participants.size === 0) {
                rooms.delete(roomId);
                chatMessages.delete(roomId);
              }
            }, 30000); // cleanup empty room after 30s
          }
        }
      });
    });
  });

  // MongoDB connection
  const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/videoconf';
  mongoose.connect(MONGODB_URI)
    .then(() => console.log('✅ MongoDB connected'))
    .catch(err => console.log('⚠️  MongoDB connection error (running without DB):', err.message));

  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 WebSocket server ready`);
  });