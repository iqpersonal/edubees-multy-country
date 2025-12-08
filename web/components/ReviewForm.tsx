'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { submitReview } from '@/lib/services/reviewService';

interface ReviewFormProps {
    tutorId: string;
    studentId: string;
    studentName: string;
    onSuccess: () => void;
    onCancel?: () => void;
}

export default function ReviewForm({ 
    tutorId, 
    studentId, 
    studentName, 
    onSuccess,
    onCancel 
}: ReviewFormProps) {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (rating === 0) {
            setError('Please select a rating');
            return;
        }

        if (comment.trim().length < 10) {
            setError('Please write at least 10 characters');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            await submitReview({
                tutorId,
                studentId,
                studentName,
                rating,
                comment: comment.trim()
            });
            onSuccess();
        } catch (err: any) {
            setError(err.message || 'Failed to submit review');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Write a Review</h3>

            {/* Rating Stars */}
            <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                    Your Rating
                </label>
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="transition-transform hover:scale-110"
                        >
                            <Star
                                className={`w-10 h-10 ${
                                    star <= (hoverRating || rating)
                                        ? 'text-yellow-500 fill-current'
                                        : 'text-slate-300'
                                }`}
                            />
                        </button>
                    ))}
                </div>
            </div>

            {/* Comment */}
            <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                    Your Review
                </label>
                <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with this tutor..."
                    rows={5}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition resize-none"
                    disabled={loading}
                />
                <div className="text-xs text-slate-500 mt-2">
                    {comment.length}/500 characters
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100">
                    {error}
                </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? 'Submitting...' : 'Submit Review'}
                </button>
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="px-6 py-3 border-2 border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}
