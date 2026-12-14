import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FaCalendarAlt,
    FaChair,
    FaEdit,
    FaMapMarkerAlt,
    FaPlus,
    FaSave,
    FaTimes,
    FaTrash
} from 'react-icons/fa';
import api from '../../utils/axios';
import { formatCurrency, formatDate, getErrorMessage } from '../../utils/helpers';
import { AdminNav } from './AdminDashboard';

const emptyForm = {
    title: '',
    description: '',
    date: '',
    location: '',
    category: '',
    totalSeats: '',
    ticketPrice: '',
    image: ''
};

const toDateInput = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    // Keep the date the admin sees locally instead of converting it to UTC.
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
    return localDate.toISOString().slice(0, 10);
};

const ManageEvents = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editingId, setEditingId] = useState('');
    const [formData, setFormData] = useState(emptyForm);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadEvents = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const { data } = await api.get('/events');
            setEvents(Array.isArray(data) ? data : []);
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not load events.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadEvents();
    }, [loadEvents]);

    const stats = useMemo(() => {
        return {
            total: events.length,
            seats: events.reduce((sum, event) => sum + Number(event.availableSeats || 0), 0),
            soldOut: events.filter((event) => Number(event.availableSeats) <= 0).length
        };
    }, [events]);

    const closeForm = () => {
        setFormOpen(false);
        setEditingId('');
        setFormData(emptyForm);
    };

    const openCreateForm = () => {
        setError('');
        setNotice('');
        setEditingId('');
        setFormData(emptyForm);
        setFormOpen(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const openEditForm = (event) => {
        setError('');
        setNotice('');
        setEditingId(event._id);
        setFormData({
            title: event.title || '',
            description: event.description || '',
            date: toDateInput(event.date),
            location: event.location || '',
            category: event.category || '',
            totalSeats: String(event.totalSeats || ''),
            ticketPrice: String(event.ticketPrice || 0),
            image: event.image || ''
        });
        setFormOpen(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError('');
        setNotice('');

        try {
            if (editingId) {
                await api.put(`/events/${editingId}`, formData);
                setNotice('Event updated successfully.');
            } else {
                await api.post('/events', formData);
                setNotice('Event created successfully.');
            }

            closeForm();
            await loadEvents();
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not save the event.'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (event) => {
        if (!window.confirm(`Delete "${event.title}"? This cannot be undone.`)) return;

        setDeletingId(event._id);
        setError('');
        setNotice('');

        try {
            const { data } = await api.delete(`/events/${event._id}`);
            setNotice(data.message || 'Event deleted successfully.');
            if (editingId === event._id) closeForm();
            await loadEvents();
        } catch (requestError) {
            setError(getErrorMessage(requestError, 'Could not delete the event.'));
        } finally {
            setDeletingId('');
        }
    };

    return (
        <div className="mx-auto max-w-7xl">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-gray-400">Admin</p>
                    <h1 className="text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">Manage events</h1>
                    <p className="mt-2 text-gray-500">Publish new events and keep seat availability up to date.</p>
                </div>
                <button
                    type="button"
                    onClick={formOpen ? closeForm : openCreateForm}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-black text-white transition hover:bg-black"
                >
                    {formOpen ? <FaTimes /> : <FaPlus />}
                    {formOpen ? 'Close form' : 'Create event'}
                </button>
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

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                    <p className="text-2xl font-black text-gray-900">{stats.total}</p>
                    <p className="text-sm font-semibold text-gray-500">Total events</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                    <p className="text-2xl font-black text-gray-900">{stats.seats}</p>
                    <p className="text-sm font-semibold text-gray-500">Seats available</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                    <p className="text-2xl font-black text-gray-900">{stats.soldOut}</p>
                    <p className="text-sm font-semibold text-gray-500">Sold-out events</p>
                </div>
            </div>

            {formOpen && (
                <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-extrabold text-gray-900">
                                {editingId ? 'Edit event' : 'Create a new event'}
                            </h2>
                            <p className="text-sm text-gray-500">
                                {editingId
                                    ? 'Increasing total seats adds those seats to availability.'
                                    : 'New events start with all seats available.'}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeForm}
                            aria-label="Close event form"
                            className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-900"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                            <label htmlFor="event-title" className="mb-2 block text-sm font-bold text-gray-700">
                                Event title
                            </label>
                            <input
                                id="event-title"
                                name="title"
                                type="text"
                                required
                                value={formData.title}
                                onChange={handleChange}
                                placeholder="e.g. React Developer Retreat"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div>
                            <label htmlFor="event-category" className="mb-2 block text-sm font-bold text-gray-700">
                                Category
                            </label>
                            <input
                                id="event-category"
                                name="category"
                                type="text"
                                required
                                value={formData.category}
                                onChange={handleChange}
                                placeholder="Technology, Music, Business..."
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div>
                            <label htmlFor="event-date" className="mb-2 block text-sm font-bold text-gray-700">
                                Event date
                            </label>
                            <input
                                id="event-date"
                                name="date"
                                type="date"
                                required
                                value={formData.date}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div>
                            <label htmlFor="event-location" className="mb-2 block text-sm font-bold text-gray-700">
                                Venue / location
                            </label>
                            <input
                                id="event-location"
                                name="location"
                                type="text"
                                required
                                value={formData.location}
                                onChange={handleChange}
                                placeholder="Convention Center, Mumbai"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div>
                            <label htmlFor="event-seats" className="mb-2 block text-sm font-bold text-gray-700">
                                Total seats
                            </label>
                            <input
                                id="event-seats"
                                name="totalSeats"
                                type="number"
                                min="1"
                                required
                                value={formData.totalSeats}
                                onChange={handleChange}
                                placeholder="100"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div>
                            <label htmlFor="event-price" className="mb-2 block text-sm font-bold text-gray-700">
                                Ticket price (₹)
                            </label>
                            <input
                                id="event-price"
                                name="ticketPrice"
                                type="number"
                                min="0"
                                required
                                value={formData.ticketPrice}
                                onChange={handleChange}
                                placeholder="0 for a free event"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label htmlFor="event-image" className="mb-2 block text-sm font-bold text-gray-700">
                                Image URL (optional)
                            </label>
                            <input
                                id="event-image"
                                name="image"
                                type="url"
                                value={formData.image}
                                onChange={handleChange}
                                placeholder="https://example.com/event-image.jpg"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label htmlFor="event-description" className="mb-2 block text-sm font-bold text-gray-700">
                                Description
                            </label>
                            <textarea
                                id="event-description"
                                name="description"
                                required
                                rows={5}
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="What can attendees expect?"
                                className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                            />
                        </div>

                        <div className="flex flex-col gap-3 md:col-span-2 sm:flex-row">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-900 px-6 py-3.5 text-sm font-black text-white transition hover:bg-black disabled:cursor-not-allowed disabled:bg-gray-300"
                            >
                                <FaSave />
                                {submitting ? 'Saving...' : editingId ? 'Save changes' : 'Publish event'}
                            </button>
                            <button
                                type="button"
                                onClick={closeForm}
                                disabled={submitting}
                                className="rounded-xl bg-gray-100 px-6 py-3.5 text-sm font-bold text-gray-700 transition hover:bg-gray-200 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                <div className="border-b border-gray-100 p-5">
                    <h2 className="text-lg font-extrabold text-gray-900">Published events</h2>
                    <p className="text-sm text-gray-500">Edit details or remove events with no active bookings.</p>
                </div>

                {loading ? (
                    <div className="space-y-3 p-5">
                        {[1, 2, 3].map((item) => (
                            <div key={item} className="h-20 animate-pulse rounded-xl bg-gray-100" />
                        ))}
                    </div>
                ) : events.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="font-semibold text-gray-600">No events yet.</p>
                        <button
                            type="button"
                            onClick={openCreateForm}
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white"
                        >
                            <FaPlus />
                            Create your first event
                        </button>
                    </div>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {events.map((event) => (
                            <li
                                key={event._id}
                                className="flex flex-col gap-4 p-5 transition hover:bg-gray-50 lg:flex-row lg:items-center lg:justify-between"
                            >
                                <div className="flex min-w-0 items-center gap-4">
                                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                                        {event.image ? (
                                            <img
                                                src={event.image}
                                                alt={event.title}
                                                className="h-full w-full object-cover"
                                                onError={(imageEvent) => {
                                                    imageEvent.currentTarget.style.display = 'none';
                                                }}
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-gray-900 text-[10px] font-black uppercase tracking-wider text-white/50">
                                                {event.category}
                                            </div>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-gray-400">
                                            {event.category}
                                        </p>
                                        <h3 className="truncate font-extrabold text-gray-900">{event.title}</h3>
                                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <FaCalendarAlt className="text-gray-400" />
                                                {formatDate(event.date)}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <FaMapMarkerAlt className="text-gray-400" />
                                                <span className="line-clamp-1">{event.location}</span>
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                                    <div className="text-sm">
                                        <p className="flex items-center gap-1 font-bold text-gray-900">
                                            <FaChair className="text-gray-400" />
                                            {event.availableSeats} / {event.totalSeats}
                                        </p>
                                        <p className="mt-1 font-black text-gray-700">{formatCurrency(event.ticketPrice)}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => openEditForm(event)}
                                            className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-900 hover:text-white"
                                        >
                                            <FaEdit />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(event)}
                                            disabled={deletingId === event._id}
                                            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
                                        >
                                            <FaTrash />
                                            {deletingId === event._id ? 'Deleting...' : 'Delete'}
                                        </button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
};

export default ManageEvents;
