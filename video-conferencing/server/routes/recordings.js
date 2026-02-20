const router = require('express').Router();
const Recording = require('../models/Recording');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const recordings = await Recording.find({ recordedBy: req.userId })
      .populate('meeting', 'title roomId')
      .sort({ createdAt: -1 });
    res.json(recordings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { meetingId, title } = req.body;
    const recording = new Recording({
      meeting: meetingId,
      recordedBy: req.userId,
      title: title || 'Recording',
      status: 'ready'
    });
    await recording.save();
    res.status(201).json(recording);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Recording.findOneAndDelete({ _id: req.params.id, recordedBy: req.userId });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;