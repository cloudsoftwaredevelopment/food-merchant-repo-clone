import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Star, Clock, MapPin, ShoppingBag, Plus, Share2, Lock } from 'lucide-react';
import Barcode from 'react-barcode';
import ProductDetailModal from '../Product/ProductDetailModal';
import { useAuth } from '../../contexts/AuthContext';
import { haversineDistance } from '../../utils/geo';

export default function RestaurantView({ addToCart }) {
    const [selectedProduct, setSelectedProduct] = useState(null);
    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { isAuthenticated, token } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState('All');
    const [loyaltyInfo, setLoyaltyInfo] = useState(null);

    useEffect(() => {
        fetchMenu();
    }, [id]);

    useEffect(() => {
        if (!isAuthenticated || !token || !id) return;
        fetch(`/api/loyalty/my-points?restaurant_id=${id}`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(r => r.json())
            .then(d => { if (d.success && d.data?.enrolled) setLoyaltyInfo(d.data); })
            .catch(() => {});
    }, [id, isAuthenticated, token]);

    // Auto-open item modal when arriving via a share deep-link (?openItem=)
    useEffect(() => {
        if (!data) return;
        const openItemId = parseInt(searchParams.get('openItem'));
        if (!openItemId) return;
        const allItems = Object.values(data.menu || {}).flat();
        const found = allItems.find(i => i.id === openItemId);
        if (found) setSelectedProduct(found);
    }, [data, searchParams]);

    // Register as watcher if restaurant is closed
    useEffect(() => {
        const registerWatch = async () => {
            if (!data) return;
            const isClosed = data.restaurant.is_available === 0 || data.restaurant.is_available === false;
            const token = localStorage.getItem('token');

            if (isClosed && token) {
                try {
                    await fetch(`/api/restaurants/${id}/watch`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        }
                    });
                    console.log('[Watch] Registered interest in closed restaurant:', data.restaurant.name);
                } catch (err) {
                    console.error('Failed to register watch:', err);
                }
            }
        };
        registerWatch();
    }, [data, id]);

    const fetchMenu = async () => {
        try {
            setLoading(true);
            const res = await fetch(`/api/restaurants/${id}/menu`);
            const result = await res.json();
            if (result.success) {
                setData(result.data);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = (item, event) => {
        if (addToCart && data) {
            const cartItem = {
                ...item,
                restaurantId: data.restaurant.id,
                restaurantName: data.restaurant.name
            };
            addToCart(cartItem);
        }
    };

    const handleShareMerchant = async () => {
        const shareUrl = `https://hungr.food/restaurant/${id}`;
        const shareText = `Order from ${data?.restaurant?.name} on Hungr! 🍔 ${data?.restaurant?.cuisine_type || ''} • ⭐ ${parseFloat(data?.restaurant?.rating || 0).toFixed(1)}`;

        if (navigator.share) {
            try {
                await navigator.share({ title: `${data?.restaurant?.name} — Hungr`, text: shareText, url: shareUrl });
            } catch (err) {
                if (err.name !== 'AbortError') copyToClipboard(shareUrl);
            }
        } else {
            copyToClipboard(shareUrl);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            alert('Link copied to clipboard!');
        }).catch(() => {
            alert('Failed to copy link');
        });
    };

    if (loading) return <div className="p-10 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div></div>;
    if (!data) return <div className="p-10 text-center text-gray-500">Restaurant not found</div>;

    const { restaurant, menu } = data;
    const isClosed = restaurant.is_available === 0 || restaurant.is_available === false;
    const categories = ['All', ...new Set(menu.map(item => item.category))];

    const distanceLabel = (() => {
        try {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            if (!u.latitude || !u.longitude) return null;
            if (!restaurant.latitude || !restaurant.longitude) return null;
            const d = haversineDistance(parseFloat(u.latitude), parseFloat(u.longitude), parseFloat(restaurant.latitude), parseFloat(restaurant.longitude));
            return `${Math.round(d * 100) / 100} km Away`;
        } catch { return null; }
    })();

    const filteredMenu = activeCategory === 'All'
        ? menu
        : menu.filter(item => item.category === activeCategory);

    return (
        <div className="min-h-screen bg-gray-50 pb-20">



            {/* HEADER IMAGE */}
            <div className="relative h-64 bg-slate-200 overflow-hidden">
                <img
                    src={restaurant.image_url}
                    className="w-full h-full object-cover transition-transform duration-1000 scale-105"
                    alt={restaurant.name}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60"></div>

                <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center z-20">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-3 bg-black/30 backdrop-blur-xl rounded-2xl text-white hover:bg-black/50 transition-all active:scale-90 border border-white/20 shadow-lg"
                    >
                        <ChevronLeft size={24} />
                    </button>
                    <button
                        onClick={handleShareMerchant}
                        className="p-3 bg-black/30 backdrop-blur-xl rounded-2xl text-white hover:bg-black/50 transition-all active:scale-90 border border-white/20 shadow-lg"
                    >
                        <Share2 size={20} />
                    </button>
                </div>

                {/* CLOSED Overlay */}
                {isClosed && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center">
                        <div className="bg-red-600/90 text-white text-xl font-black px-8 py-3 rounded-2xl shadow-2xl border border-red-500 animate-in zoom-in duration-300">
                            CURRENTLY CLOSED
                        </div>
                        <p className="text-white/80 text-sm mt-3 font-medium max-w-xs">This merchant is not accepting orders at the moment. Try again later!</p>
                    </div>
                )}
            </div>

            {/* RESTAURANT INFO CARD */}
            <div className="px-5 -mt-12 relative z-20">
                <div className="bg-white rounded-[2.5rem] p-6 shadow-2xl shadow-slate-200/60 border border-slate-50">
                    <div className="flex justify-between items-start gap-4">
                        <div className="flex-1">
                            <h1 className="text-3xl font-black text-gray-900 tracking-tight leading-tight mb-2">{restaurant.name}</h1>
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                                <span className="bg-slate-100 px-2 py-1 rounded-lg">{restaurant.cuisine_type}</span>
                                <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                {distanceLabel && (
                                    <div className="flex items-center gap-1 text-orange-600 bg-orange-50 px-2 py-1 rounded-lg border border-orange-100">
                                        <MapPin size={12} /> {distanceLabel}
                                    </div>
                                )}
                                {loyaltyInfo && (
                                    <div className="flex items-center gap-1 px-2 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-semibold text-amber-700">
                                        <Star size={12} className="fill-amber-400 text-amber-400" />
                                        <span>{loyaltyInfo.points_balance} pts</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        {!isClosed && (
                            <button
                                type="button"
                                onClick={() => navigate(`/merchants/food/${restaurant.id}/reviews`, { state: { merchantName: restaurant.name } })}
                                className="bg-emerald-500 text-white p-3 rounded-2xl shadow-lg border border-emerald-400 text-center min-w-[60px] transition-all hover:bg-emerald-600 active:scale-95"
                            >
                                <div className="flex items-center justify-center gap-1 font-black text-lg">
                                    <Star size={16} fill="white" /> {parseFloat(restaurant.rating || 0).toFixed(1)}
                                </div>
                                <div className="text-[10px] font-bold opacity-80 uppercase tracking-tighter">{restaurant.review_count || 0} Reviews</div>
                            </button>
                        )}
                    </div>
                    {loyaltyInfo?.card_barcode && (
                        <div className="mt-3 pt-3 border-t border-amber-100">
                            <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-2 text-center">
                                Loyalty Member Card
                            </p>
                            <div className="flex justify-center">
                                <Barcode
                                    value={loyaltyInfo.card_barcode}
                                    format="CODE128"
                                    width={1.5}
                                    height={50}
                                    fontSize={11}
                                    margin={0}
                                    background="transparent"
                                />
                            </div>
                            <p className="text-[10px] text-center text-amber-700 font-medium mt-1">
                                {loyaltyInfo.points_balance} pts · Show to cashier to earn points
                            </p>
                        </div>
                    )}

                </div>
            </div>

            {/* MENU — login gate for guests */}
            {!isAuthenticated ? (
                <div className="mx-5 mt-6 rounded-3xl border-2 border-dashed border-orange-200 bg-orange-50 p-8 text-center">
                    <div className="w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock size={24} className="text-orange-600" />
                    </div>
                    <h2 className="text-lg font-black text-gray-900 mb-1">Menu is members-only</h2>
                    <p className="text-sm text-gray-500 mb-6">Create a free account to browse the menu and place orders from {restaurant.name}.</p>
                    <button
                        onClick={() => navigate('/login')}
                        className="bg-orange-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-orange-600/20 active:scale-95 transition-transform"
                    >
                        Login / Register
                    </button>
                </div>
            ) : (
                <>
                    {/* MENU CATEGORIES */}
                    <div className="sticky top-0 bg-white/90 backdrop-blur-xl z-50 border-b border-slate-100 py-3 mt-4">
                        <div className="flex gap-3 overflow-x-auto no-scrollbar px-5">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setActiveCategory(cat)}
                                    className={`px-5 py-2 rounded-2xl text-[13px] font-black whitespace-nowrap transition-all duration-300 border shadow-sm active:scale-95 ${activeCategory === cat
                                        ? 'bg-orange-600 text-white border-orange-500 shadow-orange-600/20'
                                        : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* MENU LIST */}
                    <div className="p-5 space-y-6">
                        {filteredMenu.map(item => (
                            <div
                                key={item.id}
                                onClick={() => setSelectedProduct(item)}
                                className="bg-white rounded-[2rem] shadow-sm border border-slate-50 flex gap-4 p-4 relative overflow-hidden active:bg-slate-50 transition-colors cursor-pointer"
                            >
                                <div className="w-28 h-28 bg-slate-100 rounded-[1.5rem] overflow-hidden shrink-0 relative shadow-inner">
                                    {item.promotional_price && parseFloat(item.promotional_price) > 0 && (
                                        <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-lg shadow-lg z-10 border border-red-500">
                                            PROMO
                                        </div>
                                    )}
                                    <img src={item.image_url ? `${item.image_url}?v=2` : "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZWRlZGVkIi8+PC9zdmc+"} className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" alt={item.name} />
                                </div>
                                <div className="flex-1 flex flex-col justify-between py-1">
                                    <div>
                                        <h3 className="font-extrabold text-gray-900 text-[15px] leading-snug line-clamp-2 mb-1 tracking-tight">{item.name}</h3>
                                        <p className="text-[11px] text-slate-500 font-medium line-clamp-2 leading-relaxed tracking-tight">{item.description?.replace(/\*\*/g, '').replace(/\*/g, '').replace(/^[\u2022\-] /gm, '')}</p>
                                    </div>
                                    <div className="flex justify-between items-center mt-3">
                                        <div className="flex flex-col">
                                            {item.promotional_price && parseFloat(item.promotional_price) > 0 ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-orange-600 text-lg">₱{parseFloat(item.promotional_price).toFixed(2)}</span>
                                                    <span className="text-[10px] text-slate-400 line-through font-bold">₱{parseFloat(item.price).toFixed(2)}</span>
                                                </div>
                                            ) : (
                                                <span className="font-black text-gray-900 text-lg">₱{parseFloat(item.price).toFixed(2)}</span>
                                            )}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                !isClosed && handleAdd(item, e);
                                            }}
                                            disabled={isClosed}
                                            className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all shadow-lg active:scale-90 ${isClosed
                                                ? 'bg-slate-100 text-slate-300 shadow-none'
                                                : 'bg-orange-600 text-white shadow-orange-600/20 hover:shadow-orange-600/40 hover:scale-105'}`}
                                        >
                                            <Plus size={20} strokeWidth={3} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* Product Detail Modal */}
            <ProductDetailModal
                isOpen={!!selectedProduct}
                onClose={() => setSelectedProduct(null)}
                product={selectedProduct}
                productType="menu_item"
                onAddToCart={(item) => {
                    handleAdd(item);
                    setSelectedProduct(null);
                }}
                isClosed={isClosed}
            />



        </div>
    );
}

