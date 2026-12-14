import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    FaArrowRight,
    FaCalendarAlt,
    FaRegClock,
    FaSearch,
    FaShieldAlt,
    FaTicketAlt
} from 'react-icons/fa';
import api from '../utils/axios';
import EventCard from '../components/EventCard';

const features = [
    {
        icon: <FaRegClock />,
        title: 'Fast booking',
        description: 'Submit booking requests in minutes with email OTP verification built in.'
    },
    {
        icon: <FaTicketAlt />,
        title: 'Seamless access',
        description: 'Track every booking, pending request and confirmation from one dashboard.'
    },
    {
        icon: <FaShieldAlt />,
        title: 'Secure by design',
        description: 'JWT authentication, hashed OTP codes and role-based admin controls.'
    }
];

const Home = () => {
    const navigate = useNavigate();
    const [events, setEvents] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isCurrent = true;

        api.get('/events')
            .then(({ data }) => {
                if (isCurrent) setEvents(Array.isArray(data) ? data.slice(0, 6) : []);
            })
            .catch(() => {
                if (isCurrent) setError('Could not load events right now. Please refresh the page.');
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    const handleSearch = (event) => {
        event.preventDefault();
        const query = search.trim();
        navigate(query ? `/events?search=${encodeURIComponent(query)}` : '/events');
    };

    return (
        <div>
            <section className="relative overflow-hidden rounded-3xl bg-gray-950 text-white shadow-2xl">
                <div
                    className="absolute inset-0 bg-cover bg-center opacity-40"
                    style={{
                        backgroundImage:
                            "url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=3000&auto=format&fit=crop')"
                    }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent" />

                <div className="relative z-10 px-6 py-20 text-center sm:px-12 md:py-28">
                    <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur">
                        <FaTicketAlt />
                        Welcome to Eventora
                    </span>

                    <h1 className="mx-auto mb-6 max-w-4xl text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
                        Find your next
                        <span className="block bg-gradient-to-r from-gray-100 to-gray-400 bg-clip-text text-transparent">
                            unforgettable experience
                        </span>
                    </h1>

                    <p className="mx-auto mb-10 max-w-2xl text-base font-light leading-relaxed text-gray-300 sm:text-lg">
                        Discover tech conferences, music festivals, business summits and workshops. Verify with OTP and
                        secure your spot.
                    </p>

                    <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-3">
                        <div className="relative flex-1">
                            <FaSearch className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(changeEvent) => setSearch(changeEvent.target.value)}
                                placeholder="Search events by title, venue or theme..."
                                aria-label="Search events"
                                className="w-full rounded-full border-2 border-transparent bg-white py-4 pl-12 pr-5 text-base font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-500 sm:py-5"
                            />
                        </div>
                        <button
                            type="submit"
                            className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-white text-gray-900 transition hover:bg-gray-100 sm:h-[62px] sm:w-[62px]"
                            aria-label="Search"
                        >
                            <FaArrowRight />
                        </button>
                    </form>
                </div>
            </section>

            <section className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                {features.map((feature) => (
                    <div
                        key={feature.title}
                        className="rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900 text-lg text-white">
                            {feature.icon}
                        </div>
                        <h2 className="mb-2 text-lg font-extrabold text-gray-900">{feature.title}</h2>
                        <p className="text-sm leading-relaxed text-gray-500">{feature.description}</p>
                    </div>
                ))}
            </section>

            <section className="mt-16">
                <div className="mb-6 flex flex-col justify-between gap-3 border-b border-gray-200 pb-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-gray-400">Handpicked for you</p>
                        <h2 className="text-3xl font-black tracking-tight text-gray-900">Upcoming events</h2>
                    </div>
                    <Link
                        to="/events"
                        className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 transition hover:text-black"
                    >
                        Browse all events
                        <FaArrowRight className="text-xs" />
                    </Link>
                </div>

                {error && (
                    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {[1, 2, 3].map((item) => (
                            <div key={item} className="h-96 animate-pulse rounded-2xl bg-gray-100" />
                        ))}
                    </div>
                ) : events.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-14 text-center">
                        <FaCalendarAlt className="mx-auto mb-4 text-3xl text-gray-300" />
                        <p className="text-lg font-semibold text-gray-600">No events have been published yet.</p>
                        <p className="mt-1 text-sm text-gray-400">Please check back soon.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {events.map((event) => (
                            <EventCard key={event._id} event={event} />
                        ))}
                    </div>
                )}
            </section>

            <section className="mt-16 rounded-3xl bg-gray-900 px-6 py-12 text-center text-white sm:px-12">
                <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-gray-400">Verified bookings</p>
                <h2 className="mx-auto mb-4 max-w-2xl text-3xl font-black tracking-tight sm:text-4xl">
                    One email OTP protects every booking request
                </h2>
                <p className="mx-auto mb-8 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
                    Request an OTP, verify your email, and your booking is created only after the code is validated. Admins
                    then confirm your seat and send a final confirmation email.
                </p>
                <Link
                    to="/events"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-black text-gray-900 transition hover:bg-gray-100"
                >
                    Find an event
                    <FaArrowRight />
                </Link>
            </section>

            <footer className="mt-16 border-t border-gray-200 py-10 text-center">
                <div className="mb-3 flex items-center justify-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-sm text-white">
                        <FaTicketAlt />
                    </span>
                    <span className="text-lg font-black text-gray-900">Eventora</span>
                </div>
                <p className="mx-auto max-w-md text-sm leading-relaxed text-gray-500">
                    A simple, secure way to discover and manage world-class events.
                </p>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">
                    &copy; {new Date().getFullYear()} Eventora. All rights reserved.
                </p>
            </footer>
        </div>
    );
};

export default Home;
