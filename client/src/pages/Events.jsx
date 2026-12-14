import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaSearch, FaTimes } from 'react-icons/fa';
import api from '../utils/axios';
import EventCard from '../components/EventCard';

const Events = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const rawSearch = searchParams.get('search') || '';
    const [search, setSearch] = useState(rawSearch);

    const activeCategory = searchParams.get('category') || '';

    useEffect(() => {
        let isCurrent = true;

        api.get('/events')
            .then(({ data }) => {
                if (isCurrent) setEvents(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (isCurrent) setError('Could not load the events. Please try again.');
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    useEffect(() => {
        setSearch(rawSearch);
    }, [rawSearch]);

    const categories = useMemo(() => {
        return [...new Set(events.map((event) => event.category).filter(Boolean))].sort((a, b) =>
            a.localeCompare(b)
        );
    }, [events]);

    const filteredEvents = useMemo(() => {
        const term = search.trim().toLowerCase();

        return events.filter((event) => {
            const matchesSearch =
                !term ||
                [event.title, event.description, event.location, event.category]
                    .filter(Boolean)
                    .some((value) => String(value).toLowerCase().includes(term));

            const matchesCategory =
                !activeCategory || String(event.category).toLowerCase() === activeCategory.toLowerCase();

            return matchesSearch && matchesCategory;
        });
    }, [events, search, activeCategory]);

    const updateParams = (updates) => {
        const next = new URLSearchParams(searchParams);

        Object.entries(updates).forEach(([key, value]) => {
            if (value) next.set(key, value);
            else next.delete(key);
        });

        setSearchParams(next, { replace: true });
    };

    const handleSearchChange = (event) => {
        const value = event.target.value;
        setSearch(value);
        updateParams({ search: value.trim() });
    };

    const clearFilters = () => {
        setSearch('');
        setSearchParams({}, { replace: true });
    };

    const hasFilters = Boolean(search.trim() || activeCategory);

    return (
        <div className="mx-auto max-w-7xl">
            <div className="mb-8">
                <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-gray-400">Explore Eventora</p>
                <h1 className="text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">All events</h1>
                <p className="mt-2 max-w-2xl text-gray-500">
                    Browse conferences, festivals, workshops and more. Filter by category or search for your next
                    experience.
                </p>
            </div>

            <div className="mb-8 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="relative flex-1">
                        <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={handleSearchChange}
                            placeholder="Search by title, venue, description or category..."
                            aria-label="Search events"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                        />
                    </div>

                    {hasFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-100 px-4 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-200"
                        >
                            <FaTimes />
                            Clear filters
                        </button>
                    )}
                </div>

                {categories.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                        <button
                            type="button"
                            onClick={() => updateParams({ category: '' })}
                            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                                !activeCategory
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            All categories
                        </button>
                        {categories.map((category) => (
                            <button
                                key={category}
                                type="button"
                                onClick={() => updateParams({ category })}
                                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                                    activeCategory.toLowerCase() === category.toLowerCase()
                                        ? 'bg-gray-900 text-white'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            >
                                {category}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="mb-5 flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-gray-500">
                    {loading ? 'Loading events...' : `${filteredEvents.length} event${filteredEvents.length === 1 ? '' : 's'} found`}
                </p>
                {activeCategory && (
                    <p className="text-sm text-gray-400">
                        Category: <span className="font-bold text-gray-700">{activeCategory}</span>
                    </p>
                )}
            </div>

            {error && (
                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((item) => (
                        <div key={item} className="h-96 animate-pulse rounded-2xl bg-gray-100" />
                    ))}
                </div>
            ) : filteredEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-16 text-center">
                    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-400">
                        <FaSearch />
                    </div>
                    <h2 className="text-xl font-extrabold text-gray-800">No events match your search</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                        Try a different keyword or clear the filters to see all available events.
                    </p>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-6 rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-black"
                        >
                            Show all events
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredEvents.map((event) => (
                        <EventCard key={event._id} event={event} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default Events;
