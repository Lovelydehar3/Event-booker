import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaEnvelope, FaRedo, FaShieldAlt, FaTimes } from 'react-icons/fa';

const OTPModal = ({
    open,
    email = '',
    title = 'Verify your email',
    description = 'Enter the 6-digit code we sent to your email address.',
    onVerify,
    onResend,
    onClose,
    loading = false,
    error = '',
    info = '',
    devOtp = '',
    resendSeconds = 45
}) => {
    const [otp, setOtp] = useState('');
    const [seconds, setSeconds] = useState(resendSeconds);

    useEffect(() => {
        if (!open) return;

        setOtp('');
        setSeconds(resendSeconds);
    }, [open, email, resendSeconds]);

    useEffect(() => {
        if (open && devOtp) {
            setOtp(devOtp);
        }
    }, [open, devOtp]);

    useEffect(() => {
        if (!open || seconds <= 0) return undefined;

        const timer = window.setInterval(() => {
            setSeconds((current) => Math.max(0, current - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [open, seconds]);

    useEffect(() => {
        if (!open) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !loading) {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, loading, onClose]);

    if (!open) return null;

    const handleChange = (event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
        setOtp(digits);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (otp.length === 6 && !loading) {
            onVerify?.(otp);
        }
    };

    const handleResend = async () => {
        if (!onResend || seconds > 0 || loading) return;

        setSeconds(resendSeconds);
        await onResend();
    };

    const formatCountdown = () => {
        if (seconds < 60) return `${seconds}s`;
        const minutes = Math.floor(seconds / 60);
        const remainder = seconds % 60;
        return `${minutes}m ${remainder.toString().padStart(2, '0')}s`;
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) onClose?.();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="otp-modal-title"
                className="animate-modalIn w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-white">
                            <FaShieldAlt />
                        </span>
                        <div>
                            <h2 id="otp-modal-title" className="text-lg font-extrabold text-gray-900">
                                {title}
                            </h2>
                            <p className="text-xs font-medium text-gray-500">Email verification</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close verification modal"
                        className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 py-6 sm:px-8">
                    <div className="mb-6 rounded-xl border border-gray-100 bg-gray-50 p-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                            <FaEnvelope className="text-gray-400" />
                            <span className="break-all">{email || 'your email address'}</span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-gray-500">{description}</p>
                    </div>

                    <label htmlFor="otp-code" className="mb-2 block text-sm font-bold text-gray-700">
                        6-digit code
                    </label>
                    <input
                        id="otp-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        value={otp}
                        onChange={handleChange}
                        maxLength={6}
                        placeholder="000000"
                        aria-describedby="otp-help"
                        className="w-full rounded-xl border-2 border-gray-200 px-4 py-4 text-center text-3xl font-black tracking-[0.45em] text-gray-900 outline-none transition focus:border-gray-900 focus:ring-4 focus:ring-gray-100"
                    />
                    <p id="otp-help" className="mt-2 text-center text-xs text-gray-500">
                        The code expires in 5 minutes and can only be used once.
                    </p>

                    {devOtp && (
                        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-800">
                            Development mode: email is not configured, so the code is {devOtp}.
                        </div>
                    )}

                    {info && !error && (
                        <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                            {info}
                        </div>
                    )}

                    {error && (
                        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading || otp.length !== 6}
                        className="mt-6 w-full rounded-xl bg-gray-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-black focus:outline-none focus:ring-4 focus:ring-gray-200 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                    >
                        {loading ? 'Verifying...' : 'Verify code'}
                    </button>

                    <div className="mt-5 flex flex-col items-center gap-2 text-sm">
                        {onResend && (
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={loading || seconds > 0}
                                className="inline-flex items-center gap-2 font-bold text-gray-800 transition hover:text-black disabled:cursor-not-allowed disabled:text-gray-400"
                            >
                                <FaRedo className={loading ? 'animate-spin' : ''} />
                                {seconds > 0 ? `Resend code in ${formatCountdown()}` : 'Resend code'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="text-xs font-semibold text-gray-500 transition hover:text-gray-900 disabled:opacity-50"
                        >
                            Back
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default OTPModal;
