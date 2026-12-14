import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
    FaCalendarAlt,
    FaChair,
    FaCheckCircle,
    FaEnvelope,
    FaMapMarkerAlt,
    FaTicketAlt,
    FaTimes
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axios';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/helpers';
import OTPModal from './OTPModal';

const BookingModal = ({ open, event, onClose, onBooked }) => {
    const { user, requestOTP, verifyOTP } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState('details');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [devOtp, setDevOtp] = useState('');
    const [booking, setBooking] = useState(null);

    useEffect(() => {
        if (!open) return;

        setStep('details');
        setLoading(false);
        setError('');
        setInfo('');
        setDevOtp('');
        setBooking(null);
    }, [open, event?._id]);

    useEffect(() => {
        if (!open) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;

        const handleKeyDown = (keyboardEvent) => {
            if (keyboardEvent.key === 'Escape' && !loading && step !== 'otp') {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, loading, step, onClose]);

    if (!open || !event) return null;

    const sendOTP = async () => {
        if (!user) {
            setError('Please log in to book this event.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const data = await requestOTP({
                email: user.email,
                purpose: 'event_booking',
                eventId: event._id
            });

            setInfo(data.message || 'OTP sent to your email.');
            setDevOtp(data.devOtp || '');
            setStep('otp');
        } catch (requestError) {
            setError(requestError.message || 'Could not send the OTP.');
        } finally {
            setLoading(false);
        }
    };

    const resendOTP = async () => {
        setError('');
        setLoading(true);

        try {
            const data = await requestOTP({
                email: user?.email,
                purpose: 'event_booking',
                eventId: event._id
            });

            setInfo(data.message || 'A new OTP has been sent.');
            setDevOtp(data.devOtp || '');
        } catch (requestError) {
            setError(requestError.message || 'Could not resend the OTP.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (otp) => {
        setError('');
        setLoading(true);

        try {
            const verification = await verifyOTP({
                email: user?.email,
                otp,
                purpose: 'event_booking'
            });

            const { data } = await api.post('/bookings', {
                eventId: event._id,
                bookingToken: verification.bookingToken
            });

            setBooking(data.booking);
            setInfo(data.message || 'Booking request submitted.');
            setStep('success');
            onBooked?.(data.booking);
        } catch (verificationError) {
            setError(getErrorMessage(verificationError, 'Could not verify the OTP or create the booking.'));
        } finally {
            setLoading(false);
        }
    };

    const handleOTPClose = () => {
        if (loading) return;

        setStep('details');
        setError('');
        setInfo('');
        setDevOtp('');
    };

    const goToDashboard = () => {
        onClose?.();
        navigate('/dashboard');
    };

    return createPortal(
        <>
            <div
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                onMouseDown={(mouseEvent) => {
                    if (mouseEvent.target === mouseEvent.currentTarget && !loading && step !== 'otp') {
                        onClose?.();
                    }
                }}
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="booking-modal-title"
                    className="animate-modalIn max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
                >
                    {step === 'success' ? (
                        <div className="px-6 py-10 text-center sm:px-10">
                            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
                                <FaCheckCircle />
                            </div>
                            <h2 id="booking-modal-title" className="mb-3 text-3xl font-black text-gray-900">
                                Booking request sent!
                            </h2>
                            <p className="mx-auto mb-6 max-w-md text-gray-500">
                                Your OTP was verified and your booking for <strong className="text-gray-800">{event.title}</strong> is
                                now pending admin approval. A confirmation email is sent once it is approved.
                            </p>

                            {booking?._id && (
                                <div className="mx-auto mb-8 max-w-sm rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-600">
                                    <p className="flex items-center justify-between gap-4">
                                        <span className="font-semibold text-gray-500">Booking ID</span>
                                        <span className="truncate font-mono text-xs text-gray-800">{booking._id}</span>
                                    </p>
                                    <p className="mt-2 flex items-center justify-between gap-4">
                                        <span className="font-semibold text-gray-500">Status</span>
                                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700">
                                            Pending approval
                                        </span>
                                    </p>
                                </div>
                            )}

                            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                                <button
                                    type="button"
                                    onClick={goToDashboard}
                                    className="rounded-xl bg-gray-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-black"
                                >
                                    View my bookings
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-xl bg-gray-100 px-6 py-3 text-sm font-bold text-gray-800 transition hover:bg-gray-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-6">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-white">
                                        <FaTicketAlt />
                                    </span>
                                    <div>
                                        <h2 id="booking-modal-title" className="text-xl font-extrabold text-gray-900">
                                            Confirm your booking
                                        </h2>
                                        <p className="text-sm text-gray-500">Verify your email to submit a booking request.</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={loading}
                                    aria-label="Close booking modal"
                                    className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50"
                                >
                                    <FaTimes />
                                </button>
                            </div>

                            <div className="p-6">
                                <div className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-gray-50">
                                    {event.image && (
                                        <img src={event.image} alt={event.title} className="h-32 w-full object-cover" />
                                    )}
                                    <div className="p-4">
                                        <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-gray-400">
                                            {event.category}
                                        </p>
                                        <h3 className="mb-3 text-lg font-extrabold leading-tight text-gray-900">{event.title}</h3>
                                        <div className="grid grid-cols-1 gap-2 text-sm text-gray-600 sm:grid-cols-2">
                                            <p className="flex items-center gap-2">
                                                <FaCalendarAlt className="text-gray-400" />
                                                {formatDate(event.date)}
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <FaMapMarkerAlt className="text-gray-400" />
                                                <span className="line-clamp-1">{event.location}</span>
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <FaChair className="text-gray-400" />
                                                {event.availableSeats} seats left
                                            </p>
                                            <p className="flex items-center gap-2 font-bold text-gray-900">
                                                {formatCurrency(event.ticketPrice)}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-6 rounded-xl border border-gray-100 p-4">
                                    <div className="flex items-center justify-between gap-4 text-sm">
                                        <span className="font-semibold text-gray-500">Booking as</span>
                                        <span className="text-right font-bold text-gray-900">{user?.name}</span>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                                        <span className="font-semibold text-gray-500">OTP will be sent to</span>
                                        <span className="break-all text-right font-bold text-gray-900">{user?.email}</span>
                                    </div>
                                </div>

                                <div className="mb-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                                    <FaEnvelope className="mt-0.5 shrink-0" />
                                    <p>
                                        We will email you a 6-digit OTP. Enter it to verify your booking request. Seats are assigned
                                        only after an admin confirms the booking.
                                    </p>
                                </div>

                                {error && (
                                    <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                                        {error}
                                    </div>
                                )}

                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={sendOTP}
                                        disabled={loading}
                                        className="flex-1 rounded-xl bg-gray-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-black disabled:cursor-not-allowed disabled:bg-gray-300"
                                    >
                                        {loading ? 'Sending OTP...' : 'Send OTP & continue'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        disabled={loading}
                                        className="rounded-xl bg-gray-100 px-6 py-3.5 text-sm font-bold text-gray-700 transition hover:bg-gray-200 disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <OTPModal
                open={open && step === 'otp'}
                email={user?.email || ''}
                title="Verify your booking"
                description={`Enter the code sent to your email to confirm your booking for ${event.title}.`}
                onVerify={handleVerifyOTP}
                onResend={resendOTP}
                onClose={handleOTPClose}
                loading={loading}
                error={error}
                info={info}
                devOtp={devOtp}
            />
        </>,
        document.body
    );
};

export default BookingModal;
