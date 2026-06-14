import React, { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ChevronLeft, Trash2, ShoppingBag, Banknote, Wallet, Coins, Loader, CheckCircle, Clock, MapPin, Tag, X } from 'lucide-react';
import VoucherBrowser from './VoucherBrowser';
import GPSMismatchModal from '../UI/GPSMismatchModal';
import { haversineDistance } from '../../utils/geo';

const API_URL = '/api';

const CartView = ({ cart, setCart, setView }) => {
    const { logout } = useAuth();
    const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash', 'wallet', 'coins'
    const [balances, setBalances] = useState({ wallet: 0, coins: 0 });
    const [instructions, setInstructions] = useState('');
    const [substitutionPreference, setSubstitutionPreference] = useState('call'); // 'cancel', 'call'
    const [loading, setLoading] = useState(false);
    const [fetchingBalances, setFetchingBalances] = useState(true);

    const [deliveryFee, setDeliveryFee] = useState(0); // fee resolved from backend API
    const [distanceKm, setDistanceKm] = useState(0);
    const [fetchingDeliveryFee, setFetchingDeliveryFee] = useState(false);
    const [showDistanceModal, setShowDistanceModal] = useState(false);
    const [showGPSModal, setShowGPSModal] = useState(false);
    const [gpsMismatchKm, setGpsMismatchKm] = useState(0);
    const [showNoAddressModal, setShowNoAddressModal] = useState(false);

    const [appliedVoucher, setAppliedVoucher] = useState(null);
    const [voucherInput, setVoucherInput] = useState('');
    const [voucherLoading, setVoucherLoading] = useState(false);
    const [voucherError, setVoucherError] = useState(null);
    const [showVoucherBrowser, setShowVoucherBrowser] = useState(false);

    // Vendor-specific fee state
    const [vendorDeliveryFee, setVendorDeliveryFee] = useState(0);
    const [vendorDistanceKm, setVendorDistanceKm] = useState(0);
    const [fetchingVendorFee, setFetchingVendorFee] = useState(false);

    const DISTANCE_THRESHOLD_KM = 5;
    // 15 min estimated prep + travel time at 20 km/h (same speed assumption as rider ETA)
    const estimatedMins = 15 + Math.ceil(distanceKm * 3);

    // Calculate Total
    const validCartItems = useMemo(() => {
        return Array.isArray(cart) ? cart.filter(item => item && typeof item === 'object') : [];
    }, [cart]);

    const isVendorOrder = validCartItems.some(item => !!item.vendorId);
    const vendorId = isVendorOrder ? validCartItems[0]?.vendorId : null;
    const vendorName = isVendorOrder ? validCartItems[0]?.vendorName : null;
    const isStoreOrder = !isVendorOrder && validCartItems.some(item => item.storeId);
    const storeId = isStoreOrder ? validCartItems[0]?.storeId : null;
    const restaurantId = !isVendorOrder && !isStoreOrder && validCartItems.length > 0 ? (validCartItems[0].restaurantId ?? null) : null;

    // Fetch Dynamic Delivery Fee based on Haversine distance
    useEffect(() => {
        const fetchDeliveryFee = async () => {
            if (!restaurantId && !storeId) return;
            setFetchingDeliveryFee(true);
            try {
                const token = localStorage.getItem('accessToken');
                if (!token) return;

                const merchantType = isStoreOrder ? 'store' : 'restaurant';
                const merchantId = isStoreOrder ? storeId : restaurantId;

                const res = await fetch(`${API_URL}/orders/delivery-fee?merchant_type=${merchantType}&merchant_id=${merchantId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();

                if (data.success) {
                    setDeliveryFee(parseFloat(data.data.deliveryFee) || 0);
                    setDistanceKm(parseFloat(data.data.distanceKm) || 0);
                }
            } catch (err) {
                console.error("Failed to fetch delivery fee", err);
            } finally {
                setFetchingDeliveryFee(false);
            }
        };
        fetchDeliveryFee();
    }, [restaurantId, storeId, isStoreOrder]);

    // Fetch vendor delivery fee for vendor orders
    useEffect(() => {
        if (!isVendorOrder || !vendorId) return;
        const token = localStorage.getItem('accessToken');
        if (!token) return;
        setFetchingVendorFee(true);
        fetch(`/api/vendors/${vendorId}/delivery-fee`, {
            headers: { 'Authorization': `Bearer ${token}` },
        })
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    setVendorDeliveryFee(parseFloat(data.data.deliveryFee) || 0);
                    setVendorDistanceKm(parseFloat(data.data.distanceKm) || 0);
                }
            })
            .catch(() => {})
            .finally(() => setFetchingVendorFee(false));
    }, [isVendorOrder, vendorId]);

    const subtotal = validCartItems.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * (parseInt(item.quantity) || 1)), 0);

    const effectiveDeliveryFee = isVendorOrder
        ? (fetchingVendorFee ? 0 : vendorDeliveryFee)
        : (fetchingDeliveryFee ? 0 : deliveryFee);

    const total = subtotal + effectiveDeliveryFee;

    const entityType = isVendorOrder ? 'vendor' : isStoreOrder ? 'store' : 'restaurant';
    const entityId = isVendorOrder ? vendorId : isStoreOrder ? storeId : restaurantId;
    const voucherDiscount = appliedVoucher ? Math.min(appliedVoucher.discountAmount, total) : 0;
    const effectiveTotal = Math.max(0, total - voucherDiscount);

    // Fetch Balances on Mount
    useEffect(() => {
        const fetchBalances = async () => {
            try {
                const token = localStorage.getItem('accessToken');
                const headers = { 'Authorization': `Bearer ${token}` };

                // Parallel fetch for speed
                const [walletRes, coinsRes] = await Promise.all([
                    fetch(`${API_URL}/wallet`, { headers }),
                    fetch(`${API_URL}/coins`, { headers })
                ]);

                const walletData = await walletRes.json();
                const coinsData = await coinsRes.json();

                setBalances({
                    wallet: walletData.success ? parseFloat(walletData.data.balance) : 0,
                    coins: coinsData.success ? parseFloat(coinsData.data.balance) : 0
                });
            } catch (e) {
                console.error("Failed to fetch balances", e);
            } finally {
                setFetchingBalances(false);
            }
        };
        fetchBalances();
    }, []);

    const removeItem = (index) => {
        const newCart = [...cart];
        newCart.splice(index, 1);
        setCart(newCart);
    };

    const submitOrder = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('accessToken');
            const isStoreOrder = validCartItems.some(item => item.storeId);
            const storeId = isStoreOrder ? validCartItems[0].storeId : null;
            const restaurantId = !isStoreOrder && validCartItems.length > 0 ? (validCartItems[0].restaurantId ?? null) : null;

            const bodyObj = {
                restaurantId,
                storeId,
                orderType: isStoreOrder ? 'store' : 'food',
                items: validCartItems.map(item => ({
                    ...item,
                    quantity: parseInt(item.quantity) || 1,
                    price: parseFloat(item.price) || 0
                })),
                total,
                paymentMethod,
                instructions,
                substitutionPreference,
                voucherCode: appliedVoucher?.code ?? null,
            };

            const response = await fetch(`${API_URL}/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(bodyObj)
            });

            const data = await response.json();

            if (data.success) {
                alert(`Order Placed Successfully via ${paymentMethod.toUpperCase()}!`);
                setCart([]);
                setView('transactions');
            } else {
                if (data.code === 'AUTH_ERROR') {
                    logout();
                    alert('Your session has expired. Please log in again.');
                    setView('login');
                    return;
                }
                if (data.code === 'NO_DELIVERY_ADDRESS') {
                    alert('No delivery address found.\n\nPlease go to Profile → Addresses and add a default delivery address before placing an order.');
                    setView('profile');
                    return;
                }
                let msg = data.error;
                if (data.code === 'VALIDATION_ERROR' && Array.isArray(data.data)) {
                    msg += ":\n" + data.data.map(d => `- ${d.field}: ${d.message}`).join("\n");
                }
                alert("Order Failed: " + msg);
            }
        } catch (e) {
            console.error("Checkout failed:", e);
            let errorMessage = e.message;
            if (e instanceof DOMException) {
                errorMessage = `Browser Error: ${e.message}`;
            } else if (e instanceof TypeError && e.message === 'Failed to fetch') {
                errorMessage = "Network error or invalid headers. Check your connection.";
            }
            alert(`Checkout Error: ${errorMessage}`);
        } finally {
            setLoading(false);
        }
    };

    const submitVendorOrder = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('accessToken');
            const userData = JSON.parse(localStorage.getItem('user') || '{}');
            const delivery_address = userData.address;

            if (!delivery_address) {
                alert('No delivery address found.\n\nPlease go to Profile → Addresses and add a default delivery address before placing an order.');
                setView('profile');
                return;
            }

            const items = validCartItems.map(item => ({
                product_id: item.id,
                quantity: parseInt(item.quantity) || 1,
                ...(item.isSoldByWeight && item.weight_grams ? { weight_grams: item.weight_grams } : {}),
            }));

            const res = await fetch(`/api/vendors/${vendorId}/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    items,
                    delivery_address,
                    notes: instructions.trim() || undefined,
                    voucher_code: appliedVoucher?.code ?? null,
                }),
            });
            const data = await res.json();

            if (data.success) {
                alert('Order placed! The vendor will confirm shortly.');
                setCart([]);
                setView('transactions');
            } else {
                if (data.code === 'AUTH_ERROR') {
                    logout();
                    alert('Your session has expired. Please log in again.');
                    setView('login');
                    return;
                }
                alert(data.message || 'Failed to place order');
            }
        } catch (e) {
            console.error('Vendor checkout failed:', e);
            alert('Connection error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const applyVoucher = async (overrideCode) => {
        const code = ((overrideCode || voucherInput) + '').trim().toUpperCase();
        if (!code) return;
        setVoucherLoading(true);
        setVoucherError(null);
        try {
            const token = localStorage.getItem('accessToken');
            const res = await fetch(`${API_URL}/vouchers/validate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ code, orderSubtotal: subtotal, entityType, entityId, deliveryFee: effectiveDeliveryFee }),
            });
            const data = await res.json();
            if (data.success) {
                setAppliedVoucher({ code, ...data.data });
                setVoucherInput('');
            } else {
                setVoucherError(data.error || data.message || 'Invalid voucher code');
            }
        } catch {
            setVoucherError('Failed to validate voucher. Please try again.');
        } finally {
            setVoucherLoading(false);
        }
    };

    const removeVoucher = () => {
        setAppliedVoucher(null);
        setVoucherInput('');
        setVoucherError(null);
    };

    // Returns current GPS position or null if unavailable/denied/timed-out
    const getGPSPosition = () => new Promise((resolve) => {
        if (!('geolocation' in navigator)) { resolve(null); return; }
        const timer = setTimeout(() => resolve(null), 5000);
        navigator.geolocation.getCurrentPosition(
            (pos) => { clearTimeout(timer); resolve(pos); },
            () => { clearTimeout(timer); resolve(null); },
            { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 }
        );
    });

    const handleCheckout = async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
            setView('login');
            return;
        }

        // Pre-flight: verify delivery address with coordinates is set
        const addressUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (!addressUser.address || !addressUser.latitude || !addressUser.longitude) {
            setShowNoAddressModal(true);
            return;
        }

        // Vendor orders use saved profile address — skip GPS/distance checks
        if (isVendorOrder) {
            submitVendorOrder();
            return;
        }

        // GPS mismatch check — compare saved address coords to current GPS
        try {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            if (u.latitude && u.longitude) {
                const pos = await getGPSPosition();
                if (pos && pos.coords.accuracy <= 200) {
                    const dist = haversineDistance(
                        parseFloat(u.latitude), parseFloat(u.longitude),
                        pos.coords.latitude, pos.coords.longitude
                    );
                    if (dist >= 0.5) {
                        setGpsMismatchKm(dist);
                        setShowGPSModal(true);
                        return;
                    }
                }
            }
        } catch { /* GPS errors are non-fatal — continue to checkout */ }

        if (distanceKm > DISTANCE_THRESHOLD_KM) {
            setShowDistanceModal(true);
            return;
        }
        submitOrder();
    };

    const proceedAfterGPSCheck = () => {
        setShowGPSModal(false);
        if (distanceKm > DISTANCE_THRESHOLD_KM) {
            setShowDistanceModal(true);
            return;
        }
        submitOrder();
    };

    return (
        <>
        <div className="pb-32 bg-slate-50 min-h-screen">
            {/* Header */}
            <div className="flex items-center gap-4 p-5 bg-white/80 backdrop-blur-xl sticky top-0 z-50 border-b border-slate-100 shadow-sm">
                <button
                    onClick={() => setView('home')}
                    className="p-3 bg-slate-100 rounded-2xl text-slate-600 hover:bg-slate-200 transition-all active:scale-95"
                >
                    <ChevronLeft size={24} strokeWidth={3} />
                </button>
                <div>
                    <h2 className="text-xl font-black text-gray-900 tracking-tight">Your Basket</h2>
                    <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{validCartItems.length} Items</p>
                        {isVendorOrder && vendorName && (
                            <span className="text-[9px] font-black text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full uppercase tracking-widest">
                                Vendor · {vendorName}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="px-5 mt-6">

                {validCartItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center">
                        <div className="w-32 h-32 bg-orange-50 rounded-[3rem] flex items-center justify-center mb-6 shadow-inner border border-orange-100/50">
                            <ShoppingBag size={56} className="text-orange-400 opacity-80" />
                        </div>
                        <h3 className="font-black text-gray-900 text-2xl tracking-tight">Empty Basket</h3>
                        <p className="text-slate-500 font-medium mt-3 max-w-[240px] leading-relaxed">
                            Your basket is hungry! Add some delicious treats to get started.
                        </p>
                        <button
                            onClick={() => setView('home')}
                            className="mt-10 hero-gradient text-white font-black py-4 px-12 rounded-[2rem] shadow-xl shadow-orange-600/20 active:scale-95 transition-all"
                        >
                            Browse Restaurants
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Items List */}
                        <div className="space-y-4 mb-8">
                            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">Order Items</h3>
                            {validCartItems.map((item, index) => (
                                <div key={index} className="bg-white p-4 rounded-[2rem] shadow-sm border border-slate-50 flex items-center gap-4 group">
                                    <div className="w-20 h-20 bg-slate-100 rounded-2xl overflow-hidden shrink-0 shadow-inner">
                                        {item.image_url ? (
                                            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-slate-300">NO IMAGE</div>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-extrabold text-gray-900 text-[15px] line-clamp-1 tracking-tight mb-1">{item.name || 'Unknown Item'}</h3>
                                        <div className="flex items-center gap-2">
                                            <span className="font-black text-orange-600">₱{parseFloat(item.price || 0).toFixed(2)}</span>
                                            {item.isSoldByWeight && item.weight_grams ? (
                                                <span className="text-[10px] text-violet-400 font-bold">⚖️ {item.weight_grams >= 1000 ? `${item.weight_grams/1000} kg` : `${item.weight_grams}g`}</span>
                                            ) : (
                                                <span className="text-[10px] text-slate-300 font-bold">• Qty: {item.quantity || 1}</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => removeItem(index)}
                                        className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all active:scale-90"
                                    >
                                        <Trash2 size={20} strokeWidth={2.5} />
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Vendor delivery address info */}
                        {isVendorOrder && (() => {
                            const u = JSON.parse(localStorage.getItem('user') || '{}');
                            return u.address ? (
                                <div className="bg-violet-50 p-4 rounded-[1.5rem] border border-violet-100 mb-2 flex items-start gap-3">
                                    <MapPin size={16} className="text-violet-500 mt-0.5 shrink-0" />
                                    <div>
                                        <p className="text-[10px] font-black text-violet-500 uppercase tracking-widest mb-0.5">Delivering to</p>
                                        <p className="text-sm font-bold text-gray-800">{u.address}</p>
                                    </div>
                                </div>
                            ) : null;
                        })()}

                        {/* Payment Options */}
                        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-50 mb-8">
                            <h3 className="font-black text-gray-900 mb-5 tracking-tight flex items-center gap-2">
                                <div className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                                    <Banknote size={18} />
                                </div>
                                Payment Method
                            </h3>
                            <div className="space-y-3">

                                {/* Cash */}
                                <button
                                    onClick={() => setPaymentMethod('cash')}
                                    className={`w-full flex items-center justify-between p-4 rounded-[1.5rem] border-2 transition-all duration-300 active:scale-[0.98] ${paymentMethod === 'cash' ? 'border-orange-600 bg-orange-50/30' : 'border-slate-50 bg-slate-50/50 hover:bg-slate-100'}`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`p-3 rounded-2xl transition-colors ${paymentMethod === 'cash' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' : 'bg-white text-slate-400 shadow-sm'}`}>
                                            <Banknote size={20} />
                                        </div>
                                        <span className={`font-black text-sm tracking-tight ${paymentMethod === 'cash' ? 'text-gray-900' : 'text-slate-500'}`}>Cash on Delivery</span>
                                    </div>
                                    {paymentMethod === 'cash' && <div className="w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center shadow-lg shadow-orange-600/20"><CheckCircle size={14} className="text-white" strokeWidth={4} /></div>}
                                </button>

                                {/* Wallet — hidden for vendor orders */}
                                {!isVendorOrder && (
                                    <button
                                        onClick={() => balances.wallet >= effectiveTotal && setPaymentMethod('wallet')}
                                        disabled={balances.wallet < effectiveTotal}
                                        className={`w-full flex items-center justify-between p-4 rounded-[1.5rem] border-2 transition-all duration-300 active:scale-[0.98] ${paymentMethod === 'wallet' ? 'border-orange-600 bg-orange-50/30' : 'border-slate-50 bg-slate-50/50 hover:bg-slate-100'} ${balances.wallet < effectiveTotal ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-2xl transition-colors ${paymentMethod === 'wallet' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' : 'bg-white text-slate-400 shadow-sm'}`}>
                                                <Wallet size={20} />
                                            </div>
                                            <div className="text-left">
                                                <span className={`font-black text-sm tracking-tight block ${paymentMethod === 'wallet' ? 'text-gray-900' : 'text-slate-500'}`}>Hungr Wallet</span>
                                                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Balance: ₱{balances.wallet.toFixed(2)}</span>
                                            </div>
                                        </div>
                                        {paymentMethod === 'wallet' && <div className="w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center shadow-lg shadow-orange-600/20"><CheckCircle size={14} className="text-white" strokeWidth={4} /></div>}
                                    </button>
                                )}

                                {/* Coins — hidden for vendor orders */}
                                {!isVendorOrder && (
                                    <button
                                        onClick={() => balances.coins >= effectiveTotal && setPaymentMethod('coins')}
                                        disabled={balances.coins < effectiveTotal}
                                        className={`w-full flex items-center justify-between p-4 rounded-[1.5rem] border-2 transition-all duration-300 active:scale-[0.98] ${paymentMethod === 'coins' ? 'border-orange-600 bg-orange-50/30' : 'border-slate-50 bg-slate-50/50 hover:bg-slate-100'} ${balances.coins < effectiveTotal ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-2xl transition-colors ${paymentMethod === 'coins' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' : 'bg-white text-slate-400 shadow-sm'}`}>
                                                <Coins size={20} />
                                            </div>
                                            <div className="text-left">
                                                <span className={`font-black text-sm tracking-tight block ${paymentMethod === 'coins' ? 'text-gray-900' : 'text-slate-500'}`}>Hungr Coins</span>
                                                <span className="text-[10px] font-black text-yellow-600 uppercase tracking-widest">Balance: {balances.coins}</span>
                                            </div>
                                        </div>
                                        {paymentMethod === 'coins' && <div className="w-6 h-6 bg-orange-600 rounded-full flex items-center justify-center shadow-lg shadow-orange-600/20"><CheckCircle size={14} className="text-white" strokeWidth={4} /></div>}
                                    </button>
                                )}

                            </div>
                        </div>

                        {/* Voucher / Discount Code */}
                        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-50 mb-8">
                            <h3 className="font-black text-gray-900 mb-4 tracking-tight flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600">
                                        <Tag size={18} />
                                    </div>
                                    Voucher Code
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowVoucherBrowser(true)}
                                    className="text-[11px] font-black text-orange-600 uppercase tracking-widest"
                                >
                                    Browse
                                </button>
                            </h3>
                            {appliedVoucher ? (
                                <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-[1.5rem] border-2 border-emerald-200">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-emerald-100 rounded-xl flex items-center justify-center">
                                            <CheckCircle size={16} className="text-emerald-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-emerald-800">{appliedVoucher.code}</p>
                                            <p className="text-[11px] font-bold text-emerald-600">-₱{appliedVoucher.discountAmount.toFixed(2)} off</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={removeVoucher}
                                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="flex gap-3">
                                        <input
                                            type="text"
                                            value={voucherInput}
                                            onChange={e => { setVoucherInput(e.target.value.toUpperCase()); setVoucherError(null); }}
                                            onKeyDown={e => e.key === 'Enter' && applyVoucher()}
                                            placeholder="Enter voucher code"
                                            className="flex-1 p-4 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 text-sm font-bold text-gray-900 placeholder:text-slate-300 focus:outline-none focus:border-orange-400 transition-all uppercase"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => applyVoucher()}
                                            disabled={voucherLoading || !voucherInput.trim()}
                                            className="px-6 py-4 rounded-[1.5rem] hero-gradient text-white font-black text-sm shadow-lg shadow-orange-600/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                                        >
                                            {voucherLoading ? <Loader size={16} className="animate-spin" /> : 'Apply'}
                                        </button>
                                    </div>
                                    {voucherError && (
                                        <p className="text-xs font-bold text-red-500 mt-2 ml-1">{voucherError}</p>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Bill Summary */}
                        <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-2xl mb-8 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-600/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                            <h3 className="font-black mb-5 tracking-widest text-[10px] uppercase text-slate-400">Payment Summary</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center text-sm font-bold opacity-80">
                                    <span className="text-slate-400">Items Subtotal</span>
                                    <span className="text-white">₱{subtotal.toFixed(2)}</span>
                                </div>
                                {isVendorOrder ? (
                                    <div className="flex justify-between items-center text-sm font-bold opacity-80">
                                        <div className="flex flex-col">
                                            <span className="text-slate-400">Delivery Fee (Rider)</span>
                                            {vendorDistanceKm > 0 && (
                                                <span className="text-[10px] text-slate-500">
                                                    {vendorDistanceKm <= 4.0
                                                        ? `Within 4.0 km (₱70 base)`
                                                        : `₱70 (4km) + ${(vendorDistanceKm - 4).toFixed(2)} km × ₱20`}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-emerald-400">
                                            {fetchingVendorFee ? '...' : `₱${effectiveDeliveryFee.toFixed(2)}`}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex justify-between items-center text-sm font-bold opacity-80">
                                        <div className="flex flex-col">
                                            <span className="text-slate-400">Delivery Fee (Rider)</span>
                                            {distanceKm > 0 && (
                                                <span className="text-[10px] text-slate-500">
                                                    {distanceKm <= 2.0
                                                        ? 'Within 2.0 km (₱60 base)'
                                                        : `₱60 (2km) + ${(distanceKm - 2).toFixed(2)} km × ₱20`}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-emerald-400">
                                            {fetchingDeliveryFee ? '...' : `₱${effectiveDeliveryFee.toFixed(2)}`}
                                        </span>
                                    </div>
                                )}
                                {voucherDiscount > 0 && (
                                    <div className="flex justify-between items-center text-sm font-bold">
                                        <span className="text-emerald-400">Voucher Discount</span>
                                        <span className="text-emerald-400">-₱{voucherDiscount.toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="h-px bg-white/10 my-4 shadow-sm"></div>
                                <div className="flex justify-between items-center">
                                    <span className="text-lg font-black tracking-tight">Total Amount</span>
                                    <div className="text-right">
                                        <span className="text-2xl font-black text-orange-500">₱{effectiveTotal.toFixed(2)}</span>
                                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Tax Included</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Special Instructions */}
                        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-50 mb-8">
                            <h3 className="font-black text-gray-900 mb-4 tracking-tight flex items-center gap-2">
                                <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                    <ShoppingBag size={18} />
                                </div>
                                Notes for Merchant
                            </h3>
                            <textarea
                                value={instructions}
                                onChange={(e) => setInstructions(e.target.value)}
                                placeholder='e.g. "No onions please", "I have a peanut allergy"'
                                className="w-full p-5 rounded-2xl border-none bg-slate-50 text-[13px] font-semibold text-slate-700 focus:ring-4 focus:ring-orange-600/10 transition-all min-h-[120px] resize-none shadow-inner"
                            />

                            <div className="mt-6">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Substitution Preference</p>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => setSubstitutionPreference('cancel')}
                                        className={`p-3 rounded-2xl border-2 text-xs font-black transition-all active:scale-95 ${substitutionPreference === 'cancel' ? 'border-orange-600 bg-orange-50 text-orange-600 shadow-lg shadow-orange-600/10' : 'border-slate-50 bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                                    >
                                        Cancel Order
                                    </button>
                                    <button
                                        onClick={() => setSubstitutionPreference('call')}
                                        className={`p-3 rounded-2xl border-2 text-xs font-black transition-all active:scale-95 ${substitutionPreference === 'call' ? 'border-orange-600 bg-orange-50 text-orange-600 shadow-lg shadow-orange-600/10' : 'border-slate-50 bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                                    >
                                        Call for Updates
                                    </button>
                                </div>
                            </div>
                        </div>

                        <button
                            className={`w-full hero-gradient text-white font-black py-5 rounded-[2.5rem] shadow-2xl shadow-orange-600/30 active:scale-[0.98] transition-all flex items-center justify-center gap-4 mb-20 disabled:grayscale disabled:opacity-50`}
                            onClick={handleCheckout}
                            disabled={loading}
                        >
                            {loading ? (
                                <span className="flex items-center gap-3"><Loader className="animate-spin" size={24} strokeWidth={3} /> PROCESSING ORDER...</span>
                            ) : !localStorage.getItem('accessToken') ? (
                                <span className="text-lg tracking-tight">LOGIN TO PLACE ORDER</span>
                            ) : (
                                <>
                                    <span className="text-lg tracking-tight">PLACE ORDER</span>
                                    <div className="w-px h-6 bg-white/30 hidden sm:block"></div>
                                    <span className="text-lg tabular-nums">₱{effectiveTotal.toFixed(2)}</span>
                                </>
                            )}
                        </button>
                    </>
                )}
            </div>
        </div>

        {/* No Address Modal */}
        {showNoAddressModal && (
            <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm">
                <div className="bg-white rounded-t-[3rem] px-8 pt-8 pb-28 w-full max-w-md shadow-2xl">
                    <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-7" />
                    <div className="w-16 h-16 bg-orange-50 rounded-[2rem] flex items-center justify-center mx-auto mb-5 shadow-inner">
                        <MapPin size={30} className="text-orange-500" strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-black text-center text-gray-900 mb-3 tracking-tight">No Delivery Address</h3>
                    <p className="text-sm text-slate-500 text-center mb-8 leading-relaxed">
                        Please set your delivery address and pin your location on the map so we can calculate the delivery fee and ensure accurate delivery.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setShowNoAddressModal(false)}
                            className="py-4 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 text-slate-600 font-black text-sm active:scale-95 transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => { setShowNoAddressModal(false); setView('address-editor'); }}
                            className="py-4 rounded-[1.5rem] hero-gradient text-white font-black text-sm shadow-lg shadow-orange-600/20 active:scale-95 transition-all"
                        >
                            Set Address
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* GPS Mismatch Modal */}
        {showGPSModal && (() => {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            return (
                <GPSMismatchModal
                    savedAddress={u.address || ''}
                    distanceKm={gpsMismatchKm}
                    onProceed={proceedAfterGPSCheck}
                    onUpdateAddress={() => { setShowGPSModal(false); setView('profile'); }}
                    updateLabel="Update Address in Profile"
                    onClose={() => setShowGPSModal(false)}
                />
            );
        })()}

        {/* Distance Warning Modal */}
        {showDistanceModal && (
            <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm">
                <div className="bg-white rounded-t-[3rem] px-8 pt-8 pb-28 w-full max-w-md shadow-2xl animate-slide-up">
                    <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-7" />
                    <div className="w-16 h-16 bg-orange-50 rounded-[2rem] flex items-center justify-center mx-auto mb-5 shadow-inner">
                        <Clock size={30} className="text-orange-500" strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-black text-center text-gray-900 mb-3 tracking-tight">Longer Delivery Expected</h3>
                    <p className="text-sm text-slate-500 text-center mb-2 leading-relaxed">
                        This restaurant is{' '}
                        <span className="font-black text-gray-900">{distanceKm.toFixed(1)} km</span> away.
                    </p>
                    <p className="text-sm text-slate-500 text-center mb-8 leading-relaxed">
                        Estimated delivery time is around{' '}
                        <span className="font-black text-orange-600">{estimatedMins} minutes</span>.
                        Are you willing to wait?
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setShowDistanceModal(false)}
                            className="py-4 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 text-slate-600 font-black text-sm active:scale-95 transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => { setShowDistanceModal(false); submitOrder(); }}
                            className="py-4 rounded-[1.5rem] hero-gradient text-white font-black text-sm shadow-lg shadow-orange-600/20 active:scale-95 transition-all"
                        >
                            Yes, I'll Wait
                        </button>
                    </div>
                </div>
            </div>
        )}
        {showVoucherBrowser && (
            <VoucherBrowser
                entityType={entityType}
                entityId={entityId}
                onApply={(code) => {
                    setShowVoucherBrowser(false);
                    applyVoucher(code);
                }}
                onClose={() => setShowVoucherBrowser(false)}
            />
        )}
        </>
    );
};

export default CartView;
