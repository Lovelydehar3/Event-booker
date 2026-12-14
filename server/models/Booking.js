const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        eventId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Event',
            required: true
        },
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'cancelled'],
            default: 'pending'
        },
        paymentStatus: {
            type: String,
            enum: ['paid', 'not_paid'],
            default: 'not_paid'
        },
        amount: {
            type: Number,
            required: true,
            min: [0, 'Booking amount cannot be negative'],
            default: 0
        },
        otpVerified: {
            type: Boolean,
            default: false
        },
        otpVerifiedAt: Date,
        bookedAt: {
            type: Date,
            default: Date.now
        },
        confirmedAt: Date,
        cancelledAt: Date
    },
    { timestamps: true }
);

bookingSchema.index({ userId: 1, eventId: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
