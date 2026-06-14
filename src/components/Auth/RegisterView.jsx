import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader, ArrowRight, User, Mail, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useToast } from '../UI/Toast';

export default function RegisterView() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    // Validate redirect is a same-origin relative path — prevents open-redirect attacks
    const _rawRedirect = searchParams.get('redirect');
    const _decoded = _rawRedirect ? (() => { try { return decodeURIComponent(_rawRedirect); } catch { return null; } })() : null;
    const redirectAfterAuth = _decoded && _decoded.startsWith('/') && !_decoded.startsWith('//') ? _decoded : null;
    const { showToast } = useToast();

    const [loading, setLoading] = useState(false);
    const [tosAccepted, setTosAccepted] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        phone: '',
        password: '',
    });

    const handleInputChange = (e) => {
        let { name, value } = e.target;
        if (name === 'phone') {
            value = value.replace(/^0+/, '').replace(/\D/g, '');
        }
        setFormData({ ...formData, [name]: value });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!tosAccepted) {
            showToast('Please accept the Privacy Policy and Terms of Service to continue.', 'error');
            return;
        }
        setLoading(true);
        try {
            const normalizedPhone = formData.phone.replace(/^0+/, '').replace(/\D/g, '');
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, phone: normalizedPhone }),
            });
            const data = await res.json();
            if (data.success) {
                showToast('Account created! Please log in to continue.', 'success');
                navigate(redirectAfterAuth || '/login');
            } else {
                showToast(data.error || 'Registration failed', 'error');
            }
        } catch (err) {
            console.error('[RegisterView]', err);
            showToast('Connection error', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen relative overflow-hidden flex flex-col font-sans">

            {/* ── Background ── */}
            <div className="absolute inset-0 bg-[#160600]" />

            {/* Warm radial orbs for depth */}
            <div className="absolute -top-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-orange-600/25 blur-[130px] pointer-events-none" />
            <div className="absolute top-1/3 -left-32 w-80 h-80 rounded-full bg-red-700/20 blur-[110px] pointer-events-none" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[22rem] h-56 rounded-full bg-amber-600/15 blur-[90px] pointer-events-none" />

            {/* Subtle top grain overlay */}
            <div className="absolute inset-0 opacity-[0.03] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJub2lzZSI+PGZlVHVyYnVsZW5jZSB0eXBlPSJmcmFjdGFsTm9pc2UiIGJhc2VGcmVxdWVuY3k9IjAuNjUiIG51bU9jdGF2ZXM9IjMiIHN0aXRjaFRpbGVzPSJzdGl0Y2giLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgb3BhY2l0eT0iMSIvPjwvc3ZnPg==')] pointer-events-none" />

            {/* ── Content ── */}
            <div className="relative z-10 flex flex-col min-h-screen text-white">

                {/* Top nav */}
                <div className="flex items-center justify-between px-4 pt-12 pb-2">
                    <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="p-2.5 bg-white/10 hover:bg-white/15 backdrop-blur-xl rounded-full border border-white/10 transition-all active:scale-90"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    {/* Step dot — single step now */}
                    <div className="flex items-center gap-1.5">
                        <div className="w-6 h-2 bg-orange-400 rounded-full" />
                    </div>

                    {/* Spacer to balance layout */}
                    <div className="w-10" />
                </div>

                {/* Scrollable content */}
                <div className="flex-1 flex flex-col px-5 pb-10 max-w-md mx-auto w-full overflow-y-auto no-scrollbar">

                    {/* ── Logo / Hero ── */}
                    <div className="mt-6 mb-7 text-center">
                        <div className="relative inline-flex items-center justify-center mb-5">
                            {/* Glow halo */}
                            <div className="absolute inset-0 rounded-[1.6rem] bg-orange-500/40 blur-2xl scale-150" />
                            <img
                                src="/logo.png"
                                alt="Hungr"
                                className="relative h-[4.5rem] w-[4.5rem] rounded-[1.4rem] border border-white/20 shadow-2xl"
                            />
                        </div>

                        <h1 className="text-[1.85rem] font-black tracking-tight leading-tight">
                            Create Account
                        </h1>
                        <p className="text-white/45 text-sm mt-1.5 leading-snug">
                            Join Hungr — food at your fingertips.
                        </p>
                    </div>

                    {/* ── Registration Form ── */}
                    <form onSubmit={handleRegister} className="flex flex-col gap-3">

                        {/* Glass card */}
                        <div className="bg-white/[0.07] backdrop-blur-3xl border border-white/[0.12] rounded-[1.75rem] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.45)]">

                            {/* Top specular line */}
                            <div className="h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

                            <div className="p-5 flex flex-col gap-3">

                                {/* Name field */}
                                <div className="group">
                                    <label className="text-white/35 text-[10px] font-black uppercase tracking-[0.12em] mb-1.5 block pl-1">
                                        Full Name
                                    </label>
                                    <div className="flex items-center bg-white/[0.08] group-focus-within:bg-white/[0.13] border border-white/[0.1] group-focus-within:border-white/30 rounded-2xl px-4 py-3.5 transition-all duration-200">
                                        <User className="text-white/35 mr-3 flex-shrink-0 group-focus-within:text-orange-300 transition-colors" size={16} />
                                        <input
                                            type="text"
                                            name="username"
                                            value={formData.username}
                                            onChange={handleInputChange}
                                            placeholder="Your full name"
                                            autoComplete="name"
                                            className="bg-transparent flex-1 outline-none text-white placeholder:text-white/25 font-medium text-sm"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Email field */}
                                <div className="group">
                                    <label className="text-white/35 text-[10px] font-black uppercase tracking-[0.12em] mb-1.5 block pl-1">
                                        Email Address
                                    </label>
                                    <div className="flex items-center bg-white/[0.08] group-focus-within:bg-white/[0.13] border border-white/[0.1] group-focus-within:border-white/30 rounded-2xl px-4 py-3.5 transition-all duration-200">
                                        <Mail className="text-white/35 mr-3 flex-shrink-0 group-focus-within:text-orange-300 transition-colors" size={16} />
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            placeholder="you@example.com"
                                            autoComplete="email"
                                            className="bg-transparent flex-1 outline-none text-white placeholder:text-white/25 font-medium text-sm"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Phone field */}
                                <div className="group">
                                    <label className="text-white/35 text-[10px] font-black uppercase tracking-[0.12em] mb-1.5 block pl-1">
                                        Mobile Number
                                    </label>
                                    <div className="flex items-center bg-white/[0.08] group-focus-within:bg-white/[0.13] border border-white/[0.1] group-focus-within:border-white/30 rounded-2xl px-4 py-3.5 transition-all duration-200">
                                        <div className="flex items-center gap-2 mr-3 pr-3 border-r border-white/15">
                                            <span className="text-base leading-none">🇵🇭</span>
                                            <span className="text-white/50 font-bold text-sm">+63</span>
                                        </div>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            placeholder="917 123 4567"
                                            autoComplete="tel"
                                            className="bg-transparent flex-1 outline-none text-white placeholder:text-white/25 font-semibold text-sm tracking-wide"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Password field */}
                                <div className="group">
                                    <label className="text-white/35 text-[10px] font-black uppercase tracking-[0.12em] mb-1.5 block pl-1">
                                        Password
                                    </label>
                                    <div className="flex items-center bg-white/[0.08] group-focus-within:bg-white/[0.13] border border-white/[0.1] group-focus-within:border-white/30 rounded-2xl px-4 py-3.5 transition-all duration-200">
                                        <Lock className="text-white/35 mr-3 flex-shrink-0 group-focus-within:text-orange-300 transition-colors" size={16} />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            placeholder="Create a strong password"
                                            autoComplete="new-password"
                                            className="bg-transparent flex-1 outline-none text-white placeholder:text-white/25 font-medium text-sm"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="ml-2 text-white/30 hover:text-white/60 transition-colors flex-shrink-0"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Thin divider */}
                                <div className="h-px bg-white/[0.07] -mx-1" />

                                {/* TOS checkbox */}
                                <label htmlFor="tos_accept" className="flex items-start gap-3 cursor-pointer select-none group/tos">
                                    <div className="relative mt-0.5 flex-shrink-0">
                                        <input
                                            type="checkbox"
                                            id="tos_accept"
                                            checked={tosAccepted}
                                            onChange={(e) => setTosAccepted(e.target.checked)}
                                            className="sr-only"
                                        />
                                        <div className={`w-5 h-5 rounded-md border transition-all duration-200 flex items-center justify-center ${
                                            tosAccepted
                                                ? 'bg-orange-500 border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.5)]'
                                                : 'bg-white/[0.07] border-white/20 group-hover/tos:border-white/35'
                                        }`}>
                                            {tosAccepted && <CheckCircle2 size={13} className="text-white" />}
                                        </div>
                                    </div>
                                    <span className="text-[11.5px] text-white/40 leading-relaxed">
                                        I agree to Hungr's{' '}
                                        <Link to="/privacy" className="text-orange-300/80 hover:text-orange-300 font-semibold underline underline-offset-2 transition-colors">
                                            Privacy Policy
                                        </Link>
                                        {' '}and{' '}
                                        <Link to="/privacy" className="text-orange-300/80 hover:text-orange-300 font-semibold underline underline-offset-2 transition-colors">
                                            Terms of Service
                                        </Link>.
                                    </span>
                                </label>
                            </div>

                            {/* Bottom specular */}
                            <div className="h-px bg-gradient-to-r from-transparent via-white/8 to-transparent" />
                        </div>

                        {/* CTA Button — outside glass card */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full relative overflow-hidden bg-gradient-to-r from-orange-500 to-rose-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black py-[1.1rem] rounded-2xl flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.98] shadow-[0_8px_28px_rgba(234,88,12,0.45)] hover:shadow-[0_12px_36px_rgba(234,88,12,0.55)] disabled:shadow-none"
                        >
                            {/* Button gloss */}
                            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent rounded-t-2xl pointer-events-none" />
                            {loading ? (
                                <Loader className="animate-spin" size={20} />
                            ) : (
                                <>
                                    <span className="text-[15px]">Create Account</span>
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>

                        {/* Sign in link */}
                        <p className="text-center text-white/30 text-sm mt-1">
                            Already have an account?{' '}
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="text-orange-300/80 hover:text-orange-300 font-bold transition-colors"
                            >
                                Sign in
                            </button>
                        </p>
                    </form>

                </div>
            </div>
        </div>
    );
}
