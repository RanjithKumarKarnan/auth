const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: '15m',
  });
};

// Refresh token is a random 64-byte hex string (not a JWT)
const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

// Hash the refresh token before storing/comparing — never store raw token
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
};

module.exports = { generateAccessToken, generateRefreshToken, hashToken, verifyAccessToken };
