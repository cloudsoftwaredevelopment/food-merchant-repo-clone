import React from 'react';
import { MapPin, Navigation } from 'lucide-react';

/**
 * GPSMismatchModal — Bottom sheet shown when current GPS position differs
 * significantly from the user's saved delivery address.
 *
 * Props:
 *   savedAddress    — text of the saved delivery address (string)
 *   distanceKm      — distance between saved coords and current GPS (number)
 *   onProceed       — user wants to continue with saved address
 *   onUpdateAddress — user wants to update / navigate to profile
 *   updateLabel     — label for the update button (e.g. "Use Current Location" or "Update Address")
 *   onClose         — dismiss (treated as proceed)
 */
export default function GPSMismatchModal({ savedAddress, distanceKm, onProceed, onUpdateAddress, updateLabel, onClose }) {
    const distanceText = distanceKm >= 1
        ? `${distanceKm.toFixed(1)} km`
        : `${Math.round(distanceKm * 1000)} m`;

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-t-[2.5rem] p-6 w-full max-w-md shadow-2xl">
                {/* Handle */}
                <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-5" />

                {/* Icon */}
                <div className="w-14 h-14 bg-amber-50 rounded-[1.5rem] flex items-center justify-center mx-auto mb-4 shadow-inner">
                    <Navigation size={26} className="text-amber-500" strokeWidth={2.5} />
                </div>

                <h3 className="text-lg font-black text-center text-gray-900 mb-2 tracking-tight">
                    Different Location Detected
                </h3>

                <p className="text-sm text-slate-500 text-center leading-relaxed mb-1">
                    You appear to be <span className="font-black text-gray-900">{distanceText} away</span> from your saved delivery address.
                </p>

                {savedAddress && (
                    <div className="flex items-start gap-2 bg-gray-50 rounded-xl px-4 py-3 my-4">
                        <MapPin size={14} className="text-orange-500 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-gray-700 font-medium leading-snug">{savedAddress}</p>
                    </div>
                )}

                <p className="text-xs text-slate-400 text-center mb-6 leading-relaxed">
                    Make sure your order is delivered to the right place.
                </p>

                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={onProceed}
                        className="w-full py-4 rounded-[1.5rem] bg-orange-500 text-white font-black text-sm shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all"
                    >
                        Deliver to Saved Address
                    </button>
                    <button
                        type="button"
                        onClick={onUpdateAddress}
                        className="w-full py-4 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 text-slate-700 font-black text-sm active:scale-[0.98] transition-all"
                    >
                        {updateLabel || 'Update My Address'}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-2 text-slate-400 text-xs font-bold active:scale-[0.98] transition-all"
                    >
                        Dismiss
                    </button>
                </div>
            </div>
        </div>
    );
}
