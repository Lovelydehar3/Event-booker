import axios from 'axios';

const productionApiUrl = 'https://event-booker-h0or.onrender.com/api';
const localApiUrl = 'http://localhost:5000/api';

const configuredApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = configuredApiUrl || (import.meta.env.PROD ? productionApiUrl : localApiUrl);

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
    },
    // Render free instances can take a while to wake up.
    timeout: 60000
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export default api;
