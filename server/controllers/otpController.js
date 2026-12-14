const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { sendOTPEmail } = require('../utils/sendEmail');
const { authPayload } = require('./authController');

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 45 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const PURPOSES = ['account_verification', 'event_booking'];

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();
const generateOTP = () => crypto.randomInt(0, 1000000).toString().padStart(6, '0');

const clearOTP = (user) => {
    user.otpHash = undefined;
    user.otpPurpose = undefined;
    user.otpEventId = undefined;
    user.otpExpiresAt = undefined;
    user.otpRequestedAt = undefined;
    user.otpAttempts = 0;
};

const isDevOtpAllowed = () => process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP === 'true';

// POST /api/otp/request
exports.requestOTP = async (req, res) => {
    try {
        const { email, purpose = 'account_verification', eventId } = req.body || {};

        if (!PURPOSES.includes(purpose)) {
            return res.status(400).json({ message: 'Invalid OTP purpose.' });
        }

        let user;
        let event = null;

        if (purpose === 'account_verification') {
            const cleanEmail = normalizeEmail(email);
            if (!cleanEmail) {
                return res.status(400).json({ message: 'Email is required.' });
            }

            user = await User.findOne({ email: cleanEmail });

            if (!user) {
                return res.status(404).json({ message: 'No account was found with that email address.' });
            }

            if (user.isVerified) {
                return res.status(400).json({
                    message: 'This email is already verified. You can log in.',
                    alreadyVerified: true
                });
            }
        } else {
            if (!req.user) {
                return res.status(401).json({ message: 'Please log in before requesting a booking OTP.' });
            }

            user = await User.findById(req.user._id);

            if (!user) {
                return res.status(401).json({ message: 'Your account could not be found. Please log in again.' });
            }

            if (!user.isVerified) {
                return res.status(403).json({
                    message: 'Verify your email address before booking an event.',
                    needsVerification: true,
                    email: user.email
                });
            }

            if (!eventId) {
                return res.status(400).json({ message: 'An event must be selected to request a booking OTP.' });
            }

            event = await Event.findById(eventId);
            if (!event) {
                return res.status(404).json({ message: 'Event not found.' });
            }

            if (event.availableSeats <= 0) {
                return res.status(409).json({ message: 'This event is sold out.' });
            }

            const existingBooking = await Booking.findOne({
                userId: user._id,
                eventId,
                status: { $in: ['pending', 'confirmed'] }
            });

            if (existingBooking) {
                return res.status(409).json({ message: 'You already have an active booking for this event.' });
            }
        }

        if (user.otpRequestedAt) {
            const elapsed = Date.now() - new Date(user.otpRequestedAt).getTime();
            if (elapsed < RESEND_COOLDOWN_MS) {
                const retryAfter = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
                return res.status(429).json({
                    message: `Please wait ${retryAfter} second${retryAfter === 1 ? '' : 's'} before requesting another code.`,
                    retryAfter
                });
            }
        }

        const otp = generateOTP();
        const otpHash = await bcrypt.hash(otp, 10);

        user.otpHash = otpHash;
        user.otpPurpose = purpose;
        user.otpEventId = purpose === 'event_booking' ? event._id : undefined;
        user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
        user.otpRequestedAt = new Date();
        user.otpAttempts = 0;
        await user.save();

        let devOtp;

        try {
            await sendOTPEmail({
                to: user.email,
                name: user.name,
                otp,
                purpose,
                eventTitle: event?.title
            });
        } catch (emailError) {
            if (isDevOtpAllowed()) {
                devOtp = otp;
                console.warn(`[dev] OTP email was not sent (${emailError.message}). OTP for ${user.email}: ${otp}`);
            } else {
                clearOTP(user);
                await user.save();
                console.error('OTP email error:', emailError);
                return res.status(502).json({ message: 'The verification email could not be sent. Please try again shortly.' });
            }
        }

        return res.json({
            message: `A 6-digit code has been sent to ${user.email}.`,
            email: user.email,
            purpose,
            expiresIn: OTP_TTL_MS / 1000,
            ...(devOtp ? { devOtp } : {})
        });
    } catch (error) {
        console.error('Request OTP error:', error);
        return res.status(500).json({ message: 'Could not generate an OTP. Please try again.' });
    }
};

// POST /api/otp/verify
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp, purpose = 'account_verification' } = req.body || {};

        if (!PURPOSES.includes(purpose)) {
            return res.status(400).json({ message: 'Invalid OTP purpose.' });
        }

        if (!otp || !/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({ message: 'Please enter the 6-digit OTP from your email.' });
        }

        let user;

        if (purpose === 'account_verification') {
            const cleanEmail = normalizeEmail(email);
            if (!cleanEmail) {
                return res.status(400).json({ message: 'Email is required.' });
            }

            user = await User.findOne({ email: cleanEmail }).select('+otpHash');

            if (!user) {
                return res.status(404).json({ message: 'No account was found with that email address.' });
            }

            if (user.isVerified) {
                return res.status(400).json({ message: 'This email is already verified. Please log in.' });
            }
        } else {
            if (!req.user) {
                return res.status(401).json({ message: 'Please log in before verifying a booking OTP.' });
            }

            user = await User.findById(req.user._id).select('+otpHash');

            if (!user) {
                return res.status(401).json({ message: 'Your account could not be found. Please log in again.' });
            }

            if (!user.isVerified) {
                return res.status(403).json({
                    message: 'Verify your email address before booking an event.',
                    needsVerification: true,
                    email: user.email
                });
            }
        }

        if (!user.otpHash || !user.otpExpiresAt) {
            return res.status(400).json({ message: 'No active OTP found. Please request a new code.', expired: true });
        }

        if (new Date(user.otpExpiresAt).getTime() < Date.now()) {
            clearOTP(user);
            await user.save();
            return res.status(400).json({ message: 'That OTP has expired. Please request a new code.', expired: true });
        }

        if (user.otpPurpose !== purpose) {
            return res.status(400).json({ message: 'This OTP was requested for a different action. Please request a new code.' });
        }

        if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
            clearOTP(user);
            await user.save();
            return res.status(429).json({ message: 'Too many invalid attempts. Please request a new code.' });
        }

        const isMatch = await bcrypt.compare(String(otp), user.otpHash);

        if (!isMatch) {
            user.otpAttempts += 1;
            const attemptsRemaining = Math.max(MAX_OTP_ATTEMPTS - user.otpAttempts, 0);

            if (attemptsRemaining === 0) {
                clearOTP(user);
                await user.save();
                return res.status(429).json({
                    message: 'Too many invalid attempts. Please request a new code.',
                    attemptsRemaining: 0
                });
            }

            await user.save();
            return res.status(400).json({
                message: `Invalid OTP. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining.`,
                attemptsRemaining
            });
        }

        if (purpose === 'account_verification') {
            user.isVerified = true;
            clearOTP(user);
            await user.save();

            return res.json({
                message: 'Email verified successfully.',
                ...authPayload(user)
            });
        }

        const eventId = user.otpEventId;
        const event = eventId ? await Event.findById(eventId) : null;

        if (!event) {
            clearOTP(user);
            await user.save();
            return res.status(404).json({ message: 'The event for this booking no longer exists.' });
        }

        if (event.availableSeats <= 0) {
            clearOTP(user);
            await user.save();
            return res.status(409).json({ message: 'This event is now sold out.' });
        }

        const existingBooking = await Booking.findOne({
            userId: user._id,
            eventId,
            status: { $in: ['pending', 'confirmed'] }
        });

        if (existingBooking) {
            clearOTP(user);
            await user.save();
            return res.status(409).json({ message: 'You already have an active booking for this event.' });
        }

        clearOTP(user);
        await user.save();

        const bookingToken = jwt.sign(
            {
                id: String(user._id),
                eventId: String(eventId),
                type: 'booking_verification'
            },
            process.env.JWT_SECRET,
            { expiresIn: '15m' }
        );

        return res.json({
            message: 'OTP verified. Your booking can now be created.',
            bookingToken,
            eventId: String(eventId),
            expiresIn: 15 * 60
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        return res.status(500).json({ message: 'Could not verify the OTP. Please try again.' });
    }
};
