export const TutorCardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse">
        <div className="flex items-start gap-4">
            {/* Avatar skeleton */}
            <div className="w-16 h-16 bg-slate-200 rounded-full flex-shrink-0" />
            
            <div className="flex-1">
                {/* Name skeleton */}
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                {/* Subjects skeleton */}
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-3" />
                
                {/* Rating and price */}
                <div className="flex items-center gap-4 mb-3">
                    <div className="h-4 bg-slate-200 rounded w-16" />
                    <div className="h-4 bg-slate-200 rounded w-20" />
                </div>
                
                {/* Bio skeleton */}
                <div className="space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-full" />
                    <div className="h-3 bg-slate-200 rounded w-5/6" />
                </div>
            </div>
        </div>
        
        {/* Button skeleton */}
        <div className="mt-4">
            <div className="h-10 bg-slate-200 rounded-xl w-full" />
        </div>
    </div>
);

export const CourseCardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse">
        {/* Image skeleton */}
        <div className="w-full h-48 bg-slate-200" />
        
        <div className="p-6">
            {/* Title skeleton */}
            <div className="h-6 bg-slate-200 rounded w-3/4 mb-3" />
            
            {/* Instructor skeleton */}
            <div className="h-4 bg-slate-200 rounded w-1/2 mb-4" />
            
            {/* Description skeleton */}
            <div className="space-y-2 mb-4">
                <div className="h-3 bg-slate-200 rounded w-full" />
                <div className="h-3 bg-slate-200 rounded w-4/5" />
            </div>
            
            {/* Meta info skeleton */}
            <div className="flex items-center justify-between">
                <div className="h-4 bg-slate-200 rounded w-20" />
                <div className="h-4 bg-slate-200 rounded w-24" />
            </div>
        </div>
    </div>
);

export const ProfileSkeleton = () => (
    <div className="max-w-4xl mx-auto p-6 animate-pulse">
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
            {/* Header */}
            <div className="flex items-center gap-6 mb-8">
                <div className="w-24 h-24 bg-slate-200 rounded-full" />
                <div className="flex-1">
                    <div className="h-7 bg-slate-200 rounded w-48 mb-2" />
                    <div className="h-4 bg-slate-200 rounded w-64" />
                </div>
            </div>
            
            {/* Form fields */}
            <div className="space-y-6">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i}>
                        <div className="h-4 bg-slate-200 rounded w-24 mb-2" />
                        <div className="h-12 bg-slate-200 rounded w-full" />
                    </div>
                ))}
            </div>
            
            {/* Button */}
            <div className="mt-8">
                <div className="h-12 bg-slate-200 rounded-xl w-32" />
            </div>
        </div>
    </div>
);

export const BookingCardSkeleton = () => (
    <div className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
        <div className="flex items-center justify-between mb-4">
            <div className="h-5 bg-slate-200 rounded w-40" />
            <div className="h-6 bg-slate-200 rounded-full w-20 px-3 py-1" />
        </div>
        
        <div className="space-y-3">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-200 rounded-full" />
                <div className="flex-1">
                    <div className="h-4 bg-slate-200 rounded w-32 mb-1" />
                    <div className="h-3 bg-slate-200 rounded w-24" />
                </div>
            </div>
            
            <div className="h-4 bg-slate-200 rounded w-48" />
            <div className="h-4 bg-slate-200 rounded w-40" />
        </div>
        
        <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="h-10 bg-slate-200 rounded-lg w-full" />
        </div>
    </div>
);

export const ListSkeleton = ({ count = 3, type = 'tutor' }: { count?: number; type?: 'tutor' | 'course' | 'booking' }) => {
    const SkeletonComponent = {
        tutor: TutorCardSkeleton,
        course: CourseCardSkeleton,
        booking: BookingCardSkeleton,
    }[type];
    
    return (
        <div className="space-y-4">
            {Array.from({ length: count }).map((_, i) => (
                <SkeletonComponent key={i} />
            ))}
        </div>
    );
};
