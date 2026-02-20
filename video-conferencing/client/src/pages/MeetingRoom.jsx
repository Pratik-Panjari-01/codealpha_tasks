import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWebRTC } from '../hooks/useWebRTC';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

// Video Tile Component
const VideoTile = ({ stream, userName, isMuted, isVideoOff, isLocal, isScreenSharing, size = 'normal' }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const initials = userName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div style={{
      ...tileStyles.container,
      ...(size === 'large' ? tileStyles.large : {}),
      ...(isScreenSharing ? tileStyles.screenShare : {})
    }}>
      {(!stream || isVideoOff) ? (
        <div style={tileStyles.avatar}>
          <div style={tileStyles.avatarInner}>{initials}</div>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      )}
      <div style={tileStyles.overlay}>
        <div style={tileStyles.nameTag}>
          {isMuted && <span style={{ color: '#f25c54', fontSize: 12 }}>🔇</span>}
          <span>{isLocal ? `${userName} (You)` : userName}</span>
        </div>
        {isScreenSharing && (
          <div style={tileStyles.screenShareBadge}>📺 Presenting</div>
        )}
      </div>
    </div>
  );
};

const tileStyles = {
  container: {
    position: 'relative',
    background: 'var(--bg-2)',
    borderRadius: 16,
    overflow: 'hidden',
    border: '1px solid var(--border)',
    aspectRatio: '16/9',
    minHeight: 140
  },
  large: {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 2px var(--accent-dim)'
  },
  screenShare: {
    borderColor: 'var(--green)',
    boxShadow: '0 0 0 2px var(--green-dim)'
  },
  avatar: {
    width: '100%', height: '100%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, var(--bg-3), var(--bg-2))'
  },
  avatarInner: {
    width: 72, height: 72,
    borderRadius: '50%',
    background: 'var(--accent)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'var(--font-display)',
    fontSize: 26, fontWeight: 700, color: 'white'
  },
  overlay: {
    position: 'absolute', inset: 0,
    padding: '12px',
    display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'
  },
  nameTag: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: 'rgba(0,0,0,0.65)',
    backdropFilter: 'blur(8px)',
    padding: '5px 10px',
    borderRadius: 8,
    fontSize: 12, fontWeight: 500,
    alignSelf: 'flex-start',
    maxWidth: '80%'
  },
  screenShareBadge: {
    position: 'absolute', top: 12, right: 12,
    background: 'var(--green-dim)',
    color: 'var(--green)',
    padding: '4px 10px',
    borderRadius: 8,
    fontSize: 11, fontWeight: 600,
    border: '1px solid rgba(48,212,138,0.3)'
  }
};

// Chat panel
const ChatPanel = ({ messages, onSend, currentUser }) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div style={panelStyles.container}>
      <div style={panelStyles.header}>
        <span style={panelStyles.headerTitle}>Chat</span>
        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{messages.length} messages</span>
      </div>
      <div style={panelStyles.messages}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 13, padding: '40px 0' }}>
            No messages yet. Say hello! 👋
          </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.userName === currentUser?.name;
          return (
            <div key={msg.id} style={{ ...panelStyles.message, ...(isMe ? panelStyles.messageMe : {}) }}>
              {!isMe && <div style={panelStyles.msgName}>{msg.userName}</div>}
              <div style={{ ...panelStyles.msgBubble, ...(isMe ? panelStyles.msgBubbleMe : {}) }}>
                {msg.encrypted && <span style={{ fontSize: 10, opacity: 0.6 }}>🔒 </span>}
                {msg.message}
              </div>
              <div style={panelStyles.msgTime}>{format(new Date(msg.timestamp), 'h:mm a')}</div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <div style={panelStyles.inputArea}>
        <input
          placeholder="Type a message..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
          style={{ background: 'var(--bg-3)', flex: 1, fontSize: 13 }}
        />
        <button
          onClick={handleSend}
          style={{ background: 'var(--accent)', border: 'none', borderRadius: 10, padding: '10px 16px', color: 'white', cursor: 'pointer', flexShrink: 0 }}
        >
          ↑
        </button>
      </div>
    </div>
  );
};

const panelStyles = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
  header: { padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 },
  messages: { flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 },
  message: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  messageMe: { alignItems: 'flex-end' },
  msgName: { fontSize: 11, color: 'var(--text-3)', paddingLeft: 4 },
  msgBubble: { background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: '4px 14px 14px 14px', padding: '8px 14px', fontSize: 13, maxWidth: '80%', wordBreak: 'break-word' },
  msgBubbleMe: { background: 'var(--accent-dim)', border: '1px solid rgba(124,106,247,0.2)', borderRadius: '14px 4px 14px 14px', color: 'var(--text-0)' },
  msgTime: { fontSize: 10, color: 'var(--text-3)' },
  inputArea: { padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }
};

// Participants panel
const ParticipantsPanel = ({ participants, localUser }) => (
  <div style={panelStyles.container}>
    <div style={panelStyles.header}>
      <span style={panelStyles.headerTitle}>Participants</span>
      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{participants.length + 1} in call</span>
    </div>
    <div style={{ ...panelStyles.messages, gap: 4 }}>
      {/* Local user */}
      <div style={participantItem}>
        <div style={partAvatar}>{localUser?.name?.[0] || 'Y'}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>{localUser?.name || 'You'} (You)</div>
          <div style={{ fontSize: 11, color: 'var(--green)' }}>● Connected</div>
        </div>
      </div>
      {participants.map(p => (
        <div key={p.socketId} style={participantItem}>
          <div style={partAvatar}>{p.userName?.[0] || '?'}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{p.userName}</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>
              {p.isMuted ? '🔇 Muted' : '🎤 Active'}
              {p.isVideoOff ? ' · 📷 Off' : ''}
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const participantItem = { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-3)', border: '1px solid var(--border)' };
const partAvatar = { width: 36, height: 36, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 };

// Control button
const ControlBtn = ({ onClick, icon, label, active, danger, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      background: danger ? 'var(--red)' : active ? 'var(--bg-3)' : 'var(--bg-4)',
      border: `1px solid ${danger ? 'transparent' : 'var(--border)'}`,
      borderRadius: 16, padding: '12px 16px', cursor: disabled ? 'not-allowed' : 'pointer',
      color: danger ? 'white' : active ? 'var(--accent-light)' : 'var(--text-1)',
      opacity: disabled ? 0.4 : 1,
      transition: 'var(--transition)', minWidth: 64
    }}
    title={label}
  >
    <span style={{ fontSize: 22 }}>{icon}</span>
    <span style={{ fontSize: 10, fontWeight: 500 }}>{label}</span>
  </button>
);

// ============================================
// MAIN ROOM COMPONENT
// ============================================
export default function MeetingRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sidePanel, setSidePanel] = useState(null); // 'chat' | 'participants' | null
  const [reactions, setReactions] = useState([]);
  const [layout, setLayout] = useState('grid'); // 'grid' | 'spotlight'
  const [recordingUrl, setRecordingUrl] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef(null);

  const currentUser = user || JSON.parse(localStorage.getItem('user') || '{"name":"Guest"}');

  const {
    localStream,
    remoteStreams,
    participants,
    isMuted,
    isVideoOff,
    isScreenSharing,
    isRecording,
    messages,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    sendMessage,
    startRecording,
    stopRecording,
    leaveRoom
  } = useWebRTC({
    roomId,
    user: currentUser,
    onMessage: (msg) => {
      if (msg.userName !== currentUser.name) {
        toast(msg.message, { icon: `💬 ${msg.userName}:`, duration: 3000 });
      }
    },
    onParticipantJoined: (p) => toast(`${p.userName} joined`, { icon: '👋' }),
    onParticipantLeft: (p) => toast(`${p.userName} left`, { icon: '👋' }),
  });

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => setElapsedTime(t => t + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const handleLeave = () => {
    leaveRoom();
    navigate('/dashboard');
  };

  const handleRecording = async () => {
    if (isRecording) {
      const result = await stopRecording();
      if (result) {
        setRecordingUrl(result.url);
        toast.success('Recording saved!');
      }
    } else {
      startRecording();
      toast('Recording started', { icon: '⏺' });
    }
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Meeting link copied!');
  };

  const remoteEntries = Object.entries(remoteStreams);
  const totalStreams = 1 + remoteEntries.length;

  const getGridCols = () => {
    if (totalStreams === 1) return 1;
    if (totalStreams <= 2) return 2;
    if (totalStreams <= 4) return 2;
    return 3;
  };

  return (
    <div style={roomStyles.page}>
      {/* Top bar */}
      <div style={roomStyles.topBar}>
        <div style={roomStyles.topLeft}>
          <div style={roomStyles.logo}>
            <svg width="16" height="16" viewBox="0 0 28 28" fill="none">
              <path d="M8 9h8a3 3 0 010 6H8V9z" fill="#7c6af7"/>
              <path d="M18 11l6-3v12l-6-3V11z" fill="#9d8ff9"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-display)' }}>Meeting Room</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{roomId?.substring(0, 12)}...</div>
          </div>
        </div>

        <div style={roomStyles.topCenter}>
          {isRecording && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--red-dim)', border: '1px solid rgba(242,92,84,0.3)', borderRadius: 999, padding: '4px 12px' }}>
              <div className="dot-live" />
              <span style={{ fontSize: 12, color: 'var(--red)', fontWeight: 600 }}>REC {formatTime(elapsedTime)}</span>
            </div>
          )}
          {!isRecording && (
            <div style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 999, padding: '4px 14px', fontSize: 12, color: 'var(--text-2)' }}>
              ⏱ {formatTime(elapsedTime)}
            </div>
          )}
        </div>

        <div style={roomStyles.topRight}>
          <button className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12, gap: 6 }} onClick={copyRoomLink}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
            </svg>
            Copy Link
          </button>
          <button className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => setLayout(l => l === 'grid' ? 'spotlight' : 'grid')}>
            {layout === 'grid' ? '⊞' : '◻'} {layout === 'grid' ? 'Grid' : 'Spotlight'}
          </button>
        </div>
      </div>

      {/* Video area + side panel */}
      <div style={roomStyles.body}>
        {/* Video grid */}
        <div style={roomStyles.videoArea}>
          {totalStreams === 0 ? (
            <div style={roomStyles.waiting}>
              <div style={{ fontSize: 64, marginBottom: 16, animation: 'float 3s ease infinite' }}>👋</div>
              <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: 8 }}>Waiting for others...</h2>
              <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 24 }}>Share the meeting link to invite people</p>
              <button className="btn btn-primary" onClick={copyRoomLink}>Copy Meeting Link</button>
            </div>
          ) : (
            <div style={{
              ...roomStyles.grid,
              gridTemplateColumns: `repeat(${getGridCols()}, 1fr)`,
            }}>
              {/* Local stream */}
              <VideoTile
                stream={localStream}
                userName={currentUser?.name || 'You'}
                isMuted={isMuted}
                isVideoOff={isVideoOff}
                isLocal={true}
                isScreenSharing={isScreenSharing}
                size={totalStreams === 1 ? 'large' : 'normal'}
              />
              {/* Remote streams */}
              {remoteEntries.map(([socketId, { stream, userInfo }]) => (
                <VideoTile
                  key={socketId}
                  stream={stream}
                  userName={userInfo?.userName || 'Participant'}
                  isMuted={userInfo?.isMuted}
                  isVideoOff={userInfo?.isVideoOff}
                  isScreenSharing={userInfo?.isSharing}
                />
              ))}
            </div>
          )}

          {/* Reactions */}
          <div style={roomStyles.reactions}>
            {reactions.map((r, i) => (
              <span key={i} style={roomStyles.reaction}>{r}</span>
            ))}
          </div>
        </div>

        {/* Side Panel */}
        {sidePanel && (
          <div style={roomStyles.sidePanel} className="animate-slide-in">
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 16px 0' }}>
              <button
                style={{ background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: 18 }}
                onClick={() => setSidePanel(null)}
              >✕</button>
            </div>
            {sidePanel === 'chat' && (
              <ChatPanel messages={messages} onSend={sendMessage} currentUser={currentUser} />
            )}
            {sidePanel === 'participants' && (
              <ParticipantsPanel participants={participants} localUser={currentUser} />
            )}
          </div>
        )}
      </div>

      {/* Control bar */}
      <div style={roomStyles.controls}>
        <div style={roomStyles.controlGroup}>
          <ControlBtn
            onClick={toggleAudio}
            icon={isMuted ? '🔇' : '🎤'}
            label={isMuted ? 'Unmute' : 'Mute'}
            active={!isMuted}
          />
          <ControlBtn
            onClick={toggleVideo}
            icon={isVideoOff ? '📷' : '🎥'}
            label={isVideoOff ? 'Start Video' : 'Stop Video'}
            active={!isVideoOff}
          />
          <ControlBtn
            onClick={isScreenSharing ? stopScreenShare : startScreenShare}
            icon="🖥"
            label={isScreenSharing ? 'Stop Share' : 'Share Screen'}
            active={isScreenSharing}
          />
        </div>

        <div style={{ ...roomStyles.controlGroup, borderLeft: '1px solid var(--border)', borderRight: '1px solid var(--border)', paddingLeft: 16, paddingRight: 16 }}>
          <ControlBtn
            onClick={() => setSidePanel(sidePanel === 'chat' ? null : 'chat')}
            icon="💬"
            label={`Chat${messages.length > 0 ? ` (${messages.length})` : ''}`}
            active={sidePanel === 'chat'}
          />
          <ControlBtn
            onClick={() => setSidePanel(sidePanel === 'participants' ? null : 'participants')}
            icon="👥"
            label={`People (${participants.length + 1})`}
            active={sidePanel === 'participants'}
          />
          <ControlBtn
            onClick={handleRecording}
            icon={isRecording ? '⏹' : '⏺'}
            label={isRecording ? 'Stop Rec' : 'Record'}
            active={isRecording}
          />
        </div>

        <div style={roomStyles.controlGroup}>
          <ControlBtn
            onClick={handleLeave}
            icon="📴"
            label="Leave"
            danger
          />
        </div>
      </div>

      {/* Recording download */}
      {recordingUrl && (
        <div style={roomStyles.recordingToast}>
          <span>✅ Recording ready</span>
          <a href={recordingUrl} download="meeting-recording.webm" style={{ color: 'var(--accent-light)', fontWeight: 600, fontSize: 13 }}>
            Download
          </a>
          <button onClick={() => setRecordingUrl(null)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', marginLeft: 4 }}>✕</button>
        </div>
      )}
    </div>
  );
}

const roomStyles = {
  page: {
    height: '100vh', display: 'flex', flexDirection: 'column',
    background: 'var(--bg-0)', overflow: 'hidden'
  },
  topBar: {
    height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 20px',
    background: 'var(--bg-1)',
    borderBottom: '1px solid var(--border)',
    flexShrink: 0, zIndex: 10
  },
  topLeft: { display: 'flex', alignItems: 'center', gap: 12, flex: 1 },
  topCenter: { display: 'flex', alignItems: 'center', gap: 12, flex: 1, justifyContent: 'center' },
  topRight: { display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' },
  logo: { width: 32, height: 32, background: 'var(--bg-3)', borderRadius: 8, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, display: 'flex', overflow: 'hidden' },
  videoArea: { flex: 1, padding: 16, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  waiting: { textAlign: 'center', color: 'var(--text-1)' },
  grid: {
    display: 'grid',
    gap: 12,
    width: '100%',
    maxHeight: '100%',
    alignContent: 'center'
  },
  sidePanel: {
    width: 320, flexShrink: 0,
    background: 'var(--bg-1)',
    borderLeft: '1px solid var(--border)',
    display: 'flex', flexDirection: 'column',
    overflow: 'hidden'
  },
  controls: {
    height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: 16, background: 'var(--bg-1)',
    borderTop: '1px solid var(--border)',
    flexShrink: 0, padding: '0 24px'
  },
  controlGroup: { display: 'flex', gap: 8 },
  reactions: { position: 'absolute', bottom: 20, left: 20, display: 'flex', gap: 8, flexWrap: 'wrap', maxWidth: '200px' },
  reaction: { fontSize: 32, animation: 'float 2s ease forwards' },
  recordingToast: {
    position: 'fixed', bottom: 100, right: 24,
    background: 'var(--bg-2)', border: '1px solid var(--green)',
    borderRadius: 12, padding: '12px 16px',
    display: 'flex', alignItems: 'center', gap: 12,
    fontSize: 13, color: 'var(--text-1)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.4)', zIndex: 100
  }
};