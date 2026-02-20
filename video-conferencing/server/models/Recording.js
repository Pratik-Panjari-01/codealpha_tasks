const mongoose = require('mongoose');

const recordingSchema = new mongoose.Schema({
  meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, default: 'Recording' },
  filename: { type: String },
  url: { type: String },
  duration: { type: Number, default: 0 }, // seconds
  size: { type: Number, default: 0 }, // bytes
  status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Recording', recordingSchema);