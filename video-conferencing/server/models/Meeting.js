const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const meetingSchema = new mongoose.Schema({
  roomId: { type: String, default: () => uuidv4(), unique: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  invitedEmails: [{ type: String }],
  scheduledAt: { type: Date },
  duration: { type: Number, default: 60 }, // minutes
  status: { type: String, enum: ['scheduled', 'ongoing', 'completed', 'cancelled'], default: 'scheduled' },
  isInstant: { type: Boolean, default: false },
  password: { type: String, default: '' },
  settings: {
    allowScreenShare: { type: Boolean, default: true },
    allowChat: { type: Boolean, default: true },
    allowRecording: { type: Boolean, default: true },
    muteOnEntry: { type: Boolean, default: false },
    videoOffOnEntry: { type: Boolean, default: false },
    waitingRoom: { type: Boolean, default: false }
  },
  recordings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Recording' }],
  startedAt: { type: Date },
  endedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Meeting', meetingSchema);