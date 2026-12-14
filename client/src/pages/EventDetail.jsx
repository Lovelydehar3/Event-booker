import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
    FaArrowLeft,
    FaCalendarAlt,
    FaChair,
    FaCheckCircle,
    FaClock,
    FaMapMarkerAlt,
    FaMoneyBillWave,
    FaShieldAlt,
    FaTicketAlt
} from 'react-icons/fa';
import api from '../utils/axios';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatDateTime, getErrorMessage } from '../utils/helpers';
import BookingModal from '../components/BookingModal';

const EventDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    const [event, setEvent] = useState(null);
    const [activeBooking, setActiveBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [bookingOpen, setBookingOpen] = useState(false);

    const loadEvent = useCallback(async (showLoader = true) => {
        if (showLoader) setLoading(true);
        setError('');

        try {
            const { data } = await api.get(`/events/${id}`);
            setEvent(data);
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not load this event.'));
        } finally {
            if (showLoader) setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadEvent();
    }, [loadEvent]);

    useEffect(() => {
        let isCurrent = true;

        if (!user) {
            setActiveBooking(null);
            return undefined;
        }

        api.get('/bookings/my')
            .then(({ data }) => {
                if (!isCurrent) return;

                const booking = Array.isArray(data)
                    ? data.find(
                        (item) =>
                            String(item.eventId?._id || item.eventId) === String(id) &&
                            ['pending', 'confirmed'].includes(item.status)
                    )
                    : null;

                setActiveBooking(booking || null);
            })
            .catch(() => {
                if (isCurrent) setActiveBooking(null);
            });

        return () => {
            isCurrent = false;
        };
    }, [user, id]);

    const handleBookNow = () => {
        if (!user) {
            navigate('/login', { state: { from: location.pathname } });
            return;
        }

        setBookingOpen(true);
    };

    const handleBooked = (booking) => {
        setActiveBooking(booking);
        loadEvent(false);
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-5xl">
                <div className="h-80 animate-pulse rounded-3xl bg-gray-100" />
                <div className="mt-6 h-10 w-2/3 animate-pulse rounded-lg bg-gray-100" />
                <div className="mt-4 h-32 animate-pulse rounded-2xl bg-gray-100" />
            </div>
        );
    }

    if (error || !event) {
        return (
            <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-10 text-center shadow-sm">
                <h1 className="mb-3 text-2xl font-black text-gray-900">Event unavailable</h1>
                <p className="mb-6 text-gray-500">{error || 'This event could not be found.'}</p>
                <Link
                    to="/events"
                    className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white"
                >
                    <FaArrowLeft />
                    Back to events
                </Link>
            </div>
        );
    }

    const soldOut = Number(event.availableSeats) <= 0;
    const isActive = Boolean(activeBooking);

    return (
        <div className="mx-auto max-w-6xl">
            <Link
                to="/events"
                className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-gray-500 transition hover:text-gray-900"
            >
                <FaArrowLeft />
                Back to all events
            </Link>

            <article className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl">
                <div className="relative h-72 bg-gray-900 sm:h-96">
                    {event.image ? (
                        <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-800 to-gray-950 text-4xl font-black uppercase tracking-[0.3em] text-white/30">
                            {event.category}
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-10">
                        <span className="mb-3 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] backdrop-blur">
                            {event.category}
                        </span>
                        <h1 className="max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                            {event.title}
                        </h1>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_340px]">
                    <div>
                        <h2 className="mb-4 text-xl font-extrabold text-gray-900">About this event</h2>
                        <p className="whitespace-pre-line text-base leading-relaxed text-gray-600">{event.description}</p>

                        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                                <FaCalendarAlt className="mb-3 text-gray-400" />
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Date</p>
                                <p className="mt-1 font-bold text-gray-900">{formatDate(event.date)}</p>
                            </div>
                            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                                <FaMapMarkerAlt className="mb-3 text-gray-400" />
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Venue</p>
                                <p className="mt-1 font-bold text-gray-900">{event.location}</p>
                            </div>
                            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                                <FaChair className="mb-3 text-gray-400" />
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Availability</p>
                                <p className={`mt-1 font-bold ${soldOut ? 'text-red-600' : 'text-gray-900'}`}>
                                    {event.availableSeats} of {event.totalSeats} seats left
                                </p>
                            </div>
                            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                                <FaMoneyBillWave className="mb-3 text-gray-400" />
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Ticket price</p>
                                <p className="mt-1 font-bold text-gray-900">{formatCurrency(event.ticketPrice)}</p>
                            </div>
                        </div>
                    </div>

                    <aside className="h-fit rounded-2xl border border-gray-100 bg-gray-50 p-6 shadow-sm">
                        <div className="mb-5 flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-white">
                                <FaTicketAlt />
                            </span>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Booking</p>
                                <h2 className="text-xl font-extrabold text-gray-900">{formatCurrency(event.ticketPrice)}</h2>
                            </div>
                        </div>

                        <div className="mb-5 space-y-3 border-y border-gray-200 py-5 text-sm">
                            <p className="flex justify-between gap-4">
                                <span className="text-gray-500">Seats available</span>
                                <span className="font-bold text-gray-900">{event.availableSeats}</span>
                            </p>
                            <p className="flex justify-between gap-4">
                                <span className="text-gray-500">Booking status</span>
                                <span className="font-bold text-gray-900">OTP verified</span>
                            </p>
                            <p className="flex justify-between gap-4">
                                <span className="text-gray-500">Approval</span>
                                <span className="font-bold text-gray-900">Admin review</span>
                            </p>
                        </div>

                        {activeBooking && (
                            <div
                                className={`mb-4 rounded-xl border p-4 text-sm ${activeBooking.status === 'confirmed'
                                        ? 'border-green-200 bg-green-50 text-green-800'
                                        : 'border-amber-200 bg-amber-50 text-amber-800'
                                    }`}
                            >
                                <p className="flex items-center gap-2 font-bold">
                                    {activeBooking.status === 'confirmed' ? <FaCheckCircle /> : <FaClock />}
                                    {activeBooking.status === 'confirmed'
                                        ? 'Your booking is confirmed'
                                        : 'Your booking is awaiting approval'}
                                </p>
                                <p className="mt-1 text-xs opacity-80">
                                    Requested {formatDateTime(activeBooking.bookedAt || activeBooking.createdAt)}
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleBookNow}
                            disabled={soldOut || isActive}
                            className="w-full rounded-xl bg-gray-900 px-5 py-4 text-sm font-black text-white shadow-md transition hover:bg-black disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                        >
                            {isActive
                                ? activeBooking.status === 'confirmed'
                                    ? 'Already booked'
                                    : 'Awaiting admin approval'
                                : soldOut
                                    ? 'Sold out'
                                    : user
                                        ? 'Book this event'
                                        : 'Log in to book'}
                        </button>

                        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-gray-500">
                            <FaShieldAlt className="mt-0.5 shrink-0" />
                            A 6-digit OTP is emailed to you before the booking is created. Seats are updated after
                            admin confirmation.
                        </p>
                    </aside>
                </div>
            </article>

            <BookingModal
                open={bookingOpen}
                event={event}
                onClose={() => setBookingOpen(false)}
                onBooked={handleBooked}
            />
        </div>
    );
};

export default EventDetail;
