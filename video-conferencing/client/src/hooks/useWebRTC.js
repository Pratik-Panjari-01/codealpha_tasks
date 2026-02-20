import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    // Add TURN servers for production
  ]
};

export const useWebRTC = ({ roomId, user, onMessage, onParticipantJoined, onParticipantLeft }) => {
  const socketRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peerConnectionsRef = useRef({}); // socketId -> RTCPeerConnection
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({}); // socketId -> { stream, userInfo }
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState([]);
  const [roomInfo, setRoomInfo] = useState(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  // Initialize local media
  const initLocalStream = useCallback(async (video = true, audio = true) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false,
        audio: audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error('Error accessing media:', err);
      throw err;
    }
  }, []);

  // Create peer connection
  const createPeerConnection = useCallback((socketId, userInfo) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current[socketId] = pc;

    // Add local tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Handle ICE candidates
    pc.onicecandidate = (e) => {
      if (e.candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', { candidate: e.candidate, to: socketId });
      }
    };

    // Handle remote stream
    pc.ontrack = (e) => {
      const [remoteStream] = e.streams;
      setRemoteStreams(prev => ({
        ...prev,
        [socketId]: { stream: remoteStream, userInfo }
      }));
    };

    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        setRemoteStreams(prev => {
          const next = { ...prev };
          delete next[socketId];
          return next;
        });
        delete peerConnectionsRef.current[socketId];
      }
    };

    return pc;
  }, []);

  // Join room & setup socket
  useEffect(() => {
    if (!roomId || !user) return;

    socketRef.current = io(SOCKET_URL, { transports: ['websocket'] });
    const socket = socketRef.current;

    initLocalStream().then(() => {
      socket.emit('join-room', {
        roomId,
        userId: user._id || user.id,
        userName: user.name,
        avatar: user.avatar || ''
      });
    }).catch(err => {
      console.warn('Media init failed, joining without media:', err);
      socket.emit('join-room', {
        roomId,
        userId: user._id || user.id,
        userName: user.name,
        avatar: user.avatar || ''
      });
    });

    // Existing participants when joining
    socket.on('existing-participants', async (existingParticipants) => {
      setParticipants(existingParticipants);
      for (const participant of existingParticipants) {
        const pc = createPeerConnection(participant.socketId, participant);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('offer', { offer, to: participant.socketId, roomId });
      }
    });

    socket.on('room-info', (info) => setRoomInfo(info));

    // New user joined - wait for their offer
    socket.on('user-joined', (userInfo) => {
      setParticipants(prev => [...prev.filter(p => p.socketId !== userInfo.socketId), userInfo]);
      onParticipantJoined?.(userInfo);
    });

    // Receive offer
    socket.on('offer', async ({ offer, from }) => {
      const pc = createPeerConnection(from, participants.find(p => p.socketId === from) || {});
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('answer', { answer, to: from });
    });

    // Receive answer
    socket.on('answer', async ({ answer, from }) => {
      const pc = peerConnectionsRef.current[from];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    });

    // ICE candidate
    socket.on('ice-candidate', async ({ candidate, from }) => {
      const pc = peerConnectionsRef.current[from];
      if (pc && candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) {}
      }
    });

    // User left
    socket.on('user-left', ({ socketId, userName }) => {
      setParticipants(prev => prev.filter(p => p.socketId !== socketId));
      setRemoteStreams(prev => {
        const next = { ...prev };
        delete next[socketId];
        return next;
      });
      if (peerConnectionsRef.current[socketId]) {
        peerConnectionsRef.current[socketId].close();
        delete peerConnectionsRef.current[socketId];
      }
      onParticipantLeft?.({ socketId, userName });
    });

    // Participant media changes
    socket.on('participant-audio-changed', ({ socketId, isMuted }) => {
      setParticipants(prev => prev.map(p => p.socketId === socketId ? { ...p, isMuted } : p));
    });

    socket.on('participant-video-changed', ({ socketId, isVideoOff }) => {
      setParticipants(prev => prev.map(p => p.socketId === socketId ? { ...p, isVideoOff } : p));
    });

    socket.on('participant-screen-share', ({ socketId, isSharing }) => {
      setParticipants(prev => prev.map(p => p.socketId === socketId ? { ...p, isSharing } : p));
    });

    // Chat
    socket.on('chat-history', (msgs) => setMessages(msgs));
    socket.on('new-message', (msg) => {
      setMessages(prev => [...prev, msg]);
      onMessage?.(msg);
    });

    // Recording notifications
    socket.on('recording-started', ({ startedBy }) => {
      setIsRecording(true);
    });
    socket.on('recording-stopped', () => setIsRecording(false));

    return () => {
      Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
      peerConnectionsRef.current = {};
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
      }
      socket.disconnect();
    };
  }, [roomId, user]);

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (!localStreamRef.current) return;
    const audioTracks = localStreamRef.current.getAudioTracks();
    audioTracks.forEach(t => { t.enabled = !t.enabled; });
    const muted = !audioTracks[0]?.enabled;
    setIsMuted(muted);
    socketRef.current?.emit('toggle-audio', { roomId, isMuted: muted });
  }, [roomId]);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (!localStreamRef.current) return;
    const videoTracks = localStreamRef.current.getVideoTracks();
    videoTracks.forEach(t => { t.enabled = !t.enabled; });
    const off = !videoTracks[0]?.enabled;
    setIsVideoOff(off);
    socketRef.current?.emit('toggle-video', { roomId, isVideoOff: off });
  }, [roomId]);

  // Screen share
  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: true
      });
      screenStreamRef.current = screenStream;

      const videoTrack = screenStream.getVideoTracks()[0];

      // Replace video track in all peer connections
      Object.values(peerConnectionsRef.current).forEach(pc => {
        const sender = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) sender.replaceTrack(videoTrack);
      });

      // Update local stream display
      const newStream = new MediaStream([
        videoTrack,
        ...localStreamRef.current.getAudioTracks()
      ]);
      setLocalStream(newStream);
      setIsScreenSharing(true);
      socketRef.current?.emit('screen-share-started', { roomId });

      videoTrack.onended = () => stopScreenShare();
    } catch (err) {
      console.error('Screen share error:', err);
    }
  }, [roomId]);

  const stopScreenShare = useCallback(async () => {
    if (!screenStreamRef.current) return;
    screenStreamRef.current.getTracks().forEach(t => t.stop());
    screenStreamRef.current = null;

    // Re-init camera
    const cameraTrack = localStreamRef.current.getVideoTracks()[0];
    Object.values(peerConnectionsRef.current).forEach(pc => {
      const sender = pc.getSenders().find(s => s.track?.kind === 'video');
      if (sender) sender.replaceTrack(cameraTrack);
    });

    setLocalStream(localStreamRef.current);
    setIsScreenSharing(false);
    socketRef.current?.emit('screen-share-stopped', { roomId });
  }, [roomId]);

  // Chat
  const sendMessage = useCallback((message, encrypted = false) => {
    socketRef.current?.emit('send-message', {
      roomId,
      message,
      userName: user.name,
      avatar: user.avatar || '',
      encrypted
    });
  }, [roomId, user]);

  // Reactions
  const sendReaction = useCallback((reaction) => {
    socketRef.current?.emit('send-reaction', { roomId, reaction, userName: user.name });
  }, [roomId, user]);

  // Recording
  const startRecording = useCallback(() => {
    if (!localStreamRef.current) return;
    recordedChunksRef.current = [];
    const allStreams = [localStreamRef.current, ...Object.values(peerConnectionsRef.current).map(() => null)].filter(Boolean);
    const mr = new MediaRecorder(localStreamRef.current, { mimeType: 'video/webm;codecs=vp9,opus' });
    mr.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
    mr.start(1000);
    mediaRecorderRef.current = mr;
    setIsRecording(true);
    socketRef.current?.emit('recording-started', { roomId, userName: user.name });
  }, [roomId, user]);

  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current) { resolve(null); return; }
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        recordedChunksRef.current = [];
        setIsRecording(false);
        socketRef.current?.emit('recording-stopped', { roomId });
        resolve({ blob, url });
      };
      mediaRecorderRef.current.stop();
    });
  }, [roomId]);

  // Leave room
  const leaveRoom = useCallback(() => {
    socketRef.current?.disconnect();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
    }
  }, []);

  return {
    localStream,
    remoteStreams,
    participants,
    isMuted,
    isVideoOff,
    isScreenSharing,
    isRecording,
    messages,
    roomInfo,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    sendMessage,
    sendReaction,
    startRecording,
    stopRecording,
    leaveRoom,
    socket: socketRef.current
  };
};