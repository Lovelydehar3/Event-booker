import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
    FaArrowRight,
    FaCalendarAlt,
    FaChartLine,
    FaClock,
    FaTicketAlt,
    FaUsers
} from 'react-icons/fa';
import api from '../../utils/axios';
import {
    bookingStatusClasses,
    formatCurrency,
    formatDate,
    formatDateTime,
    getErrorMessage
} from '../../utils/helpers';

const navItems = [
    { to: '/admin', label: 'Overview', end: true },
    { to: '/admin/events', label: 'Manage events' },
    { to: '/admin/bookings', label: 'Manage bookings' }
];

export const AdminNav = () => {
    return (
        <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-gray-100 bg-white p-2 shadow-sm">
            {navItems.map((item) => (
                <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                        `rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                            isActive
                                ? 'bg-gray-900 text-white shadow-sm'
                                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`
                    }
                >
                    {item.label}
                </NavLink>
            ))}
        </div>
    );
};

const AdminDashboard = () => {
    const [bookings, setBookings] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isCurrent = true;
        setError('');

        Promise.all([api.get('/bookings'), api.get('/events')])
            .then(([bookingsResponse, eventsResponse]) => {
                if (!isCurrent) return;
                setBookings(Array.isArray(bookingsResponse.data) ? bookingsResponse.data : []);
                setEvents(Array.isArray(eventsResponse.data) ? eventsResponse.data : []);
            })
            .catch((requestError) => {
                if (isCurrent) setError(getErrorMessage(requestError, 'Could not load the admin dashboard.'));
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    const stats = useMemo(() => {
        const confirmed = bookings.filter((booking) => booking.status === 'confirmed');
        const paid = confirmed.filter((booking) => booking.paymentStatus === 'paid');

        return {
            revenue: paid.reduce((sum, booking) => sum + Number(booking.amount || 0), 0),
            paidClients: new Set(paid.map((booking) => booking.userId?._id).filter(Boolean)).size,
            pending: bookings.filter((booking) => booking.status === 'pending').length,
            confirmed: confirmed.length,
            events: events.length
        };
    }, [bookings, events]);

    const pendingBookings = useMemo(
        () => bookings.filter((booking) => booking.status === 'pending').slice(0, 5),
        [bookings]
    );

    const upcomingEvents = useMemo(
        () => [...events].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 5),
        [events]
    );

    return (
        <div className="mx-auto max-w-7xl">
            <div className="mb-6 rounded-3xl bg-gray-900 p-6 text-white shadow-xl sm:p-8">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div>
                        <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-gray-400">Admin control center</p>
                        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Every event, every booking, one place</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-400 sm:text-base">
                            Create events, review OTP-verified booking requests, confirm seats and send automatic
                            confirmation emails.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/admin/events"
                            className="rounded-xl bg-white px-5 py-3 text-sm font-black text-gray-900 transition hover:bg-gray-100"
                        >
                            Manage events
                        </Link>
                        <Link
                            to="/admin/bookings"
                            className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-black text-white transition hover:bg-white/20"
                        >
                            Review bookings
                        </Link>
                    </div>
                </div>
            </div>

            <AdminNav />

            {error && (
                <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                </div>
            )}

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700">
                        <FaChartLine />
                    </div>
                    <p className="text-2xl font-black text-gray-900">
                        ₹{stats.revenue.toLocaleString('en-IN')}
                    </p>
                    <p className="text-sm font-semibold text-gray-500">Confirmed revenue</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <FaUsers />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{stats.paidClients}</p>
                    <p className="text-sm font-semibold text-gray-500">Paid clients</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <FaClock />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{stats.pending}</p>
                    <p className="text-sm font-semibold text-gray-500">Pending requests</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                        <FaTicketAlt />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{stats.confirmed}</p>
                    <p className="text-sm font-semibold text-gray-500">Confirmed bookings</p>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="h-80 animate-pulse rounded-2xl bg-gray-100" />
                    <div className="h-80 animate-pulse rounded-2xl bg-gray-100" />
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
                        <div className="flex items-center justify-between gap-4 border-b border-gray-100 p-5">
                            <div>
                                <h2 className="text-lg font-extrabold text-gray-900">Pending booking requests</h2>
                                <p className="text-sm text-gray-500">Requests waiting for your approval.</p>
                            </div>
                            <Link
                                to="/admin/bookings"
                                className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-black"
                            >
                                View all <FaArrowRight className="text-xs" />
                            </Link>
                        </div>

                        {pendingBookings.length === 0 ? (
                            <div className="p-8 text-center text-sm text-gray-500">No pending requests. You're all caught up.</div>
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {pendingBookings.map((booking) => (
                                    <li key={booking._id} className="flex items-center justify-between gap-4 p-5">
                                        <div className="min-w-0">
                                            <p className="truncate font-bold text-gray-900">
                                                {booking.eventId?.title || 'Deleted event'}
                                            </p>
                                            <p className="truncate text-sm text-gray-500">
                                                {booking.userId?.name} · {booking.userId?.email}
                                            </p>
                                            <p className="mt-1 text-xs font-semibold text-gray-400">
                                                {formatDateTime(booking.bookedAt || booking.createdAt)}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="font-black text-gray-900">{formatCurrency(booking.amount)}</p>
                                            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${bookingStatusClasses(booking.status)}`}>
                                                {booking.status}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
                        <div className="flex items-center justify-between gap-4 border-b border-gray-100 p-5">
                            <div>
                                <h2 className="text-lg font-extrabold text-gray-900">Upcoming events</h2>
                                <p className="text-sm text-gray-500">
                                    {stats.events} event{stats.events === 1 ? '' : 's'} published.
                                </p>
                            </div>
                            <Link
                                to="/admin/events"
                                className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-black"
                            >
                                Manage <FaArrowRight className="text-xs" />
                            </Link>
                        </div>

                        {upcomingEvents.length === 0 ? (
                            <div className="p-8 text-center text-sm text-gray-500">
                                No events yet. Create your first event to start accepting bookings.
                            </div>
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {upcomingEvents.map((event) => (
                                    <li key={event._id} className="flex items-center justify-between gap-4 p-5">
                                        <div className="min-w-0">
                                            <p className="truncate font-bold text-gray-900">{event.title}</p>
                                            <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                                                <FaCalendarAlt className="text-gray-400" />
                                                {formatDate(event.date)}
                                            </p>
                                            <p className="mt-1 text-xs font-semibold text-gray-400">{event.category}</p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="font-black text-gray-900">{event.availableSeats}</p>
                                            <p className="text-xs font-semibold text-gray-400">seats left</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
