const express = require('express');
const { register, login, refresh, logout, me } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', protect, me);   // protected — requires valid access_token cookie

module.exports = router;
