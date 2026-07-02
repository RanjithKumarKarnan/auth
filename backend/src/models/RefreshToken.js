const mongoose = require('mongoose');

// We never store the raw token — only its SHA-256 hash.
// This way, even if the DB is compromised, tokens cannot be reused.
const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
    isBlacklisted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);
