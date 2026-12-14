import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaEnvelope, FaLock, FaUser } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import OTPModal from '../components/OTPModal';

const Register = () => {
    const { register, requestOTP, verifyOTP } = useAuth();
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [otpOpen, setOtpOpen] = useState(false);
    const [pendingEmail, setPendingEmail] = useState('');
    const [otpLoading, setOtpLoading] = useState(false);
    const [otpError, setOtpError] = useState('');
    const [otpInfo, setOtpInfo] = useState('');
    const [devOtp, setDevOtp] = useState('');

    const openOTPVerification = async (targetEmail) => {
        setPendingEmail(targetEmail);
        setOtpOpen(true);
        setOtpError('');
        setOtpInfo('');
        setDevOtp('');
        setOtpLoading(true);

        try {
            const data = await requestOTP({
                email: targetEmail,
                purpose: 'account_verification'
            });

            setOtpInfo(data.message || 'A verification code has been sent to your email.');
            setDevOtp(data.devOtp || '');
        } catch (requestError) {
            setOtpError(requestError.message || 'Could not send the verification email.');
        } finally {
            setOtpLoading(false);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');

        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }

        setLoading(true);

        try {
            const data = await register(name, email, password);
            const targetEmail = data.email || email;
            setPendingEmail(targetEmail);
            await openOTPVerification(targetEmail);
        } catch (registrationError) {
            if (registrationError.needsVerification) {
                const targetEmail = registrationError.email || email;
                setError(registrationError.message);
                await openOTPVerification(targetEmail);
            } else {
                setError(registrationError.message || 'Could not create your account.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (otp) => {
        setOtpError('');
        setOtpLoading(true);

        try {
            await verifyOTP({
                email: pendingEmail,
                otp,
                purpose: 'account_verification'
            });

            setOtpOpen(false);
            navigate('/dashboard', { replace: true });
        } catch (verificationError) {
            setOtpError(verificationError.message || 'The OTP could not be verified.');
        } finally {
            setOtpLoading(false);
        }
    };

    const handleResendOTP = async () => {
        setOtpError('');
        setOtpInfo('');
        setDevOtp('');
        setOtpLoading(true);

        try {
            const data = await requestOTP({
                email: pendingEmail,
                purpose: 'account_verification'
            });

            setOtpInfo(data.message || 'A new OTP has been sent.');
            setDevOtp(data.devOtp || '');
        } catch (requestError) {
            setOtpError(requestError.message || 'Could not resend the OTP.');
        } finally {
            setOtpLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-md">
            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl">
                <div className="bg-gray-900 px-8 py-8 text-center text-white">
                    <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl">
                        <FaUser />
                    </span>
                    <h1 className="text-3xl font-black tracking-tight">Create an account</h1>
                    <p className="mt-2 text-sm text-gray-400">
                        Join Eventora and verify your email with a one-time code.
                    </p>
                </div>

                <div className="p-6 sm:p-8">
                    {error && (
                        <div
                            role="alert"
                            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                        >
                            {error}
                        </div>
                    )}

                    {pendingEmail && !otpOpen && (
                        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                            <p className="font-bold">Verification pending</p>
                            <p className="mt-1">Verify {pendingEmail} to finish creating your account.</p>
                            <button
                                type="button"
                                onClick={() => openOTPVerification(pendingEmail)}
                                className="mt-3 rounded-lg bg-amber-200 px-4 py-2 text-xs font-black text-amber-900 transition hover:bg-amber-300"
                            >
                                Send a new OTP
                            </button>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="register-name" className="mb-2 block text-sm font-bold text-gray-700">
                                Full name
                            </label>
                            <div className="relative">
                                <FaUser className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    id="register-name"
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    placeholder="Your full name"
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="register-email" className="mb-2 block text-sm font-bold text-gray-700">
                                Email address
                            </label>
                            <div className="relative">
                                <FaEnvelope className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    id="register-email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="you@example.com"
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="register-password" className="mb-2 block text-sm font-bold text-gray-700">
                                Password
                            </label>
                            <div className="relative">
                                <FaLock className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-gray-400" />
                                <PasswordInput
                                    id="register-password"
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-11 text-sm font-medium text-gray-900 outline-none transition focus:border-gray-900 focus:bg-white focus:ring-4 focus:ring-gray-100"
                                />
                            </div>
                            <p className="mt-2 text-xs text-gray-500">Use at least 6 characters.</p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-xl bg-gray-900 px-6 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-black disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                        >
                            {loading ? 'Creating account...' : 'Create account'}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-gray-500">
                        Already have an account?{' '}
                        <Link to="/login" className="font-black text-gray-900 hover:underline">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>

            <OTPModal
                open={otpOpen}
                email={pendingEmail}
                title="Verify your account"
                description="Enter the 6-digit code sent to your email. Verifying it activates your account."
                onVerify={handleVerifyOTP}
                onResend={handleResendOTP}
                onClose={() => setOtpOpen(false)}
                loading={otpLoading}
                error={otpError}
                info={otpInfo}
                devOtp={devOtp}
            />
        </div>
    );
};

export default Register;
