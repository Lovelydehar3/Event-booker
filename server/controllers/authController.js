const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

const generateToken = (user) => {
    return jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

const publicUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified
});

const authPayload = (user) => ({
    ...publicUser(user),
    token: generateToken(user)
});

// POST /api/auth/register
exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        const cleanName = String(name || '').trim();
        const cleanEmail = normalizeEmail(email);

        if (!cleanName || !cleanEmail || !password) {
            return res.status(400).json({ message: 'Name, email and password are required.' });
        }

        if (String(password).length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ message: 'Please provide a valid email address.' });
        }

        const existingUser = await User.findOne({ email: cleanEmail });

        if (existingUser) {
            if (!existingUser.isVerified) {
                return res.status(409).json({
                    message: 'This email is already registered but not verified. Request a new OTP to finish verifying it.',
                    needsVerification: true,
                    email: existingUser.email
                });
            }

            return res.status(409).json({ message: 'An account with this email already exists. Please log in.' });
        }

        const hashedPassword = await bcrypt.hash(String(password), 10);

        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword,
            role: 'user',
            isVerified: false
        });

        return res.status(201).json({
            message: 'Account created. Request an OTP to verify your email.',
            needsVerification: true,
            email: user.email
        });
    } catch (error) {
        console.error('Register error:', error);
        return res.status(500).json({ message: 'Could not create your account. Please try again.' });
    }
};

// POST /api/auth/login
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const cleanEmail = normalizeEmail(email);

        if (!cleanEmail || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const user = await User.findOne({ email: cleanEmail }).select('+password');

        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const isPasswordCorrect = await bcrypt.compare(String(password), user.password);

        if (!isPasswordCorrect) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        if (!user.isVerified) {
            return res.status(403).json({
                message: 'Your account is not verified yet. Request a new OTP to verify your email.',
                needsVerification: true,
                email: user.email
            });
        }

        return res.json(authPayload(user));
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ message: 'Could not log you in. Please try again.' });
    }
};

// POST /api/auth/logout
exports.logout = async (req, res) => {
    return res.json({ message: 'Logged out successfully.' });
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
    return res.json(publicUser(req.user));
};

module.exports.generateToken = generateToken;
module.exports.publicUser = publicUser;
module.exports.authPayload = authPayload;
