const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Event title is required'],
            trim: true,
            maxlength: [140, 'Title cannot exceed 140 characters']
        },
        description: {
            type: String,
            required: [true, 'Event description is required'],
            trim: true
        },
        date: {
            type: Date,
            required: [true, 'Event date is required']
        },
        location: {
            type: String,
            required: [true, 'Event location is required'],
            trim: true
        },
        category: {
            type: String,
            required: [true, 'Event category is required'],
            trim: true
        },
        totalSeats: {
            type: Number,
            required: [true, 'Total seats are required'],
            min: [1, 'An event must have at least one seat']
        },
        availableSeats: {
            type: Number,
            required: true,
            min: [0, 'Available seats cannot be negative']
        },
        image: {
            type: String,
            trim: true,
            default: ''
        },
        ticketPrice: {
            type: Number,
            required: true,
            min: [0, 'Ticket price cannot be negative'],
            default: 0
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    { timestamps: true }
);

eventSchema.index({ date: 1 });
eventSchema.index({ category: 1 });

module.exports = mongoose.model('Event', eventSchema);
