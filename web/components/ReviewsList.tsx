'use client';

import { Star, User } from 'lucide-react';
import { Review, ReviewStats } from '@/lib/services/reviewService';

interface ReviewsListProps {
    reviews: Review[];
    stats: ReviewStats;
}

export default function ReviewsList({ reviews, stats }: ReviewsListProps) {
    const formatDate = (date: Date) => {
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        }).format(date);
    };

    const getProgressPercentage = (count: number) => {
        if (stats.totalReviews === 0) return 0;
        return (count / stats.totalReviews) * 100;
    };

    return (
        <div className="space-y-6">
            {/* Overall Stats */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200">
                <div className="grid md:grid-cols-2 gap-8">
                    {/* Average Rating */}
                    <div className="text-center">
                        <div className="text-5xl font-bold text-slate-900 mb-2">
                            {stats.averageRating.toFixed(1)}
                        </div>
                        <div className="flex items-center justify-center gap-1 mb-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={`w-6 h-6 ${
                                        star <= Math.round(stats.averageRating)
                                            ? 'text-yellow-500 fill-current'
                                            : 'text-slate-300'
                                    }`}
                                />
                            ))}
                        </div>
                        <div className="text-slate-600 text-sm">
                            Based on {stats.totalReviews} {stats.totalReviews === 1 ? 'review' : 'reviews'}
                        </div>
                    </div>

                    {/* Rating Distribution */}
                    <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map((rating) => (
                            <div key={rating} className="flex items-center gap-3">
                                <div className="flex items-center gap-1 min-w-[60px]">
                                    <span className="text-sm font-medium text-slate-700">{rating}</span>
                                    <Star className="w-4 h-4 text-yellow-500 fill-current" />
                                </div>
                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-yellow-500 transition-all"
                                        style={{ width: `${getProgressPercentage(stats.ratingDistribution[rating as keyof typeof stats.ratingDistribution])}%` }}
                                    />
                                </div>
                                <span className="text-sm text-slate-600 min-w-[40px] text-right">
                                    {stats.ratingDistribution[rating as keyof typeof stats.ratingDistribution]}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Student Reviews</h3>
                
                {reviews.length === 0 ? (
                    <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center text-slate-500">
                        No reviews yet. Be the first to review this tutor!
                    </div>
                ) : (
                    <div className="space-y-4">
                        {reviews.map((review) => (
                            <div key={review.id} className="bg-white rounded-2xl p-6 border border-slate-200">
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                                            <User className="w-5 h-5 text-slate-400" />
                                        </div>
                                        <div>
                                            <div className="font-semibold text-slate-900">
                                                {review.studentName}
                                            </div>
                                            <div className="text-sm text-slate-500">
                                                {formatDate(review.createdAt)}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Star
                                                key={star}
                                                className={`w-4 h-4 ${
                                                    star <= review.rating
                                                        ? 'text-yellow-500 fill-current'
                                                        : 'text-slate-300'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <p className="text-slate-700 leading-relaxed">
                                    {review.comment}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
