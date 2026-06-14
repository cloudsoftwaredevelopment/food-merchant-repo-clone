import { useState } from 'react';
import { ArrowLeft, Mail, Loader } from 'lucide-react';

export default function ForgotPasswordForm({ onBack }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || data.message || 'Something went wrong.');
        return;
      }
      setStatus('success');
      setMessage(data.data?.message || 'If that email is registered, a reset link has been sent.');
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
      >
        <ArrowLeft size={16} /> Back to login
      </button>

      <div>
        <h2 className="text-xl font-bold text-gray-900">Forgot your password?</h2>
        <p className="text-sm text-gray-500 mt-1">
          Enter your email and we'll send a reset link valid for 30 minutes.
        </p>
      </div>

      {status === 'success' ? (
        <div className="bg-green-50 border border-green-100 text-green-700 p-4 rounded-xl text-sm">
          {message}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {status === 'error' && (
            <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm">
              {message}
            </div>
          )}
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your registered email address"
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 pl-12 pr-4
                         text-gray-800 focus:bg-white focus:border-orange-500 focus:ring-4
                         focus:ring-orange-500/10 focus:outline-none transition-all
                         placeholder:text-gray-400 font-medium"
            />
          </div>
          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-60
                       text-white font-bold rounded-2xl py-3.5 transition-colors
                       flex items-center justify-center gap-2"
          >
            {status === 'loading' ? (
              <><Loader size={18} className="animate-spin" /> Sending…</>
            ) : (
              'Send Reset Link'
            )}
          </button>
        </form>
      )}
    </div>
  );
}
