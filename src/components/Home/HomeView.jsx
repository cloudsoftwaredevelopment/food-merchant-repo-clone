import { useState, useEffect, useMemo } from 'react';
import { Loader, Clock, Star, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import socket from '../../config/socket';
import ActiveOrderCard from './ActiveOrderCard';

import { useAuth } from '../../contexts/AuthContext';

const CATEGORIES = [
  { label: 'Kaon', emoji: '🍔', bg: 'bg-red-500/10', borderColor: 'border-red-500/20' },
  { label: 'Vendors', emoji: '🧺', bg: 'bg-violet-500/10', borderColor: 'border-violet-500/20' },
  { label: 'Tiange', emoji: '🏪', bg: 'bg-green-500/10', borderColor: 'border-green-500/20' },
  { label: 'Dine-In', emoji: '🍽️', bg: 'bg-orange-500/10', borderColor: 'border-orange-500/20' },
];

const HUB_CATEGORY = { label: 'Hub', emoji: '🍱', bg: 'bg-orange-500/10', borderColor: 'border-orange-500/20' };

const BANNER_GRADIENTS = [
  'from-orange-600 to-red-600',
  'from-green-600 to-teal-600',
  'from-purple-600 to-pink-600',
  'from-blue-600 to-indigo-600',
  'from-rose-600 to-orange-600',
];

const HomeView = ({ user, restaurants, loading, setView, setActiveRestaurant }) => {
  const navigate = useNavigate();
  const { isAuthenticated, openLoginModal } = useAuth();
  const [activeOrder, setActiveOrder] = useState(null);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [hubZones, setHubZones] = useState([]);

  // Default banners (fallback when no premium restaurants)
  const defaultBanners = [
    {
      id: 1,
      title: 'Get 50% OFF',
      subtitle: 'on Bistro Group!',
      description: 'Valid until Dec 31 • Min. spend ₱500',
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=800',
      gradient: 'from-orange-600 to-red-600',
      cta: 'Order Now'
    },
    {
      id: 2,
      title: 'Free Coins',
      subtitle: 'on your first order!',
      description: 'New users only • No min. spend',
      image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=800',
      gradient: 'from-green-600 to-teal-600',
      cta: 'Claim Now'
    },
    {
      id: 3,
      title: '₱100 Cashback',
      subtitle: 'when you pay with Maya',
      description: 'Valid until Dec 25 • Limited slots',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=800',
      gradient: 'from-purple-600 to-pink-600',
      cta: 'Learn More'
    }
  ];

  // Load all active hub zones with distance info
  useEffect(() => {
    const loadHubZones = async () => {
      try {
        const u = JSON.parse(localStorage.getItem('user') || '{}');
        const params = u.latitude && u.longitude
          ? `?lat=${parseFloat(u.latitude)}&lng=${parseFloat(u.longitude)}`
          : '';
        const res = await fetch(`/api/hub/zones${params}`);
        const data = await res.json();
        if (data.success && data.data.length > 0) setHubZones(data.data);
      } catch {}
    };
    loadHubZones();
  }, []);


  // Fetch active order and listen for updates
  useEffect(() => {
    const fetchActiveOrder = async () => {
      if (!user?.id) return;
      try {
        const token = localStorage.getItem('accessToken');
        const response = await fetch('/api/orders/active', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        if (data.success) {
          setActiveOrder(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch active order:', err);
      }
    };

    fetchActiveOrder();

    if (user?.id) {
      const eventName = `user_${user.id}_order_update`;
      console.log(`[HomeView] Listening for ${eventName}`);

      socket.on(eventName, (data) => {
        console.log('[HomeView] Order update received:', data);
        if (['delivered', 'cancelled', 'completed'].includes(data.status)) {
          setActiveOrder(null);
        } else {
          setActiveOrder(prev => prev ? { ...prev, status: data.status } : null);
          // If no active order but we got an update, we might need to re-fetch or just ignore 
          // usually it's better to re-fetch to get full details if prev was null
          if (!activeOrder) fetchActiveOrder();
        }
      });

      return () => socket.off(eventName);
    }
  }, [user?.id]);

  // Build banners from restaurants already on the home screen.
  // Premium restaurants go first; fall back to all restaurants; fall back to defaults.
  const banners = useMemo(() => {
    if (!restaurants || restaurants.length === 0) return defaultBanners;
    const pool = [...restaurants].sort((a, b) => (b.is_premium ? 1 : 0) - (a.is_premium ? 1 : 0));
    const mapped = pool.slice(0, 5).map((r, idx) => ({
      id:             r.id,
      restaurantId:   r.id,
      restaurantName: r.name,
      title:          r.name,
      description:    r.cuisine_type || 'Local Restaurant',
      image:          r.premium_banner_image || r.image_url || defaultBanners[idx % defaultBanners.length].image,
      logoUrl:        r.image_url || null,
      gradient:       BANNER_GRADIENTS[idx % BANNER_GRADIENTS.length],
      is_premium:     !!r.is_premium,
      cta:            'Order Now',
    }));
    return mapped.length > 0 ? mapped : defaultBanners;
  }, [restaurants]);

  // Auto-scroll banners every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const handleCategoryClick = (category) => {
    if (category === 'Dine-In') {
      // Dine-In not included in this build
      return;
    } else if (category === 'Tiange') {
      navigate('/stores');
    } else if (category === 'Kaon') {
      navigate('/food');
    } else if (category === 'Vendors') {
      navigate('/vendors');
    } else if (category === 'Hub') {
      document.getElementById('hub-zones-section')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  return (
    <div className="animate-in fade-in">
      {/* Active Order Progress */}
      {activeOrder && (
        <ActiveOrderCard
          order={activeOrder}
          onClick={() => navigate('/transactions')}
        />
      )}

      {/* Category Scroll Row */}
      <div className="flex gap-4 mb-8 mt-4 px-1 overflow-x-auto pt-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {[CATEGORIES[0], ...(hubZones.length > 0 ? [HUB_CATEGORY] : []), ...CATEGORIES.slice(1)].map((cat) => (
          <button
            key={cat.label}
            onClick={() => handleCategoryClick(cat.label)}
            className="flex flex-col items-center gap-2 group transition-all relative flex-shrink-0 active:scale-95"
          >
            <div className={`w-16 h-16 ${cat.bg} backdrop-blur-xl rounded-[2rem] flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.05)] group-hover:shadow-[0_8px_32px_rgba(0,0,0,0.1)] transition-all border ${cat.borderColor} relative overflow-hidden`}>
              {/* Subtle inner gloss effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent opacity-50"></div>
              <span className="text-3xl transform group-hover:scale-125 transition-all duration-300 drop-shadow-sm z-10">{cat.emoji}</span>
            </div>
            <span className="text-[12px] font-black text-gray-800 tracking-tight uppercase">{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Auto-Scrolling Banner Carousel */}
      <div className="mb-8 relative overflow-hidden rounded-2xl shadow-md">
        {/* Banner Container with slide animation */}
        <div
          className="flex transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${currentBanner * 100}%)` }}
        >
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="min-w-full relative cursor-pointer group h-[180px] overflow-hidden"
              onClick={() => {
                if (banner.restaurantId) {
                  navigate(`/restaurant/${banner.restaurantId}`);
                }
              }}
            >
              {/* Image Background */}
              <img
                src={banner.image}
                alt={banner.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
              />

              {/* Enhanced Gradient Overlay for readability while revealing brand */}
              <div className={`absolute inset-0 bg-gradient-to-r ${banner.gradient || BANNER_GRADIENTS[0]} opacity-90`}></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>

              <div className="relative h-full p-6 text-white flex items-center justify-between gap-4">
                <div className="flex-1 flex flex-col justify-center">
                  <div className="bg-white/20 backdrop-blur-md text-white text-[9px] font-black px-2.5 py-1 rounded-full w-fit mb-3 flex items-center gap-1 uppercase tracking-widest border border-white/20">
                    <TrendingUp size={10} /> {banner.is_premium ? 'Premium Partner' : 'Special Offer'}
                  </div>
                  <h3 className="text-2xl font-black leading-tight mb-1 drop-shadow-lg tracking-tight">
                    {banner.title}
                  </h3>
                  <p className="text-[11px] font-bold text-white/90 mb-4 line-clamp-1 drop-shadow-md">{banner.description}</p>
                  <button className="bg-white text-gray-900 text-[11px] font-black py-2 px-6 rounded-2xl w-fit hover:scale-105 transition-all shadow-xl active:scale-95">
                    {banner.cta || 'Order Now'}
                  </button>
                </div>

                {/* Optional floating logo for brand reinforcement - now with transparent bg for better integration */}
                {banner.is_premium && (
                  <div className="flex flex-col items-center gap-2 flex-shrink-0">
                    <div className="w-20 h-20 bg-white/15 backdrop-blur-md rounded-2xl overflow-hidden border-2 border-white/40 shadow-2xl transform group-hover:scale-105 transition-transform duration-500">
                      {banner.logoUrl ? (
                        <img
                          src={banner.logoUrl}
                          alt={banner.restaurantName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-4xl font-black text-white drop-shadow-lg leading-none">
                            {(banner.restaurantName || banner.title || '?')[0].toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full border border-white/30">
                      <span className="text-[9px] font-black text-white tracking-widest uppercase">★ Partner</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        <button
          onClick={() => setCurrentBanner((prev) => (prev - 1 + banners.length) % banners.length)}
          className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm p-1.5 rounded-full transition-all opacity-0 group-hover:opacity-100"
        >
          <ChevronLeft size={16} className="text-white" />
        </button>
        <button
          onClick={() => setCurrentBanner((prev) => (prev + 1) % banners.length)}
          className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm p-1.5 rounded-full transition-all opacity-0 group-hover:opacity-100"
        >
          <ChevronRight size={16} className="text-white" />
        </button>

        {/* Dot Indicators */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {banners.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentBanner(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentBanner
                ? 'bg-white w-6 shadow-sm'
                : 'bg-white/40 w-1.5 hover:bg-white/60'
                }`}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-extrabold text-xl text-gray-900 tracking-tight">Featured Restaurants</h2>
        <button onClick={() => navigate('/food')} className="text-orange-600 font-bold text-xs hover:underline">View All</button>
      </div>

      {/* Restaurant List */}
      <div className="grid grid-cols-2 gap-4 pb-24 px-1">
        {loading ? (
          <div className="col-span-2 flex justify-center py-12">
            <div className="relative">
              <div className="w-10 h-10 border-4 border-orange-100 rounded-full"></div>
              <div className="w-10 h-10 border-4 border-orange-600 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
            </div>
          </div>
        ) : (
          restaurants.map(r => (
            <div
              key={r.id}
              className="group bg-white rounded-[2rem] shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer border border-slate-100 active:scale-[0.98] flex flex-col"
              onClick={() => {
                if (setActiveRestaurant) setActiveRestaurant(r);
                navigate(`/restaurant/${r.id}`);
              }}
            >
              <div className="h-32 bg-gray-100 relative overflow-hidden">
                <img
                  src={r.image_url || "/api/placeholder/400/200"}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  alt={r.name}
                />
                <div className="absolute top-2.5 left-2.5">
                  <div className="bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-full text-[9px] font-black shadow-sm flex items-center gap-1 text-orange-600 border border-orange-100 uppercase tracking-tighter">
                    <Clock size={10} /> {r.delivery_time_min}m
                  </div>
                </div>
                <div className="absolute top-2.5 right-2.5">
                  <div className="bg-emerald-500 text-white px-2 py-0.5 rounded-full text-[9px] font-black shadow-lg flex items-center gap-0.5 border border-emerald-400">
                    <Star size={8} fill="white" /> {parseFloat(r.rating).toFixed(1)} <span className="opacity-70 font-bold ml-1">({r.review_count || 0})</span>
                  </div>
                </div>
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-black text-sm text-gray-900 line-clamp-1 leading-tight mb-1">{r.name}</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">{r.cuisine_type}</p>
                </div>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-50">
                  <span className="text-[9px] font-black text-emerald-600 uppercase tracking-tighter">Free Coins</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Hub Zones Section */}
      {hubZones.length > 0 && (
        <div id="hub-zones-section" className="mt-8 mb-8">
          <h2 className="text-sm font-black text-gray-800 uppercase tracking-wider mb-3 px-1">🍱 Hungr Food Hubs</h2>
          <div className="grid grid-cols-2 gap-4">
            {hubZones.map(zone => {
              const tier = zone.distance_tier;
              const badgeCls = tier === 'near'
                ? 'bg-green-100 text-green-700 border-green-200'
                : tier === 'mid'
                  ? 'bg-amber-100 text-amber-700 border-amber-200'
                  : tier === 'far'
                    ? 'bg-red-100 text-red-700 border-red-200'
                    : 'bg-gray-100 text-gray-500 border-gray-200';
              return (
                <div
                  key={zone.id}
                  className="group bg-white rounded-[2rem] shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer border border-slate-100 active:scale-[0.98] flex flex-col"
                  onClick={() => navigate(`/hub?zone_id=${zone.id}`)}
                >
                  <div className="h-32 bg-gray-100 relative overflow-hidden">
                    {zone.card_image_url ? (
                      <img
                        src={zone.card_image_url}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        alt={zone.name}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-orange-50">
                        <span className="text-5xl">🍱</span>
                      </div>
                    )}
                    {zone.customer_distance_km !== null && (
                      <div className="absolute top-2.5 right-2.5">
                        <div className={`px-2 py-0.5 rounded-full text-[9px] font-black shadow-sm border ${badgeCls}`}>
                          {zone.customer_distance_km}km · ~{zone.estimated_delivery_min}m
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-black text-sm text-gray-900 line-clamp-1 leading-tight mb-1">{zone.name}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">Multi-merchant · Single rider</p>
                    </div>
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-50">
                      <span className="text-[9px] font-black text-orange-500 uppercase tracking-tighter">Hub Order</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {hubZones.some(z => z.distance_tier === 'unknown') && (
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="mt-2 w-full text-center text-[11px] text-orange-500 font-semibold py-1"
            >
              📍 Set your GPS location in Profile to see delivery distance →
            </button>
          )}
        </div>
      )}

    </div>
  );
};

export default HomeView;

