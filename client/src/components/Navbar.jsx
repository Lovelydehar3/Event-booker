import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { FaBars, FaSignOutAlt, FaTicketAlt, FaTimes } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition ${
        isActive ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    }`;

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname]);

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';

    return (
        <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur">
            <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <Link to="/" className="flex shrink-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-900 text-white shadow-sm">
                        <FaTicketAlt />
                    </span>
                    <span className="text-xl font-black tracking-tight text-gray-900">Eventora</span>
                </Link>

                <div className="hidden items-center gap-1 md:flex">
                    <NavLink to="/" end className={linkClass}>
                        Home
                    </NavLink>
                    <NavLink to="/events" className={linkClass}>
                        Events
                    </NavLink>
                    {user && (
                        <NavLink to={dashboardPath} className={linkClass}>
                            {user.role === 'admin' ? 'Admin' : 'Dashboard'}
                        </NavLink>
                    )}
                </div>

                <div className="hidden items-center gap-3 md:flex">
                    {user ? (
                        <>
                            <div className="text-right">
                                <p className="text-xs font-semibold text-gray-400">Signed in as</p>
                                <p className="max-w-[170px] truncate text-sm font-bold text-gray-900">{user.name}</p>
                            </div>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3.5 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-900 hover:text-white"
                            >
                                <FaSignOutAlt className="text-xs" />
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="rounded-lg px-3 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-100"
                            >
                                Log in
                            </Link>
                            <Link
                                to="/register"
                                className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-black"
                            >
                                Sign up
                            </Link>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setMenuOpen((current) => !current)}
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen}
                    className="rounded-lg p-2 text-xl text-gray-700 transition hover:bg-gray-100 md:hidden"
                >
                    {menuOpen ? <FaTimes /> : <FaBars />}
                </button>
            </nav>

            {menuOpen && (
                <div className="border-t border-gray-100 bg-white px-4 py-4 shadow-lg md:hidden">
                    <div className="flex flex-col gap-1">
                        <NavLink to="/" end className={linkClass}>
                            Home
                        </NavLink>
                        <NavLink to="/events" className={linkClass}>
                            Events
                        </NavLink>
                        {user && (
                            <NavLink to={dashboardPath} className={linkClass}>
                                {user.role === 'admin' ? 'Admin dashboard' : 'My dashboard'}
                            </NavLink>
                        )}
                    </div>

                    <div className="mt-4 border-t border-gray-100 pt-4">
                        {user ? (
                            <div className="flex items-center justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-gray-900">{user.name}</p>
                                    <p className="truncate text-xs text-gray-500">{user.email}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white"
                                >
                                    <FaSignOutAlt />
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3">
                                <Link
                                    to="/login"
                                    className="rounded-lg border border-gray-200 px-4 py-2.5 text-center text-sm font-bold text-gray-700"
                                >
                                    Log in
                                </Link>
                                <Link
                                    to="/register"
                                    className="rounded-lg bg-gray-900 px-4 py-2.5 text-center text-sm font-bold text-white"
                                >
                                    Sign up
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
};

export default Navbar;
