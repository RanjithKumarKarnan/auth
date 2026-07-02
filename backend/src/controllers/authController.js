const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} = require('../utils/token');
const {
  setAuthCookies,
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
  SEVEN_DAYS_MS,
} = require('../utils/cookie');

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'Email already in use' });
  }

  const user = await User.create({ name, email, password });

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken();

  await RefreshToken.create({
    tokenHash: hashToken(refreshToken),
    user: user._id,
    expiresAt: new Date(Date.now() + SEVEN_DAYS_MS),
  });

  setAuthCookies(res, accessToken, refreshToken);

  res.status(201).json({
    user: { id: user._id, name: user.name, email: user.email },
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken();

  await RefreshToken.create({
    tokenHash: hashToken(refreshToken),
    user: user._id,
    expiresAt: new Date(Date.now() + SEVEN_DAYS_MS),
  });

  setAuthCookies(res, accessToken, refreshToken);

  res.json({
    user: { id: user._id, name: user.name, email: user.email },
  });
};

// POST /api/auth/refresh
// Called automatically when the access token expires.
// Uses the refresh token cookie to issue a new access token (with rotation).
const refresh = async (req, res) => {
  const rawToken = req.cookies[REFRESH_TOKEN_COOKIE];
  if (!rawToken) {
    return res.status(401).json({ message: 'No refresh token provided' });
  }

  const storedToken = await RefreshToken.findOne({ tokenHash: hashToken(rawToken) });

  if (!storedToken || storedToken.isBlacklisted || storedToken.expiresAt < new Date()) {
    clearAuthCookies(res);
    return res.status(401).json({ message: 'Refresh token is invalid or expired' });
  }

  // Rotate: replace old refresh token with a new one in DB and cookie
  const newRefreshToken = generateRefreshToken();
  storedToken.tokenHash = hashToken(newRefreshToken);
  storedToken.expiresAt = new Date(Date.now() + SEVEN_DAYS_MS);
  await storedToken.save();

  const newAccessToken = generateAccessToken(storedToken.user);
  setAuthCookies(res, newAccessToken, newRefreshToken);

  res.json({ message: 'Token refreshed' });
};

// POST /api/auth/logout
const logout = async (req, res) => {
  const rawToken = req.cookies[REFRESH_TOKEN_COOKIE];

  if (rawToken) {
    // Blacklist the refresh token so it cannot be used again
    await RefreshToken.findOneAndUpdate(
      { tokenHash: hashToken(rawToken) },
      { isBlacklisted: true }
    );
  }

  clearAuthCookies(res);
  res.json({ message: 'Logged out successfully' });
};

// GET /api/auth/me  (protected)
const me = async (req, res) => {
  const user = await User.findById(req.userId).select('-password');
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.json({ user });
};

module.exports = { register, login, refresh, logout, me };
