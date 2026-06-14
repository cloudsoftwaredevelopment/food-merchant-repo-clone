import React, { useState, useEffect } from 'react';
import { X, Heart, ThumbsUp, Share2, Star, ShoppingBag, ChevronRight, Loader, Check, Users } from 'lucide-react';

const API_URL = '/api';

// Converts plain-text markdown (typed by merchants) into safe HTML.
// Supports: **bold**, *italic*, bullet lines (• / - / *), paragraph breaks (blank line).
function renderDescription(raw) {
    if (!raw) return '';
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const inline = (s) => esc(s)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');
    return raw.split(/\n{2,}/).map(block => {
        const lines = block.split('\n');
        const nonEmpty = lines.filter(l => l.trim());
        const allBullets = nonEmpty.length > 0 && nonEmpty.every(l => /^[\u2022\-\*] /.test(l.trim()));
        if (allBullets) {
            const items = nonEmpty.map(l => `<li>${inline(l.trim().replace(/^[\u2022\-\*] /, ''))}</li>`).join('');
            return `<ul>${items}</ul>`;
        }
        return `<p>${lines.map(l => inline(l)).join('<br>')}</p>`;
    }).join('');
}

export default function ProductDetailModal({ isOpen, onClose, product, productType, onAddToCart, isClosed = false }) {
    const [loading, setLoading] = useState(true);
    const [details, setDetails] = useState(null);
    const [userLiked, setUserLiked] = useState(false);
    const [userFavorited, setUserFavorited] = useState(false);
    const [likeCount, setLikeCount] = useState(0);
    const [favoriteCount, setFavoriteCount] = useState(0);
    const [sharing, setSharing] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);
    const [showAllReviews, setShowAllReviews] = useState(false);
    const [addedToCart, setAddedToCart] = useState(false);

    useEffect(() => {
        if (isOpen && product?.id) {
            fetchProductDetails();
        }
    }, [isOpen, product?.id]);

    const fetchProductDetails = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('accessToken');
            const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

            const res = await fetch(`${API_URL}/products/${productType}/${product.id}`, { headers });
            const data = await res.json();

            if (data.success) {
                setDetails(data.data);
                setUserLiked(data.data.social.userLiked);
                setUserFavorited(data.data.social.userFavorited);
                setLikeCount(data.data.social.likeCount);
                setFavoriteCount(data.data.social.favoriteCount);
            }
        } catch (err) {
            console.error('Failed to fetch product details:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleLike = async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
            alert('Please log in to like products');
            return;
        }

        setActionLoading('like');
        try {
            const res = await fetch(`${API_URL}/products/${productType}/${product.id}/like`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setUserLiked(data.data.liked);
                setLikeCount(data.data.likeCount);
            }
        } catch (err) {
            console.error('Like failed:', err);
        } finally {
            setActionLoading(null);
        }
    };

    const handleFavorite = async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
            alert('Please log in to favorite products');
            return;
        }

        setActionLoading('favorite');
        try {
            const res = await fetch(`${API_URL}/products/${productType}/${product.id}/favorite`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setUserFavorited(data.data.favorited);
                setFavoriteCount(data.data.favoriteCount);
            }
        } catch (err) {
            console.error('Favorite failed:', err);
        } finally {
            setActionLoading(null);
        }
    };

    const handleShare = async () => {
        setSharing(true);
        const shareUrl = details?.shareLink || `https://hungr.food/products/${productType}/${product.id}`;
        const shareText = `Check out ${product.name} on Hungr!`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: product.name,
                    text: shareText,
                    url: shareUrl
                });
            } catch (err) {
                if (err.name !== 'AbortError') {
                    copyToClipboard(shareUrl);
                }
            }
        } else {
            copyToClipboard(shareUrl);
        }
        setSharing(false);
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            alert('Link copied to clipboard!');
        }).catch(() => {
            alert('Failed to copy link');
        });
    };

    const handleAddToCart = () => {
        if (onAddToCart && !isClosed) {
            onAddToCart(product);
            setAddedToCart(true);
            setTimeout(() => setAddedToCart(false), 2000);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <div
                className="w-full max-w-lg bg-white rounded-t-[2.5rem] max-h-[90vh] overflow-hidden animate-in slide-in-from-bottom duration-300 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Pull Handle */}
                <div className="flex justify-center pt-3 pb-2">
                    <div className="w-12 h-1.5 bg-slate-200 rounded-full"></div>
                </div>

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur rounded-full shadow-lg z-10 hover:bg-slate-100 transition-all active:scale-90"
                >
                    <X size={20} className="text-slate-600" />
                </button>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader className="animate-spin text-orange-600" size={32} />
                    </div>
                ) : (
                    <div className="overflow-y-auto max-h-[85vh]">
                        {/* Product Image */}
                        <div className="relative h-64 bg-slate-100">
                            <img
                                src={product.image_url || product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800"}
                                alt={product.name}
                                className="w-full h-full object-cover"
                            />
                            {/* Promotional Badge */}
                            {product.promotional_price && parseFloat(product.promotional_price) > 0 && (
                                <div className="absolute top-4 left-4 bg-red-600 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-lg">
                                    PROMO
                                </div>
                            )}

                            {/* Social Action Buttons */}
                            <div className="absolute right-4 bottom-4 flex flex-col gap-2">
                                <button
                                    onClick={handleLike}
                                    disabled={actionLoading === 'like'}
                                    className={`p-3 rounded-2xl shadow-lg transition-all active:scale-90 ${userLiked ? 'bg-blue-600 text-white' : 'bg-white/90 backdrop-blur text-slate-600'
                                        }`}
                                >
                                    <ThumbsUp size={20} fill={userLiked ? 'currentColor' : 'none'} />
                                </button>
                                <button
                                    onClick={handleFavorite}
                                    disabled={actionLoading === 'favorite'}
                                    className={`p-3 rounded-2xl shadow-lg transition-all active:scale-90 ${userFavorited ? 'bg-red-500 text-white' : 'bg-white/90 backdrop-blur text-slate-600'
                                        }`}
                                >
                                    <Heart size={20} fill={userFavorited ? 'currentColor' : 'none'} />
                                </button>
                                <button
                                    onClick={handleShare}
                                    disabled={sharing}
                                    className="p-3 bg-white/90 backdrop-blur rounded-2xl shadow-lg text-slate-600 transition-all active:scale-90 hover:bg-white"
                                >
                                    <Share2 size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Product Info */}
                        <div className="p-5">
                            {/* Header */}
                            <div className="flex justify-between items-start gap-4 mb-4">
                                <div className="flex-1">
                                    <h2 className="text-2xl font-black text-gray-900 tracking-tight leading-tight mb-1">
                                        {product.name}
                                    </h2>
                                    <p className="text-sm text-orange-600 font-semibold">
                                        {details?.merchant?.name}
                                    </p>
                                </div>
                                <div className="text-right">
                                    {product.promotional_price && parseFloat(product.promotional_price) > 0 ? (
                                        <>
                                            <div className="text-2xl font-black text-orange-600">
                                                ₱{parseFloat(product.promotional_price).toFixed(2)}
                                            </div>
                                            <div className="text-sm text-slate-400 line-through">
                                                ₱{parseFloat(product.price).toFixed(2)}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-2xl font-black text-gray-900">
                                            ₱{parseFloat(product.price).toFixed(2)}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Description */}
                            {product.description && (
                                <div
                                    className="text-slate-600 text-sm leading-relaxed mb-5
                                        [&_p]:mb-3 [&_p:last-child]:mb-0
                                        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ul:last-child]:mb-0
                                        [&_li]:mb-1
                                        [&_strong]:font-semibold [&_strong]:text-slate-700
                                        [&_em]:italic"
                                    dangerouslySetInnerHTML={{ __html: renderDescription(product.description) }}
                                />
                            )}

                            {/* Stats Row */}
                            <div className="flex gap-3 mb-5">
                                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-2 rounded-xl">
                                    <ThumbsUp size={14} className="text-blue-600" />
                                    <span className="text-sm font-bold text-slate-700">{likeCount}</span>
                                </div>
                                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-2 rounded-xl">
                                    <Heart size={14} className="text-red-500" />
                                    <span className="text-sm font-bold text-slate-700">{favoriteCount}</span>
                                </div>
                                {details?.social?.purchaseCount > 0 && (
                                    <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-2 rounded-xl">
                                        <Users size={14} className="text-emerald-600" />
                                        <span className="text-sm font-bold text-emerald-700">
                                            {details.social.purchaseCount} bought
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Rating Summary */}
                            {details?.social?.averageRating && (
                                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-5">
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-1 text-amber-500">
                                            <Star size={24} fill="currentColor" />
                                            <span className="text-2xl font-black">{details.social.averageRating}</span>
                                        </div>
                                        <div className="text-sm text-slate-600">
                                            Based on <span className="font-bold">{details.social.reviewCount}</span> reviews
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Reviews Section */}
                            {details?.reviews && details.reviews.length > 0 && (
                                <div className="mb-6">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">
                                            Recent Reviews
                                        </h3>
                                        {details.social.reviewCount > 5 && (
                                            <button
                                                onClick={() => setShowAllReviews(!showAllReviews)}
                                                className="text-xs font-bold text-orange-600 flex items-center gap-1"
                                            >
                                                View All <ChevronRight size={14} />
                                            </button>
                                        )}
                                    </div>
                                    <div className="space-y-3">
                                        {(showAllReviews ? details.reviews : details.reviews.slice(0, 3)).map((review) => (
                                            <div key={review.id} className="bg-slate-50 rounded-xl p-3">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                                                        {review.profile_image ? (
                                                            <img src={review.profile_image} alt="" className="w-full h-full rounded-full object-cover" />
                                                        ) : (
                                                            <span className="text-xs font-bold text-orange-600">
                                                                {review.username?.charAt(0).toUpperCase()}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-bold text-gray-900">{review.username}</div>
                                                        <div className="flex items-center gap-0.5">
                                                            {[...Array(5)].map((_, i) => (
                                                                <Star
                                                                    key={i}
                                                                    size={10}
                                                                    className={i < review.rating ? 'text-amber-400' : 'text-slate-200'}
                                                                    fill={i < review.rating ? 'currentColor' : 'none'}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                                {review.comment && (
                                                    <p className="text-xs text-slate-600 leading-relaxed">{review.comment}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* No Reviews Yet */}
                            {(!details?.reviews || details.reviews.length === 0) && (
                                <div className="text-center py-6 mb-6 bg-slate-50 rounded-2xl">
                                    <Star size={32} className="mx-auto text-slate-300 mb-2" />
                                    <p className="text-sm text-slate-400 font-medium">No reviews yet</p>
                                    <p className="text-xs text-slate-300">Be the first to try it!</p>
                                </div>
                            )}

                            {/* Add to Cart Button */}
                            <button
                                onClick={handleAddToCart}
                                disabled={isClosed || addedToCart}
                                className={`w-full py-4 rounded-2xl font-black text-lg transition-all active:scale-[0.98] flex items-center justify-center gap-3 ${isClosed
                                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                        : addedToCart
                                            ? 'bg-emerald-500 text-white'
                                            : 'bg-orange-600 text-white shadow-lg shadow-orange-600/30 hover:shadow-orange-600/50'
                                    }`}
                            >
                                {addedToCart ? (
                                    <>
                                        <Check size={24} strokeWidth={3} />
                                        Added to Cart!
                                    </>
                                ) : isClosed ? (
                                    'Restaurant Closed'
                                ) : (
                                    <>
                                        <ShoppingBag size={20} />
                                        Add to Cart - ₱{parseFloat(product.promotional_price || product.price).toFixed(2)}
                                    </>
                                )}
                            </button>

                            {/* Bottom Padding */}
                            <div className="h-6"></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
