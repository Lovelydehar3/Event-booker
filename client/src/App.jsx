import React, { useEffect } from 'react';
import {
    BrowserRouter as Router,
    Link,
    Navigate,
    Route,
    Routes,
    useLocation
} from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageEvents from './pages/admin/ManageEvents';
import ManageBookings from './pages/admin/ManageBookings';
import { useAuth } from './context/AuthContext';

const ScrollToTop = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname]);

    return null;
};

const RequireAuth = ({ children, adminOnly = false }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    if (adminOnly && user.role !== 'admin') {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

const NotFound = () => {
    return (
        <div className="mx-auto max-w-lg rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-sm">
            <p className="text-7xl font-black tracking-tight text-gray-200">404</p>
            <h1 className="mt-3 text-2xl font-black text-gray-900">Page not found</h1>
            <p className="mt-2 text-gray-500">The page you are looking for does not exist or has moved.</p>
            <Link
                to="/events"
                className="mt-6 inline-block rounded-xl bg-gray-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-black"
            >
                Browse events
            </Link>
        </div>
    );
};

const App = () => {
    const { loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-gray-900" />
                    <p className="mt-4 text-sm font-semibold text-gray-500">Loading Eventora...</p>
                </div>
            </div>
        );
    }

    return (
        <Router>
            <ScrollToTop />
            <div className="flex min-h-screen flex-col bg-gray-50">
                <Navbar />
                <main className="mx-auto w-full max-w-[1440px] flex-grow px-4 py-8 sm:px-6 lg:px-8">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/events" element={<Events />} />
                        <Route path="/events/:id" element={<EventDetail />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route
                            path="/dashboard"
                            element={(
                                <RequireAuth>
                                    <Dashboard />
                                </RequireAuth>
                            )}
                        />
                        <Route
                            path="/admin"
                            element={(
                                <RequireAuth adminOnly>
                                    <AdminDashboard />
                                </RequireAuth>
                            )}
                        />
                        <Route
                            path="/admin/events"
                            element={(
                                <RequireAuth adminOnly>
                                    <ManageEvents />
                                </RequireAuth>
                            )}
                        />
                        <Route
                            path="/admin/bookings"
                            element={(
                                <RequireAuth adminOnly>
                                    <ManageBookings />
                                </RequireAuth>
                            )}
                        />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </main>
            </div>
        </Router>
    );
};

export default App;
