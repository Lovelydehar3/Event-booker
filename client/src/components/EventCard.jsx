import React from 'react';
import { Link } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaTicketAlt } from 'react-icons/fa';
import { formatCurrency, formatDate, seatPercentage } from '../utils/helpers';

const EventCard = ({ event }) => {
    const soldOut = Number(event.availableSeats) <= 0;
    const percentage = seatPercentage(event);

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <div className="relative h-48 overflow-hidden bg-gray-900">
                {event.image ? (
                    <img
                        src={event.image}
                        alt={event.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-800 to-gray-950 text-3xl font-black uppercase tracking-[0.2em] text-white/40">
                        {event.category || 'Event'}
                    </div>
                )}

                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />

                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-gray-900 shadow-sm backdrop-blur">
                    {event.category}
                </span>

                <span
                    className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-black shadow-sm backdrop-blur ${
                        soldOut
                            ? 'bg-red-500 text-white'
                            : event.ticketPrice === 0
                                ? 'bg-green-500 text-white'
                                : 'bg-white/95 text-gray-900'
                    }`}
                >
                    {soldOut ? 'Sold out' : formatCurrency(event.ticketPrice)}
                </span>
            </div>

            <div className="flex flex-grow flex-col p-6">
                <h3 className="mb-3 line-clamp-2 text-xl font-extrabold leading-tight text-gray-900">
                    {event.title}
                </h3>

                <div className="mb-5 space-y-2 text-sm text-gray-500">
                    <p className="flex items-center gap-2">
                        <FaCalendarAlt className="shrink-0 text-gray-400" />
                        <span>{formatDate(event.date)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                        <FaMapMarkerAlt className="shrink-0 text-gray-400" />
                        <span className="line-clamp-1">{event.location}</span>
                    </p>
                </div>

                <div className="mt-auto">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                        <span className={soldOut ? 'text-red-600' : 'text-gray-600'}>
                            {soldOut ? 'No seats remaining' : `${event.availableSeats} seats left`}
                        </span>
                        <span className="text-gray-400">{event.totalSeats} total</span>
                    </div>
                    <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                        <div
                            className={`h-full rounded-full transition-all ${soldOut ? 'bg-red-400' : 'bg-gray-800'}`}
                            style={{ width: `${percentage}%` }}
                        />
                    </div>

                    <Link
                        to={`/events/${event._id}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-100 px-4 py-3 text-sm font-bold text-gray-900 transition hover:bg-gray-900 hover:text-white"
                    >
                        <FaTicketAlt />
                        View details
                    </Link>
                </div>
            </div>
        </article>
    );
};

export default EventCard;
