import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../utils/axios';

export const AuthContext = createContext(null);

const USER_KEY = 'eventora_user';
const LEGACY_USER_KEY = 'userInfo';
const TOKEN_KEY = 'token';

const readStoredUser = () => {
    try {
        const stored = localStorage.getItem(USER_KEY) || localStorage.getItem(LEGACY_USER_KEY);
        return stored ? JSON.parse(stored) : null;
    } catch (error) {
        return null;
    }
};

const persistUser = (data) => {
    if (!data?.token) return;

    localStorage.setItem(USER_KEY, JSON.stringify(data));
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.removeItem(LEGACY_USER_KEY);
};

const clearStoredUser = () => {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
};

const normalizeAuthError = (error, fallback) => {
    const data = error.response?.data;
    const normalized = new Error(data?.message || fallback);

    normalized.needsVerification = Boolean(data?.needsVerification);
    normalized.alreadyVerified = Boolean(data?.alreadyVerified);
    normalized.email = data?.email;
    normalized.status = error.response?.status;

    return normalized;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const logout = useCallback(async () => {
        // Capture the token before clearing storage so the stateless logout call is authenticated.
        const token = localStorage.getItem(TOKEN_KEY);

        clearStoredUser();
        setUser(null);

        if (!token) return;

        try {
            await api.post('/auth/logout', {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (error) {
            // Nothing else is required if the API is unreachable.
        }
    }, []);

    useEffect(() => {
        const stored = readStoredUser();

        if (!stored?.token) {
            clearStoredUser();
            setLoading(false);
            return undefined;
        }

        setUser(stored);
        setLoading(false);

        let isCurrent = true;

        api.get('/auth/me')
            .then(({ data }) => {
                if (!isCurrent) return;

                const refreshedUser = { ...stored, ...data, token: stored.token };
                setUser(refreshedUser);
                localStorage.setItem(USER_KEY, JSON.stringify(refreshedUser));
            })
            .catch((error) => {
                if (!isCurrent) return;

                if (error.response?.status === 401) {
                    clearStoredUser();
                    setUser(null);
                }
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    const login = useCallback(async (email, password) => {
        try {
            const { data } = await api.post('/auth/login', { email, password });
            persistUser(data);
            setUser(data);
            return data;
        } catch (error) {
            throw normalizeAuthError(error, 'Login failed.');
        }
    }, []);

    const register = useCallback(async (name, email, password) => {
        try {
            const { data } = await api.post('/auth/register', { name, email, password });
            return data;
        } catch (error) {
            throw normalizeAuthError(error, 'Registration failed.');
        }
    }, []);

    const requestOTP = useCallback(async (payload) => {
        try {
            const { data } = await api.post('/otp/request', payload);
            return data;
        } catch (error) {
            throw normalizeAuthError(error, 'Could not send the OTP.');
        }
    }, []);

    const verifyOTP = useCallback(async ({ email, otp, purpose = 'account_verification' }) => {
        try {
            const { data } = await api.post('/otp/verify', { email, otp, purpose });

            if (purpose === 'account_verification') {
                persistUser(data);
                setUser(data);
            }

            return data;
        } catch (error) {
            throw normalizeAuthError(error, 'OTP verification failed.');
        }
    }, []);

    const value = useMemo(() => ({
        user,
        loading,
        isAuthenticated: Boolean(user?.token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        requestOTP,
        verifyOTP,
        logout
    }), [user, loading, login, register, requestOTP, verifyOTP, logout]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside an AuthProvider.');
    }

    return context;
};
