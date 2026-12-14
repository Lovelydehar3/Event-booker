const path = require('path');
const dns = require('dns');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const otpRoutes = require('./routes/otpRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

if (process.env.DNS_SERVERS) {
    const servers = process.env.DNS_SERVERS.split(',').map((server) => server.trim()).filter(Boolean);
    if (servers.length > 0) dns.setServers(servers);
}

const app = express();
app.set('trust proxy', 1);

const defaultOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://event-booker-ten.vercel.app'
];

const configuredOrigins = (process.env.CLIENT_URLS || process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const allowedOrigins = [...new Set([...defaultOrigins, ...configuredOrigins])];

app.use(cors({
    origin(origin, callback) {
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        // Allow Vercel preview deployments for this project.
        if (/^https:\/\/event-booker-[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
            return callback(null, true);
        }

        const error = new Error(`CORS blocked request from origin: ${origin}`);
        error.status = 403;
        return callback(error);
    },
    credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Eventora API is running',
        uptime: process.uptime()
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found.' });
});

app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);

    if (error.name === 'ValidationError') {
        const message = Object.values(error.errors)[0]?.message || 'Validation failed.';
        return res.status(400).json({ message });
    }

    if (error.code === 11000) {
        return res.status(409).json({ message: 'A record with those details already exists.' });
    }

    return res.status(error.status || 500).json({
        message: error.status && error.status < 500 ? error.message : 'Something went wrong on the server.'
    });
});

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventora';

const start = async () => {
    if (!process.env.JWT_SECRET) {
        console.error('FATAL: JWT_SECRET is missing. Add it to server/.env before starting.');
        process.exit(1);
    }

    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB connected');

        const server = app.listen(PORT, () => {
            console.log(`Eventora API listening on port ${PORT}`);
        });

        const shutdown = async (signal) => {
            console.log(`${signal} received. Shutting down...`);
            server.close(async () => {
                await mongoose.connection.close();
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    start();
}

module.exports = { app, start };
