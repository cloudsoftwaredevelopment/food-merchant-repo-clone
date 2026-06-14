import React, { useState, useEffect } from 'react';
import { X, Tag, Loader } from 'lucide-react';

const API_URL = '/api';

const VoucherBrowser = ({ entityType, entityId, onApply, onClose }) => {
    const [vouchers, setVouchers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        let url = `${API_URL}/vouchers/available`;
        if (entityType && entityId) url += `?entity_type=${entityType}&entity_id=${entityId}`;

        fetch(url, { headers: token ? { 'Authorization': `Bearer ${token}` } : {} })
            .then(r => r.json())
            .then(data => { if (data.success) setVouchers(data.data || []); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [entityType, entityId]);

    const describeDiscount = (v) => {
        if (v.discount_type === 'percentage') {
            let s = `${v.discount_value}% off`;
            if (v.max_discount_amount) s += ` (up to ₱${parseFloat(v.max_discount_amount).toFixed(0)})`;
            return s;
        }
        if (v.discount_type === 'fixed') return `₱${parseFloat(v.discount_value).toFixed(0)} off`;
        return 'Free delivery';
    };

    const usesLeft = (v) => {
        if (v.usage_limit === null) return null;
        return Math.max(0, v.usage_limit - (v.total_used || 0));
    };

    return (
        <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-t-[3rem] w-full max-w-md shadow-2xl overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600">
                            <Tag size={18} />
                        </div>
                        <h3 className="font-black text-gray-900 tracking-tight">Available Vouchers</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="overflow-y-auto max-h-[60vh] px-5 py-4 pb-10 space-y-3">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader size={28} className="animate-spin text-orange-500" />
                        </div>
                    ) : vouchers.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="w-14 h-14 bg-slate-100 rounded-[1.5rem] flex items-center justify-center mx-auto mb-4">
                                <Tag size={24} className="text-slate-300" />
                            </div>
                            <p className="text-sm font-bold text-slate-400">No vouchers available right now</p>
                        </div>
                    ) : vouchers.map(v => (
                        <div key={v.id} className="bg-slate-50 p-4 rounded-[1.5rem] border border-slate-100">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                    <p className="font-black text-gray-900 text-sm tracking-tight truncate">{v.name}</p>
                                    <p className="text-orange-600 font-black text-lg mt-0.5">{describeDiscount(v)}</p>
                                    {v.description && (
                                        <p className="text-[11px] text-slate-500 font-medium mt-1 line-clamp-2">{v.description}</p>
                                    )}
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {parseFloat(v.min_order_amount) > 0 && (
                                            <span className="text-[10px] font-black text-slate-400 bg-white px-2 py-1 rounded-lg border border-slate-100">
                                                Min ₱{parseFloat(v.min_order_amount).toFixed(0)}
                                            </span>
                                        )}
                                        {v.valid_until && (
                                            <span className="text-[10px] font-black text-slate-400 bg-white px-2 py-1 rounded-lg border border-slate-100">
                                                Until {new Date(v.valid_until).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                                            </span>
                                        )}
                                        {usesLeft(v) !== null && (
                                            <span className="text-[10px] font-black text-slate-400 bg-white px-2 py-1 rounded-lg border border-slate-100">
                                                {usesLeft(v)} left
                                            </span>
                                        )}
                                    </div>
                                </div>
                                {v.code ? (
                                    <button
                                        type="button"
                                        onClick={() => onApply(v.code)}
                                        className="shrink-0 px-5 py-2.5 hero-gradient text-white font-black text-xs rounded-[1rem] shadow-lg shadow-orange-600/20 active:scale-95 transition-all"
                                    >
                                        Apply
                                    </button>
                                ) : (
                                    <span className="shrink-0 text-[10px] font-black text-slate-400 text-right leading-tight max-w-[60px]">
                                        Use your unique code
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default VoucherBrowser;
