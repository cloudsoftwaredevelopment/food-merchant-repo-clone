import React from 'react';
import { MapPin, X } from 'lucide-react';

export default function AddressSetupPrompt({ onSetup, onDismiss }) {
    return (
        <div className="fixed inset-0 z-[9998] flex items-end justify-center bg-black/40 backdrop-blur-sm md:max-w-md md:left-auto md:right-auto">
            <div className="w-full bg-white rounded-t-[2.5rem] shadow-2xl p-6 pb-10 animate-in slide-in-from-bottom duration-400">
                <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-5" />
                <div className="flex justify-between items-start mb-4">
                    <div className="w-14 h-14 bg-orange-50 rounded-[1.2rem] flex items-center justify-center shadow-inner">
                        <MapPin size={28} className="text-orange-600" strokeWidth={2.5} />
                    </div>
                    <button
                        type="button"
                        onClick={onDismiss}
                        className="p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-400"
                    >
                        <X size={20} />
                    </button>
                </div>
                <h2 className="text-xl font-black text-gray-900 tracking-tight mb-1.5">
                    Set Your Delivery Address
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed mb-6">
                    Add your location so we can calculate delivery fees and make sure your orders arrive at the right place.
                </p>
                <button
                    type="button"
                    onClick={onSetup}
                    className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black py-4 rounded-[1.5rem] shadow-lg shadow-orange-500/30 active:scale-[0.98] transition-all text-sm uppercase tracking-widest mb-3"
                >
                    Set Up Now
                </button>
                <button
                    type="button"
                    onClick={onDismiss}
                    className="w-full text-slate-400 font-bold py-3 text-sm transition-colors hover:text-slate-600"
                >
                    Remind me later
                </button>
            </div>
        </div>
    );
}
