import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FaCalendarAlt,
    FaChair,
    FaCheck,
    FaEnvelope,
    FaMapMarkerAlt,
    FaSearch,
    FaTimes,
    FaUser
} from 'react-icons/fa';
import api from '../../utils/axios';
import {
    bookingStatusClasses,
    formatCurrency,
    formatDate,
    formatDateTime,
    getErrorMessage,
    paymentStatusClasses
} from '../../utils/helpers';
import { AdminNav } from './AdminDashboard';

const statusFilters = [
    { value: 'all', label: 'All requests' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'cancelled', label: 'Cancelled' }
];

const ManageBookings = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadBookings = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const { data } = await api.get('/bookings');
            setBookings(Array.isArray(data) ? data : []);
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not load bookings.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBookings();
    }, [loadBookings]);

    const counts = useMemo(() => {
        return {
            all: bookings.length,
            pending: bookings.filter((booking) => booking.status === 'pending').length,
            confirmed: bookings.filter((booking) => booking.status === 'confirmed').length,
            cancelled: bookings.filter((booking) => booking.status === 'cancelled').length
        };
    }, [bookings]);

    const filteredBookings = useMemo(() => {
        const term = search.trim().toLowerCase();

        return bookings.filter((booking) => {
            const matchesStatus = statusFilter === 'all' || booking.status === statusFilter;
            const matchesSearch =
                !term ||
                [
                    booking.eventId?.title,
                    booking.eventId?.location,
                    booking.userId?.name,
                    booking.userId?.email,
                    booking._id
                ]
                    .filter(Boolean)
                    .some((value) => String(value).toLowerCase().includes(term));

            return matchesStatus && matchesSearch;
        });
    }, [bookings, statusFilter, search]);

    const confirmBooking = async (booking, paymentStatus) => {
        const paymentLabel = paymentStatus === 'paid' ? 'paid' : 'unpaid';
        if (!window.confirm(`Confirm this booking as ${paymentLabel}? A seat will be deducted and a confirmation email will be sent.`)) {
            return;
        }

        setProcessingId(booking._id);
        setError('');
        setNotice('');

        try {
            const { data } = await api.put(`/bookings/${booking._id}/confirm`, { paymentStatus });
            setNotice(data.message || 'Booking confirmed. Seat updated and confirmation email sent.');
            await loadBookings();
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not confirm the booking.'));
        } finally {
            setProcessingId('');
        }
    };

    const cancelBooking = async (booking, isRejection = false) => {
        const prompt = isRejection
            ? 'Reject this booking request? The user will not receive a confirmation email.'
            : 'Cancel this confirmed booking? The seat will be returned to the event.';

        if (!window.confirm(prompt)) return;

        setProcessingId(booking._id);
        setError('');
        setNotice('');

        try {
            const { data } = await api.delete(`/bookings/${booking._id}`);
            setNotice(data.message || 'Booking cancelled successfully.');
            await loadBookings();
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not cancel the booking.'));
        } finally {
            setProcessingId('');
        }
    };

    return (
        <div className="mx-auto max-w-7xl">
            <div className="mb-6">
                <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-gray-400">Admin</p>
                <h1 className="text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">Manage bookings</h1>
                <p className="mt-2 max-w-2xl text-gray-500">
                    Confirm OTP-verified booking requests. Confirming a booking deducts a seat and automatically emails
                    the user.
                </p>
            </div>

            <AdminNav />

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

            <div className="mb-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap gap-2">
                        {statusFilters.map((filter) => (
                            <button
                                key={filter.value}
                                type="button"
                                onClick={() => setStatusFilter(filter.value)}
                                className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                                    statusFilter === filter.value
                                        ? 'bg-gray-900 text-white'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            >
                                {filter.label}
                                <span
                                    className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${
                                        statusFilter === filter.value
                                            ? 'bg-white/20 text-white'
                                            : 'bg-white text-gray-500'
                                    }`}
                                >
                                    {counts[filter.value]}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full lg:max-w-sm">
                        <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search user, email, event or booking ID..."
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                        />
                    </div>
                </div>
            </div>

            <p className="mb-4 text-sm font-semibold text-gray-500">
                {loading ? 'Loading bookings...' : `${filteredBookings.length} booking${filteredBookings.length === 1 ? '' : 's'} shown`}
            </p>

            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((item) => (
                        <div key={item} className="h-48 animate-pulse rounded-2xl bg-gray-100" />
                    ))}
                </div>
            ) : filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-14 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-400">
                        <FaSearch />
                    </div>
                    <p className="font-bold text-gray-700">No bookings match this view.</p>
                    <p className="mt-1 text-sm text-gray-500">Try another status filter or search term.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredBookings.map((booking) => {
                        const event = booking.eventId;
                        const customer = booking.userId;
                        const isProcessing = processingId === booking._id;

                        return (
                            <article
                                key={booking._id}
                                className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
                                    booking.status === 'pending'
                                        ? 'border-l-4 border-l-amber-400 border-gray-100'
                                        : booking.status === 'confirmed'
                                            ? 'border-l-4 border-l-green-400 border-gray-100'
                                            : 'border-l-4 border-l-red-300 border-gray-100'
                                }`}
                            >
                                <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between lg:p-6">
                                    <div className="min-w-0 flex-1">
                                        <div className="mb-3 flex flex-wrap items-center gap-2">
                                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${bookingStatusClasses(booking.status)}`}>
                                                {booking.status}
                                            </span>
                                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${paymentStatusClasses(booking.paymentStatus)}`}>
                                                {String(booking.paymentStatus || 'not_paid').replace('_', ' ')}
                                            </span>
                                            <span className="font-mono text-[10px] font-semibold text-gray-400">
                                                #{String(booking._id).slice(-8)}
                                            </span>
                                        </div>

                                        <h2 className="mb-3 text-xl font-extrabold leading-tight text-gray-900">
                                            {event?.title || 'Event unavailable'}
                                        </h2>

                                        <div className="grid grid-cols-1 gap-3 text-sm text-gray-600 sm:grid-cols-2">
                                            <div className="rounded-xl bg-gray-50 p-3">
                                                <p className="mb-1 flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-gray-400">
                                                    <FaUser />
                                                    Customer
                                                </p>
                                                <p className="truncate font-bold text-gray-900">{customer?.name || 'Unknown user'}</p>
                                                <p className="break-all text-xs text-gray-500">{customer?.email || 'No email available'}</p>
                                            </div>

                                            <div className="rounded-xl bg-gray-50 p-3">
                                                <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-gray-400">Booking</p>
                                                <p className="flex items-center gap-2">
                                                    <FaCalendarAlt className="text-gray-400" />
                                                    Requested {formatDateTime(booking.bookedAt || booking.createdAt)}
                                                </p>
                                                <p className="mt-1 font-black text-gray-900">{formatCurrency(booking.amount)}</p>
                                            </div>

                                            {event && (
                                                <div className="rounded-xl bg-gray-50 p-3">
                                                    <p className="mb-1 flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-gray-400">
                                                        <FaCalendarAlt />
                                                        Event date
                                                    </p>
                                                    <p className="font-semibold text-gray-800">{formatDate(event.date)}</p>
                                                    <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                                                        <FaMapMarkerAlt className="text-gray-400" />
                                                        <span className="line-clamp-1">{event.location}</span>
                                                    </p>
                                                </div>
                                            )}

                                            {event && (
                                                <div className="rounded-xl bg-gray-50 p-3">
                                                    <p className="mb-1 flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-gray-400">
                                                        <FaChair />
                                                        Seats
                                                    </p>
                                                    <p className={`font-bold ${event.availableSeats > 0 ? 'text-gray-900' : 'text-red-600'}`}>
                                                        {event.availableSeats} of {event.totalSeats} remaining
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-500">Seat is deducted only on confirmation.</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="w-full shrink-0 lg:w-64">
                                        {booking.status === 'pending' ? (
                                            <div className="flex flex-col gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => confirmBooking(booking, 'paid')}
                                                    disabled={isProcessing}
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-xs font-black text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <FaCheck />
                                                    {isProcessing ? 'Processing...' : 'Approve as paid'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => confirmBooking(booking, 'not_paid')}
                                                    disabled={isProcessing}
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-xs font-black text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <FaCheck />
                                                    {isProcessing ? 'Processing...' : 'Approve as unpaid'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => cancelBooking(booking, true)}
                                                    disabled={isProcessing}
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-black text-red-600 transition hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <FaTimes />
                                                    Reject request
                                                </button>
                                                <p className="mt-1 flex items-start gap-2 text-[11px] leading-relaxed text-gray-400">
                                                    <FaEnvelope className="mt-0.5 shrink-0" />
                                                    Approving sends a confirmation email automatically.
                                                </p>
                                            </div>
                                        ) : booking.status === 'confirmed' ? (
                                            <div className="flex flex-col gap-2">
                                                <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs font-semibold text-green-800">
                                                    Confirmed {formatDateTime(booking.confirmedAt || booking.updatedAt)}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => cancelBooking(booking)}
                                                    disabled={isProcessing}
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-black text-red-600 transition hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <FaTimes />
                                                    {isProcessing ? 'Cancelling...' : 'Cancel and restore seat'}
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs font-semibold text-gray-500">
                                                Cancelled {formatDateTime(booking.cancelledAt || booking.updatedAt)}
                                            </div>
                                        )}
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

export default ManageBookings;
