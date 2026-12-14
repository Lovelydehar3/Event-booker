const jwt = require('jsonwebtoken');
const User = require('../models/User');

const extractToken = (req) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return null;

    const token = header.slice(7).trim();
    return token || null;
};

const protect = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({ message: 'Not authorized. Please log in.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({ message: 'Not authorized. This account no longer exists.' });
        }

        req.user = user;
        return next();
    } catch (error) {
        return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
    }
};

const optionalAuth = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) return next();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (user) req.user = user;
    } catch (error) {
        // A missing or expired token is fine for public routes.
    }

    return next();
};

module.exports = { protect, optionalAuth };
