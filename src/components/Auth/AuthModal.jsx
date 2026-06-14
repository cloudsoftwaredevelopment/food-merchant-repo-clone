import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, Loader } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import ForgotPasswordForm from './ForgotPasswordForm';

const API_URL = '/api';

const AuthModal = ({ onClose }) => {
    const { login, getRememberedCredentials } = useAuth();
    const navigate = useNavigate();
    const [view, setView] = useState('login'); // 'login' | 'forgot'
    const [loginStep, setLoginStep] = useState(1); // 1 = search, 2 = credentials
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [stayLoggedIn, setStayLoggedIn] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    useEffect(() => {
        const remembered = getRememberedCredentials();
        if (remembered.email) {
            setFormData(prev => ({ ...prev, email: remembered.email }));
            setRememberMe(remembered.rememberMe);
        }
    }, []);

    const handleChange = (e) => {
        let { name, value } = e.target;
        if (name === 'email' && !value.includes('@')) {
            value = value.replace(/^0+/, '').replace(/\D/g, '');
        }
        setFormData({ ...formData, [name]: value });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (loginStep === 1) {
            try {
                const res = await fetch(`${API_URL}/auth/check-user`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ identifier: formData.email })
                });
                const data = await res.json();

                if (data.success && data.data.exists) {
                    setLoginStep(2);
                } else {
                    setError('Customer not found. Please sign up to start ordering.');
                    setTimeout(() => {
                        onClose();
                        navigate('/register');
                    }, 1500);
                }
            } catch {
                setError('Connection failed. Please try again.');
            } finally {
                setLoading(false);
            }
            return;
        }

        const res = await login(formData.email, formData.password, null, rememberMe, stayLoggedIn);

        if (res.success) {
            onClose();
        } else {
            const errMsg = res.error || 'Login failed';
            if (errMsg.includes('KYC') || errMsg.includes('identity') || errMsg.includes('verification')) {
                setError('Your identity verification is pending or incomplete. Please complete KYC first.');
            } else {
                setError(errMsg);
            }
        }
        setLoading(false);
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-sm p-6 relative animate-in zoom-in duration-200 shadow-2xl">

                {view === 'forgot' && (
                    <button
                        onClick={() => setView('login')}
                        className="absolute left-4 top-4 text-gray-400 hover:text-gray-600"
                    >
                        <ChevronLeft size={24} />
                    </button>
                )}

                <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
                    <X size={20} />
                </button>

                <h2 className="text-2xl font-black text-gray-800 mb-1 text-center mt-6 tracking-tight">
                    {view === 'login' ? 'Welcome Back' : 'Reset Password'}
                </h2>
                <p className="text-sm text-gray-500 text-center mb-6">
                    {view === 'login' ? 'Login to your account to continue' : 'Enter your email to receive a reset link'}
                </p>

                {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm mb-4 text-center border border-red-100">{error}</div>}

                {view === 'login' && (
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-4">
                            <input
                                name="email"
                                type="text"
                                placeholder="Email or Mobile Number"
                                value={formData.email}
                                onChange={handleChange}
                                className={`w-full p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none transition-colors text-gray-800 ${loginStep === 2 ? 'opacity-50 pointer-events-none' : ''}`}
                                required
                            />

                            {loginStep === 2 && (
                                <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                                    <input
                                        name="password"
                                        type="password"
                                        placeholder="Password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none transition-colors text-gray-800"
                                        required
                                    />
                                </div>
                            )}
                        </div>

                        {loginStep === 2 && (
                            <div className="text-right -mt-2">
                                <button
                                    type="button"
                                    onClick={() => setView('forgot')}
                                    className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                                >
                                    Forgot password?
                                </button>
                            </div>
                        )}

                        {loginStep === 2 && (
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                        className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                                    />
                                    <span className="text-sm text-gray-600">Remember me</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={stayLoggedIn}
                                        onChange={(e) => setStayLoggedIn(e.target.checked)}
                                        className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                                    />
                                    <span className="text-sm text-gray-600 font-bold">Stay logged in for 24 hours</span>
                                </label>
                            </div>
                        )}

                        <button type="submit" disabled={loading} className={`w-full bg-orange-600 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-orange-200 hover:bg-orange-700 transition flex justify-center active:scale-[0.98] ${loginStep === 1 ? 'bg-gray-800 shadow-gray-200 hover:bg-black' : ''}`}>
                            {loading ? <Loader className="animate-spin" size={20} /> : (loginStep === 1 ? 'Continue' : 'Login')}
                        </button>

                        {loginStep === 2 && (
                            <button
                                type="button"
                                onClick={() => setLoginStep(1)}
                                className="w-full text-xs text-center text-gray-400 hover:text-gray-600 font-bold"
                            >
                                Change Email / Mobile
                            </button>
                        )}

                        <div className="text-center mt-4">
                            <span className="text-sm text-gray-500">Don't have an account? </span>
                            <button
                                type="button"
                                onClick={() => { onClose(); navigate('/register'); }}
                                className="text-orange-600 font-bold text-sm hover:underline"
                            >
                                Register Now
                            </button>
                        </div>
                    </form>
                )}

                {view === 'forgot' && (
                    <ForgotPasswordForm onBack={() => { setView('login'); setLoginStep(1); }} />
                )}

            </div>
        </div>
    );
};

export default AuthModal;
