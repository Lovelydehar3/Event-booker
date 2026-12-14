const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const parseNumber = (value) => {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : NaN;
};

const validateEventInput = ({ title, description, date, location, category, totalSeats, ticketPrice }) => {
    if (!String(title || '').trim()) return 'Event title is required.';
    if (!String(description || '').trim()) return 'Event description is required.';
    if (!String(location || '').trim()) return 'Event location is required.';
    if (!String(category || '').trim()) return 'Event category is required.';
    if (!date || Number.isNaN(new Date(date).getTime())) return 'A valid event date is required.';

    const seats = parseNumber(totalSeats);
    if (seats === null || Number.isNaN(seats) || seats < 1) return 'Total seats must be at least 1.';

    const price = parseNumber(ticketPrice);
    if (price !== null && (Number.isNaN(price) || price < 0)) return 'Ticket price cannot be negative.';

    return null;
};

// GET /api/events
exports.getEvents = async (req, res) => {
    try {
        const { category, search, upcoming } = req.query;
        const filters = {};

        if (category && String(category).trim()) {
            filters.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
        }

        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
            filters.$or = [{ title: regex }, { description: regex }, { location: regex }];
        }

        if (upcoming === 'true') {
            filters.date = { $gte: new Date() };
        }

        const events = await Event.find(filters)
            .populate('createdBy', 'name email')
            .sort({ date: 1 });

        return res.json(events);
    } catch (error) {
        console.error('Get events error:', error);
        return res.status(500).json({ message: 'Could not load events.' });
    }
};

// GET /api/events/:id
exports.getEventById = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid event ID.' });
        }

        const event = await Event.findById(req.params.id).populate('createdBy', 'name email');

        if (!event) {
            return res.status(404).json({ message: 'Event not found.' });
        }

        return res.json(event);
    } catch (error) {
        console.error('Get event error:', error);
        return res.status(500).json({ message: 'Could not load this event.' });
    }
};

// POST /api/events (admin)
exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, totalSeats, ticketPrice, image } = req.body || {};
        const validationError = validateEventInput({
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            ticketPrice
        });

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const seats = parseNumber(totalSeats);
        const price = parseNumber(ticketPrice) ?? 0;

        const event = await Event.create({
            title: String(title).trim(),
            description: String(description).trim(),
            date: new Date(date),
            location: String(location).trim(),
            category: String(category).trim(),
            totalSeats: seats,
            availableSeats: seats,
            ticketPrice: price,
            image: String(image || '').trim(),
            createdBy: req.user._id
        });

        return res.status(201).json(event);
    } catch (error) {
        console.error('Create event error:', error);
        return res.status(500).json({ message: 'Could not create the event.' });
    }
};

// PUT /api/events/:id (admin)
exports.updateEvent = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid event ID.' });
        }

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({ message: 'Event not found.' });
        }

        const {
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            ticketPrice,
            image
        } = req.body || {};

        if (title !== undefined && !String(title).trim()) {
            return res.status(400).json({ message: 'Event title cannot be empty.' });
        }

        if (description !== undefined && !String(description).trim()) {
            return res.status(400).json({ message: 'Event description cannot be empty.' });
        }

        if (date !== undefined && (!date || Number.isNaN(new Date(date).getTime()))) {
            return res.status(400).json({ message: 'A valid event date is required.' });
        }

        if (location !== undefined && !String(location).trim()) {
            return res.status(400).json({ message: 'Event location cannot be empty.' });
        }

        if (category !== undefined && !String(category).trim()) {
            return res.status(400).json({ message: 'Event category cannot be empty.' });
        }

        if (ticketPrice !== undefined) {
            const price = parseNumber(ticketPrice);
            if (price === null || Number.isNaN(price) || price < 0) {
                return res.status(400).json({ message: 'Ticket price cannot be negative.' });
            }
        }

        if (totalSeats !== undefined) {
            const seats = parseNumber(totalSeats);
            if (seats === null || Number.isNaN(seats) || seats < 1) {
                return res.status(400).json({ message: 'Total seats must be at least 1.' });
            }

            const confirmedSeats = event.totalSeats - event.availableSeats;
            if (seats < confirmedSeats) {
                return res.status(400).json({
                    message: `Total seats cannot be lower than the ${confirmedSeats} seat(s) already confirmed.`
                });
            }

            event.availableSeats = Math.max(0, event.availableSeats + (seats - event.totalSeats));
            event.totalSeats = seats;
        }

        if (title !== undefined) event.title = String(title).trim();
        if (description !== undefined) event.description = String(description).trim();
        if (date !== undefined) event.date = new Date(date);
        if (location !== undefined) event.location = String(location).trim();
        if (category !== undefined) event.category = String(category).trim();
        if (ticketPrice !== undefined) event.ticketPrice = parseNumber(ticketPrice);
        if (image !== undefined) event.image = String(image || '').trim();

        await event.save();

        return res.json(event);
    } catch (error) {
        console.error('Update event error:', error);
        return res.status(500).json({ message: 'Could not update the event.' });
    }
};

// DELETE /api/events/:id (admin)
exports.deleteEvent = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid event ID.' });
        }

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({ message: 'Event not found.' });
        }

        const activeBookings = await Booking.countDocuments({
            eventId: event._id,
            status: { $in: ['pending', 'confirmed'] }
        });

        if (activeBookings > 0) {
            return res.status(409).json({
                message: 'This event still has active bookings. Cancel or resolve them before deleting the event.'
            });
        }

        await Booking.deleteMany({ eventId: event._id });
        await event.deleteOne();

        return res.json({ message: 'Event deleted successfully.' });
    } catch (error) {
        console.error('Delete event error:', error);
        return res.status(500).json({ message: 'Could not delete the event.' });
    }
};
