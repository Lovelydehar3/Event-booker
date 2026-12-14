export const formatDate = (value, options = {}) => {
    if (!value) return 'Date TBA';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date TBA';

    return date.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...options
    });
};

export const formatDateTime = (value) => {
    if (!value) return '—';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    });
};

export const formatCurrency = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) return 'Free';

    return `₹${amount.toLocaleString('en-IN')}`;
};

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
    if (!error) return fallback;
    if (typeof error === 'string') return error;

    return error.response?.data?.message || error.message || fallback;
};

export const bookingStatusClasses = (status) => {
    switch (status) {
        case 'confirmed':
            return 'bg-green-100 text-green-700';
        case 'pending':
            return 'bg-amber-100 text-amber-700';
        case 'cancelled':
            return 'bg-red-100 text-red-700';
        default:
            return 'bg-gray-100 text-gray-700';
    }
};

export const paymentStatusClasses = (status) => {
    return status === 'paid'
        ? 'bg-blue-100 text-blue-700'
        : 'bg-gray-100 text-gray-600';
};

export const seatPercentage = (event) => {
    if (!event?.totalSeats) return 0;
    return Math.min(100, Math.max(0, (Number(event.availableSeats) / Number(event.totalSeats)) * 100));
};
