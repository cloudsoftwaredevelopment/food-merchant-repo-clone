import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, Loader } from 'lucide-react';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const redirectTimer = useRef(null);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('No reset token found in the URL. Please request a new password reset link.');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setStatus('error');
      setMessage('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setStatus('error');
      setMessage('Password must be at least 8 characters.');
      return;
    }

    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || data.message || 'Something went wrong.');
        return;
      }
      setStatus('success');
      redirectTimer.current = setTimeout(() => navigate('/login'), 3000);
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-100 p-8 space-y-6">
        <div className="text-center">
          <img src="/logo.png" alt="Hungr" className="h-20 w-20 rounded-full object-contain border border-gray-100 p-2 shadow-sm mx-auto" />
          <h1 className="mt-4 text-xl font-black text-gray-800">Set a New Password</h1>
          <p className="text-sm text-gray-400 mt-1 uppercase tracking-wider font-bold">Password Reset</p>
        </div>

        {status === 'success' ? (
          <div className="bg-green-50 border border-green-100 text-green-700 p-4 rounded-xl text-sm text-center">
            Password updated! Redirecting to login…
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {status === 'error' && (
              <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm text-center font-medium">
                {message}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase ml-1 tracking-wide">New Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-orange-500 transition-colors" size={20} />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 pl-12 pr-12
                             text-gray-800 focus:bg-white focus:border-orange-500 focus:ring-4
                             focus:ring-orange-500/10 focus:outline-none transition-all
                             placeholder:text-gray-400 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase ml-1 tracking-wide">Confirm Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-orange-500 transition-colors" size={20} />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat your new password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 pl-12 pr-4
                             text-gray-800 focus:bg-white focus:border-orange-500 focus:ring-4
                             focus:ring-orange-500/10 focus:outline-none transition-all
                             placeholder:text-gray-400 font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={status === 'loading' || !token}
              className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-60
                         text-white font-bold rounded-2xl py-4 shadow-lg shadow-orange-200
                         flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              {status === 'loading' ? (
                <><Loader size={18} className="animate-spin" /> Updating…</>
              ) : (
                'Update Password'
              )}
            </button>
          </form>
        )}

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-sm text-gray-400 hover:text-orange-600 transition-colors font-medium"
          >
            Back to login
          </button>
        </div>
      </div>
    </div>
  );
}
