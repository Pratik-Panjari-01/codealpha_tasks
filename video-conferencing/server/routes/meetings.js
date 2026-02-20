const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const Meeting = require('../models/Meeting');
const auth = require('../middleware/auth');

// Create meeting
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, scheduledAt, duration, isInstant, invitedEmails, settings } = req.body;
    const meeting = new Meeting({
      title,
      description,
      host: req.userId,
      scheduledAt: scheduledAt || new Date(),
      duration: duration || 60,
      isInstant: isInstant || false,
      invitedEmails: invitedEmails || [],
      settings: settings || {},
      status: isInstant ? 'ongoing' : 'scheduled'
    });
    await meeting.save();
    await meeting.populate('host', 'name email avatar');
    res.status(201).json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all meetings for user
router.get('/', auth, async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [
        { host: req.userId },
        { participants: req.userId },
        { invitedEmails: req.user.email }
      ]
    })
    .populate('host', 'name email avatar')
    .sort({ scheduledAt: -1 });
    res.json(meetings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get upcoming meetings
router.get('/upcoming', auth, async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ host: req.userId }, { participants: req.userId }],
      scheduledAt: { $gte: new Date() },
      status: 'scheduled'
    })
    .populate('host', 'name email avatar')
    .sort({ scheduledAt: 1 })
    .limit(10);
    res.json(meetings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single meeting by roomId
router.get('/room/:roomId', async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId })
      .populate('host', 'name email avatar')
      .populate('recordings');
    if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get meeting by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('host', 'name email avatar')
      .populate('participants', 'name email avatar')
      .populate('recordings');
    if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update meeting
router.put('/:id', auth, async (req, res) => {
  try {
    const meeting = await Meeting.findOneAndUpdate(
      { _id: req.params.id, host: req.userId },
      req.body,
      { new: true }
    ).populate('host', 'name email avatar');
    if (!meeting) return res.status(404).json({ error: 'Meeting not found or not authorized' });
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete meeting
router.delete('/:id', auth, async (req, res) => {
  try {
    await Meeting.findOneAndDelete({ _id: req.params.id, host: req.userId });
    res.json({ message: 'Meeting deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate instant meeting
router.post('/instant', auth, async (req, res) => {
  try {
    const meeting = new Meeting({
      title: `${req.user.name}'s Meeting`,
      host: req.userId,
      isInstant: true,
      status: 'ongoing',
      scheduledAt: new Date()
    });
    await meeting.save();
    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;