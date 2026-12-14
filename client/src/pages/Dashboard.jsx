import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    FaCalendarAlt,
    FaCheckCircle,
    FaClock,
    FaMapMarkerAlt,
    FaTicketAlt,
    FaTimesCircle
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axios';
import {
    bookingStatusClasses,
    formatCurrency,
    formatDate,
    formatDateTime,
    getErrorMessage,
    paymentStatusClasses
} from '../utils/helpers';

const Dashboard = () => {
    const { user } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [cancellingId, setCancellingId] = useState('');

    const loadBookings = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const { data } = await api.get('/bookings/my');
            setBookings(Array.isArray(data) ? data : []);
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not load your bookings.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBookings();
    }, [loadBookings]);

    const cancelBooking = async (booking) => {
        if (!window.confirm('Cancel this booking request? This cannot be undone.')) return;

        setCancellingId(booking._id);
        setError('');
        setNotice('');

        try {
            const { data } = await api.delete(`/bookings/${booking._id}`);
            setNotice(data.message || 'Booking cancelled successfully.');
            await loadBookings();
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not cancel this booking.'));
        } finally {
            setCancellingId('');
        }
    };

    const pendingCount = bookings.filter((booking) => booking.status === 'pending').length;
    const confirmedCount = bookings.filter((booking) => booking.status === 'confirmed').length;
    const initials = (user?.name || 'U')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    return (
        <div className="mx-auto max-w-7xl">
            <div className="mb-8 flex flex-col justify-between gap-5 rounded-3xl bg-gray-900 p-6 text-white shadow-xl sm:p-8 md:flex-row md:items-center">
                <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-xl font-black">
                        {initials}
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400">My dashboard</p>
                        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Welcome, {user?.name}</h1>
                        <p className="mt-1 break-all text-sm text-gray-400">{user?.email}</p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Link
                        to="/events"
                        className="rounded-xl bg-white px-5 py-3 text-sm font-black text-gray-900 transition hover:bg-gray-100"
                    >
                        Browse events
                    </Link>
                    {user?.role === 'admin' && (
                        <Link
                            to="/admin"
                            className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-black text-white transition hover:bg-white/20"
                        >
                            Admin panel
                        </Link>
                    )}
                </div>
            </div>

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                        <FaTicketAlt />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{bookings.length}</p>
                    <p className="text-sm font-semibold text-gray-500">Total requests</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <FaClock />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{pendingCount}</p>
                    <p className="text-sm font-semibold text-gray-500">Awaiting approval</p>
                </div>
                <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700">
                        <FaCheckCircle />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{confirmedCount}</p>
                    <p className="text-sm font-semibold text-gray-500">Confirmed bookings</p>
                </div>
            </div>

            {error && (
                <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                </div>
            )}
            {notice && (
                <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                    {notice}
                </div>
            )}

            <div className="mb-5 flex items-center justify-between">
                <h2 className="text-2xl font-black tracking-tight text-gray-900">My bookings</h2>
                <p className="text-sm font-semibold text-gray-400">
                    {loading ? 'Loading...' : `${bookings.length} request${bookings.length === 1 ? '' : 's'}`}
                </p>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <div key={item} className="h-64 animate-pulse rounded-2xl bg-gray-100" />
                    ))}
                </div>
            ) : bookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-14 text-center">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-2xl text-gray-400">
                        <FaTicketAlt />
                    </div>
                    <h3 className="text-xl font-extrabold text-gray-800">No bookings yet</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                        Explore upcoming events, verify your email with an OTP and submit your first booking request.
                    </p>
                    <Link
                        to="/events"
                        className="mt-6 inline-block rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-black"
                    >
                        Browse events
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {bookings.map((booking) => {
                        const event = booking.eventId;
                        const canCancel = ['pending', 'confirmed'].includes(booking.status) && event;

                        return (
                            <article
                                key={booking._id}
                                className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
                            >
                                <div className="flex flex-grow flex-col p-5">
                                    <div className="mb-3 flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                                                {event?.category || 'Event'}
                                            </p>
                                            <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-tight text-gray-900">
                                                {event?.title || 'Event unavailable'}
                                            </h3>
                                        </div>
                                        <span
                                            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${bookingStatusClasses(booking.status)}`}
                                        >
                                            {booking.status}
                                        </span>
                                    </div>

                                    {event ? (
                                        <div className="mb-4 space-y-2 text-sm text-gray-500">
                                            <p className="flex items-center gap-2">
                                                <FaCalendarAlt className="shrink-0 text-gray-400" />
                                                {formatDate(event.date)}
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <FaMapMarkerAlt className="shrink-0 text-gray-400" />
                                                <span className="line-clamp-1">{event.location}</span>
                                            </p>
                                            <p className="flex justify-between gap-3 border-t border-gray-100 pt-2">
                                                <span>Amount</span>
                                                <span className="font-bold text-gray-900">{formatCurrency(booking.amount)}</span>
                                            </p>
                                            <p className="flex justify-between gap-3">
                                                <span>Requested</span>
                                                <span className="font-semibold text-gray-700">
                                                    {formatDateTime(booking.bookedAt || booking.createdAt)}
                                                </span>
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                            The event for this booking is no longer available.
                                        </p>
                                    )}

                                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${paymentStatusClasses(booking.paymentStatus)}`}
                                        >
                                            {String(booking.paymentStatus || 'not_paid').replace('_', ' ')}
                                        </span>

                                        <div className="flex items-center gap-3">
                                            {event && (
                                                <Link
                                                    to={`/events/${event._id}`}
                                                    className="text-xs font-bold text-gray-700 hover:underline"
                                                >
                                                    View event
                                                </Link>
                                            )}
                                            {canCancel && (
                                                <button
                                                    type="button"
                                                    onClick={() => cancelBooking(booking)}
                                                    disabled={cancellingId === booking._id}
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-red-500 transition hover:text-red-700 disabled:opacity-50"
                                                >
                                                    <FaTimesCircle />
                                                    {cancellingId === booking._id ? 'Cancelling...' : 'Cancel'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default Dashboard;
