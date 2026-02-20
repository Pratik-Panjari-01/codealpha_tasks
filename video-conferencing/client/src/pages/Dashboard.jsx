import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format, isToday, isTomorrow } from 'date-fns';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [showSchedule, setShowSchedule] = useState(false);
  const [loading, setLoading] = useState(true);
  const [scheduleForm, setScheduleForm] = useState({
    title: '', description: '', scheduledAt: '', duration: 60
  });
  const [joinCode, setJoinCode] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [meetRes, recRes] = await Promise.allSettled([
        api.get('/meetings'),
        api.get('/recordings')
      ]);
      if (meetRes.status === 'fulfilled') setMeetings(meetRes.value.data);
      if (recRes.status === 'fulfilled') setRecordings(recRes.value.data);
    } catch (e) {
      console.log('Fetch error (may be offline):', e.message);
    } finally {
      setLoading(false);
    }
  };

  const startInstantMeeting = async () => {
    try {
      const { v4: uuidv4 } = await import('uuid').catch(() => ({ v4: () => Math.random().toString(36).substr(2, 9)}));
      const roomId = typeof uuidv4 === 'function' ? uuidv4() : Math.random().toString(36).substr(2, 9);
      navigate(`/room/${roomId}`);
    } catch {
      const roomId = Math.random().toString(36).substr(2, 9);
      navigate(`/room/${roomId}`);
    }
  };

  const scheduleMeeting = async (e) => {
    e.preventDefault();
    try {
      await api.post('/meetings', scheduleForm);
      toast.success('Meeting scheduled!');
      setShowSchedule(false);
      fetchData();
    } catch {
      toast.error('Failed to schedule meeting');
    }
  };

  const joinMeeting = () => {
    if (!joinCode.trim()) return toast.error('Enter a meeting code');
    navigate(`/room/${joinCode.trim()}`);
  };

  const formatMeetingTime = (date) => {
    const d = new Date(date);
    if (isToday(d)) return `Today, ${format(d, 'h:mm a')}`;
    if (isTomorrow(d)) return `Tomorrow, ${format(d, 'h:mm a')}`;
    return format(d, 'MMM d, h:mm a');
  };

  const upcoming = meetings.filter(m => m.status === 'scheduled' && new Date(m.scheduledAt) > new Date());
  const past = meetings.filter(m => m.status === 'completed' || new Date(m.scheduledAt) < new Date());

  return (
    <div style={styles.page}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <div style={styles.logoIcon}>
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
              <path d="M8 9h8a3 3 0 010 6H8V9z" fill="#7c6af7"/>
              <path d="M18 11l6-3v12l-6-3V11z" fill="#9d8ff9"/>
            </svg>
          </div>
          <span style={styles.logoText}>NexMeet</span>
        </div>

        <nav style={styles.nav}>
          {[
            { label: 'Dashboard', icon: '⊞', tab: 'upcoming' },
            { label: 'Recordings', icon: '⏺', tab: 'recordings' },
            { label: 'Schedule', icon: '📅', tab: 'schedule' },
          ].map(item => (
            <button
              key={item.tab}
              style={{ ...styles.navItem, ...(activeTab === item.tab ? styles.navItemActive : {}) }}
              onClick={() => {
                setActiveTab(item.tab);
                if (item.tab === 'schedule') setShowSchedule(true);
              }}
            >
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div style={styles.sidebarBottom}>
          <div style={styles.userChip}>
            <div style={styles.avatar}>
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-0)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name || 'Guest'}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email || 'guest'}</div>
            </div>
            <button style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 12 }} onClick={logout}>
              Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main style={styles.main}>
        {/* Header actions */}
        <div style={styles.header}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700 }}>
              Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0] || 'Guest'} 👋
            </h1>
            <p style={{ color: 'var(--text-2)', fontSize: 14, marginTop: 4 }}>
              {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
        </div>

        {/* Quick actions */}
        <div style={styles.actions}>
          <button style={styles.primaryAction} onClick={startInstantMeeting}>
            <div style={styles.actionIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="23 7 16 12 23 17 23 7"/>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>New Meeting</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Start instantly</div>
            </div>
          </button>

          <div style={styles.joinAction}>
            <input
              placeholder="Enter code or link"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && joinMeeting()}
              style={{ background: 'var(--bg-3)', flex: 1 }}
            />
            <button className="btn btn-ghost" onClick={joinMeeting} style={{ flexShrink: 0 }}>
              Join
            </button>
          </div>

          <button style={styles.scheduleAction} onClick={() => setShowSchedule(true)}>
            <div style={styles.actionIcon2}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Schedule</div>
              <div style={{ fontSize: 12, opacity: 0.6 }}>For later</div>
            </div>
          </button>
        </div>

        {/* Meetings tabs */}
        <div style={styles.section}>
          <div style={styles.tabs}>
            <button style={{ ...styles.tab, ...(activeTab === 'upcoming' ? styles.tabActive : {}) }} onClick={() => setActiveTab('upcoming')}>
              Upcoming <span style={styles.tabCount}>{upcoming.length}</span>
            </button>
            <button style={{ ...styles.tab, ...(activeTab === 'past' ? styles.tabActive : {}) }} onClick={() => setActiveTab('past')}>
              Past <span style={styles.tabCount}>{past.length}</span>
            </button>
            <button style={{ ...styles.tab, ...(activeTab === 'recordings' ? styles.tabActive : {}) }} onClick={() => setActiveTab('recordings')}>
              Recordings <span style={styles.tabCount}>{recordings.length}</span>
            </button>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
              <div className="spinner" style={{ width: 32, height: 32 }} />
            </div>
          ) : (
            <div style={styles.meetingList}>
              {activeTab === 'upcoming' && (
                upcoming.length === 0 ? (
                  <EmptyState icon="📅" title="No upcoming meetings" subtitle="Schedule a meeting or start one instantly" />
                ) : upcoming.map(m => (
                  <MeetingCard key={m._id} meeting={m} onJoin={() => navigate(`/room/${m.roomId}`)} formatTime={formatMeetingTime} />
                ))
              )}
              {activeTab === 'past' && (
                past.length === 0 ? (
                  <EmptyState icon="🕐" title="No past meetings" subtitle="Your meeting history will appear here" />
                ) : past.slice(0, 10).map(m => (
                  <MeetingCard key={m._id} meeting={m} isPast formatTime={formatMeetingTime} />
                ))
              )}
              {activeTab === 'recordings' && (
                recordings.length === 0 ? (
                  <EmptyState icon="⏺" title="No recordings yet" subtitle="Record a meeting to save it here" />
                ) : recordings.map(r => (
                  <RecordingCard key={r._id} recording={r} />
                ))
              )}
            </div>
          )}
        </div>
      </main>

      {/* Schedule Modal */}
      {showSchedule && (
        <div style={styles.modalOverlay} onClick={() => setShowSchedule(false)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()} className="animate-fade-in">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 24 }}>Schedule Meeting</h2>
            <form onSubmit={scheduleMeeting} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={styles.label}>Title *</label>
                <input placeholder="Weekly Standup" value={scheduleForm.title} onChange={e => setScheduleForm({...scheduleForm, title: e.target.value})} required />
              </div>
              <div>
                <label style={styles.label}>Description</label>
                <textarea placeholder="Meeting agenda..." value={scheduleForm.description} onChange={e => setScheduleForm({...scheduleForm, description: e.target.value})} rows={3} style={{ resize: 'vertical' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={styles.label}>Date & Time *</label>
                  <input type="datetime-local" value={scheduleForm.scheduledAt} onChange={e => setScheduleForm({...scheduleForm, scheduledAt: e.target.value})} required />
                </div>
                <div>
                  <label style={styles.label}>Duration (minutes)</label>
                  <select value={scheduleForm.duration} onChange={e => setScheduleForm({...scheduleForm, duration: Number(e.target.value)})}>
                    {[15,30,45,60,90,120,180].map(d => <option key={d} value={d}>{d} min</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowSchedule(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Schedule Meeting</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const MeetingCard = ({ meeting, onJoin, isPast, formatTime }) => (
  <div style={{
    background: 'var(--bg-2)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '20px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    transition: 'var(--transition)',
    cursor: isPast ? 'default' : 'pointer',
  }}
    className="animate-fade-in"
    onMouseEnter={e => !isPast && (e.currentTarget.style.borderColor = 'var(--border-hover)')}
    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
  >
    <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent-light)" strokeWidth="2">
        <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>
      </svg>
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-0)', marginBottom: 4 }}>{meeting.title}</div>
      <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
        {formatTime(meeting.scheduledAt)} · {meeting.duration} min
        {meeting.host && ` · Hosted by ${meeting.host.name}`}
      </div>
    </div>
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <code style={{ fontSize: 11, color: 'var(--text-3)', background: 'var(--bg-3)', padding: '4px 8px', borderRadius: 6 }}>
        {meeting.roomId?.substring(0, 8)}...
      </code>
      {!isPast && <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 13 }} onClick={onJoin}>Join</button>}
    </div>
  </div>
);

const RecordingCard = ({ recording }) => (
  <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
    <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--red-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="dot-live" />
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{recording.title}</div>
      <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
        {recording.meeting?.title} · {format(new Date(recording.createdAt), 'MMM d, yyyy')}
      </div>
    </div>
    {recording.url && (
      <a href={recording.url} download className="btn btn-ghost" style={{ padding: '8px 16px', fontSize: 13 }}>
        Download
      </a>
    )}
  </div>
);

const EmptyState = ({ icon, title, subtitle }) => (
  <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text-2)' }}>
    <div style={{ fontSize: 48, marginBottom: 16 }}>{icon}</div>
    <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-1)', marginBottom: 8 }}>{title}</div>
    <div style={{ fontSize: 14 }}>{subtitle}</div>
  </div>
);

const styles = {
  page: { display: 'flex', minHeight: '100vh', background: 'var(--bg-0)' },
  sidebar: {
    width: 260, background: 'var(--bg-1)', borderRight: '1px solid var(--border)',
    display: 'flex', flexDirection: 'column', padding: '24px 16px', flexShrink: 0
  },
  sidebarLogo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 40, padding: '0 8px' },
  logoIcon: { width: 36, height: 36, background: 'var(--bg-3)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' },
  logoText: { fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, color: 'var(--text-0)' },
  nav: { display: 'flex', flexDirection: 'column', gap: 4, flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, background: 'none', color: 'var(--text-2)', fontSize: 14, fontWeight: 500, cursor: 'pointer', transition: 'var(--transition)', border: 'none', width: '100%', textAlign: 'left' },
  navItemActive: { background: 'var(--accent-dim)', color: 'var(--accent-light)' },
  sidebarBottom: { borderTop: '1px solid var(--border)', paddingTop: 16 },
  userChip: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-2)', border: '1px solid var(--border)' },
  avatar: { width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 },
  main: { flex: 1, padding: '40px', overflowY: 'auto', maxWidth: 900 },
  header: { marginBottom: 32 },
  actions: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 40 },
  primaryAction: {
    background: 'linear-gradient(135deg, var(--accent) 0%, #5b48f0 100%)',
    border: 'none', borderRadius: 16,
    padding: '20px 24px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14,
    color: 'white', transition: 'var(--transition)', boxShadow: '0 8px 24px var(--accent-glow)'
  },
  actionIcon: { width: 48, height: 48, background: 'rgba(255,255,255,0.15)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  joinAction: { background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16, padding: '16px', display: 'flex', gap: 10, alignItems: 'center' },
  scheduleAction: { background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16, padding: '20px 24px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, color: 'var(--text-1)', transition: 'var(--transition)' },
  actionIcon2: { width: 44, height: 44, background: 'var(--bg-3)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid var(--border)' },
  section: {},
  tabs: { display: 'flex', gap: 4, marginBottom: 20, background: 'var(--bg-2)', borderRadius: 12, padding: 4, width: 'fit-content' },
  tab: { padding: '8px 16px', borderRadius: 8, background: 'none', border: 'none', color: 'var(--text-2)', fontSize: 14, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'var(--transition)' },
  tabActive: { background: 'var(--bg-4)', color: 'var(--text-0)' },
  tabCount: { background: 'var(--bg-3)', borderRadius: 999, padding: '2px 8px', fontSize: 11, fontWeight: 600 },
  meetingList: { display: 'flex', flexDirection: 'column', gap: 10 },
  label: { display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-2)', marginBottom: 6 },
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 },
  modal: { background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 20, padding: '36px', width: '100%', maxWidth: 540 }
};