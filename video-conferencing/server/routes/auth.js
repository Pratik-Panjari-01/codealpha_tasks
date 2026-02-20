const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'videoconf_secret_key_change_in_prod';
const signToken = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already registered' });

    const user = new User({ name, email, password });
    await user.save();

    const token = signToken(user._id);
    res.status(201).json({ token, user });
  } catch (err) {
  console.error("AUTH ERROR:", err);
  res.status(500).json({ error: err.message });
}
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = signToken(user._id);
    res.json({ token, user });
  } catch (err) {
  console.error("AUTH ERROR:", err);
  res.status(500).json({ error: err.message });
}
});

// Get current user
router.get('/me', auth, (req, res) => {
  res.json(req.user);
});

// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, bio, timezone, settings } = req.body;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { name, bio, timezone, settings },
      { new: true }
    );
    res.json(user);
  } catch (err) {
  console.error("AUTH ERROR:", err);
  res.status(500).json({ error: err.message });
}
});

module.exports = router;