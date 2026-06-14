import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Loader, ArrowRight, CheckSquare, Square, Eye, EyeOff } from 'lucide-react';
import ForgotPasswordForm from './ForgotPasswordForm';
import { useAuth } from '../../contexts/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [view, setView] = useState('login');

  // Restore remembered credentials on mount
  useEffect(() => {
    const saved = localStorage.getItem('rememberMe') === 'true';
    if (saved) {
      const savedIdentifier = localStorage.getItem('rememberedEmail') || '';
      setIdentifier(savedIdentifier);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await login(identifier, password, null, rememberMe, true);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.error || 'Login failed');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (view === 'forgot') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
          <ForgotPasswordForm onBack={() => setView('login')} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-gray-100">

        {/* Header */}
        <div className="text-center mb-6 flex flex-col items-center">
          <div className="flex items-center justify-center">
            <img
              src="/logo.png"
              alt="Hungr Official Logo"
              className="h-32 w-32 rounded-full object-contain border border-gray-100 p-2 shadow-sm"
            />
          </div>
          <h2 className="text-xl font-black text-gray-800 mt-4">Welcome Back</h2>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Secure Login</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm mb-6 text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-400 uppercase ml-1 tracking-wide">Email or Mobile Number</label>
            <div className="relative group">
              <User className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-orange-500 transition-colors" size={20} />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 pl-12 pr-4 text-gray-800 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 focus:outline-none transition-all placeholder:text-gray-400 font-medium"
                placeholder="name@example.com / 09..."
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-400 uppercase ml-1 tracking-wide">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-orange-500 transition-colors" size={20} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 pl-12 pr-12 text-gray-800 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 focus:outline-none transition-all placeholder:text-gray-400 font-medium"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Forgot password link */}
          <div className="text-right -mt-2">
            <button
              type="button"
              onClick={() => setView('forgot')}
              className="text-sm text-orange-600 hover:text-orange-700 font-medium transition-colors"
            >
              Forgot password?
            </button>
          </div>

          {/* Remember Me checkbox */}
          <div
            className="flex items-center gap-2 cursor-pointer select-none"
            onClick={() => setRememberMe(!rememberMe)}
          >
            {rememberMe ? (
              <CheckSquare size={20} className="text-orange-500 flex-shrink-0" />
            ) : (
              <Square size={20} className="text-gray-300 flex-shrink-0" />
            )}
            <span className="text-xs font-medium text-gray-500">Remember me</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-orange-200 flex items-center justify-center gap-2 transition-all mt-4 active:scale-[0.98]"
          >
            {loading ? <Loader className="animate-spin" /> : <>Login <ArrowRight size={20} /></>}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-gray-400 text-sm">
            Don't have an account? <span onClick={() => navigate('/register')} className="text-orange-600 font-bold cursor-pointer hover:underline">Register</span>
          </p>
        </div>
      </div>
    </div>
  );
}
