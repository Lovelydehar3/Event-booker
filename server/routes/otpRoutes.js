const express = require('express');
const router = express.Router();
const { requestOTP, verifyOTP } = require('../controllers/otpController');
const { optionalAuth } = require('../middleware/authMiddleware');

router.post('/request', optionalAuth, requestOTP);
router.post('/verify', optionalAuth, verifyOTP);

module.exports = router;
