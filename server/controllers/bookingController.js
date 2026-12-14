const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const { sendBookingConfirmationEmail } = require('../utils/sendEmail');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const ACTIVE_STATUSES = ['pending', 'confirmed'];

// POST /api/bookings
// The client must first verify an OTP and send the short-lived bookingToken.
exports.createBooking = async (req, res) => {
    try {
        const { eventId, bookingToken } = req.body || {};

        if (!eventId || !isValidObjectId(eventId)) {
            return res.status(400).json({ message: 'A valid event must be selected.' });
        }

        if (!bookingToken) {
            return res.status(400).json({
                message: 'Please verify the OTP sent to your email before creating the booking.',
                code: 'BOOKING_OTP_REQUIRED'
            });
        }

        let verification;

        try {
            verification = jwt.verify(bookingToken, process.env.JWT_SECRET);
        } catch (error) {
            return res.status(401).json({
                message: 'Your booking verification has expired. Please verify a new OTP.',
                code: 'BOOKING_VERIFICATION_EXPIRED'
            });
        }

        if (
            verification.type !== 'booking_verification' ||
            String(verification.id) !== String(req.user._id) ||
            String(verification.eventId) !== String(eventId)
        ) {
            return res.status(403).json({ message: 'This booking verification is not valid for this event.' });
        }

        if (!req.user.isVerified) {
            return res.status(403).json({
                message: 'Verify your email address before booking an event.',
                needsVerification: true,
                email: req.user.email
            });
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({ message: 'Event not found.' });
        }

        if (event.availableSeats <= 0) {
            return res.status(409).json({ message: 'This event is sold out.' });
        }

        const existingBooking = await Booking.findOne({
            userId: req.user._id,
            eventId,
            status: { $in: ACTIVE_STATUSES }
        });

        if (existingBooking) {
            return res.status(409).json({ message: 'You already have an active booking for this event.' });
        }

        const booking = await Booking.create({
            userId: req.user._id,
            eventId,
            status: 'pending',
            paymentStatus: 'not_paid',
            amount: event.ticketPrice,
            otpVerified: true,
            otpVerifiedAt: new Date(),
            bookedAt: new Date()
        });

        await booking.populate('eventId', 'title date location category image ticketPrice totalSeats availableSeats');

        return res.status(201).json({
            message: 'Booking request submitted! Awaiting admin approval.',
            booking
        });
    } catch (error) {
        console.error('Create booking error:', error);
        return res.status(500).json({ message: 'Could not submit your booking. Please try again.' });
    }
};

// GET /api/bookings/my
exports.getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user._id })
            .populate('eventId', 'title date location category image ticketPrice totalSeats availableSeats')
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });

        return res.json(bookings);
    } catch (error) {
        console.error('Get my bookings error:', error);
        return res.status(500).json({ message: 'Could not load your bookings.' });
    }
};

// GET /api/bookings (admin)
exports.getBookings = async (req, res) => {
    try {
        const { status } = req.query;
        const query = {};

        if (status) {
            if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
                return res.status(400).json({ message: 'Invalid booking status filter.' });
            }
            query.status = status;
        }

        const bookings = await Booking.find(query)
            .populate('eventId', 'title date location category image ticketPrice totalSeats availableSeats')
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });

        return res.json(bookings);
    } catch (error) {
        console.error('Get bookings error:', error);
        return res.status(500).json({ message: 'Could not load bookings.' });
    }
};

// PUT /api/bookings/:id/confirm (admin)
exports.confirmBooking = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid booking ID.' });
        }

        const paymentStatus = req.body?.paymentStatus || 'not_paid';

        if (!['paid', 'not_paid'].includes(paymentStatus)) {
            return res.status(400).json({ message: 'Payment status must be either paid or not_paid.' });
        }

        const booking = await Booking.findById(req.params.id)
            .populate('userId', 'name email')
            .populate('eventId', 'title date location totalSeats availableSeats');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found.' });
        }

        if (booking.status !== 'pending') {
            return res.status(409).json({
                message: booking.status === 'confirmed'
                    ? 'This booking is already confirmed.'
                    : 'This booking has already been cancelled.'
            });
        }

        if (!booking.eventId) {
            return res.status(409).json({ message: 'The event linked to this booking no longer exists.' });
        }

        const originalPaymentStatus = booking.paymentStatus;

        // Atomically claim the pending booking so two admins cannot confirm it twice.
        const claimedBooking = await Booking.findOneAndUpdate(
            { _id: booking._id, status: 'pending' },
            {
                $set: {
                    status: 'confirmed',
                    paymentStatus,
                    confirmedAt: new Date()
                }
            },
            { returnDocument: 'after' }
        );

        if (!claimedBooking) {
            return res.status(409).json({ message: 'This booking was already processed by another request.' });
        }

        // Update the seats only after the booking is claimed.
        const updatedEvent = await Event.findOneAndUpdate(
            { _id: booking.eventId._id, availableSeats: { $gt: 0 } },
            { $inc: { availableSeats: -1 } },
            { returnDocument: 'after' }
        );

        if (!updatedEvent) {
            await Booking.updateOne(
                { _id: booking._id },
                {
                    $set: { status: 'pending', paymentStatus: originalPaymentStatus },
                    $unset: { confirmedAt: 1 }
                }
            );

            return res.status(409).json({ message: 'No seats are available to confirm this booking.' });
        }

        let emailSent = true;

        try {
            await sendBookingConfirmationEmail({
                to: booking.userId?.email,
                name: booking.userId?.name,
                event: booking.eventId,
                bookingId: String(booking._id)
            });
        } catch (emailError) {
            emailSent = false;
            console.error('Booking confirmation email error:', emailError.message);
        }

        const confirmedBooking = await Booking.findById(booking._id)
            .populate('eventId', 'title date location category image ticketPrice totalSeats availableSeats')
            .populate('userId', 'name email');

        return res.json({
            message: emailSent
                ? 'Booking confirmed, seat updated and confirmation email sent.'
                : 'Booking confirmed and seat updated, but the confirmation email could not be sent.',
            emailSent,
            booking: confirmedBooking
        });
    } catch (error) {
        console.error('Confirm booking error:', error);
        return res.status(500).json({ message: 'Could not confirm the booking.' });
    }
};

// DELETE /api/bookings/:id (owner or admin)
exports.cancelBooking = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid booking ID.' });
        }

        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found.' });
        }

        const isOwner = String(booking.userId) === String(req.user._id);
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({ message: 'You are not authorized to cancel this booking.' });
        }

        const previousBooking = await Booking.findOneAndUpdate(
            { _id: booking._id, status: { $ne: 'cancelled' } },
            { $set: { status: 'cancelled', cancelledAt: new Date() } },
            { returnDocument: 'before' }
        );

        if (!previousBooking) {
            return res.status(409).json({ message: 'This booking has already been cancelled.' });
        }

        if (previousBooking.status === 'confirmed') {
            const event = await Event.findById(previousBooking.eventId);
            if (event && event.availableSeats < event.totalSeats) {
                event.availableSeats += 1;
                await event.save();
            }
        }

        return res.json({ message: 'Booking cancelled successfully.' });
    } catch (error) {
        console.error('Cancel booking error:', error);
        return res.status(500).json({ message: 'Could not cancel the booking.' });
    }
};
