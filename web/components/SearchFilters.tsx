'use client';

import { useState } from 'react';
import { Search, Filter, X, Star, DollarSign } from 'lucide-react';

interface SearchFiltersProps {
    onSearch: (query: string) => void;
    onFilter: (filters: FilterOptions) => void;
}

export interface FilterOptions {
    subjects: string[];
    minRating: number;
    maxPrice: number;
    verified: boolean;
    curriculum: string[];
}

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Arabic', 'English', 'Islamic Studies'];
const CURRICULUMS = ['Saudi National', 'IGCSE', 'IB', 'American'];

export default function SearchFilters({ onSearch, onFilter }: SearchFiltersProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<FilterOptions>({
        subjects: [],
        minRating: 0,
        maxPrice: 1000,
        verified: false,
        curriculum: [],
    });

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        onSearch(value);
    };

    const handleFilterChange = (key: keyof FilterOptions, value: any) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
        onFilter(newFilters);
    };

    const toggleSubject = (subject: string) => {
        const newSubjects = filters.subjects.includes(subject)
            ? filters.subjects.filter(s => s !== subject)
            : [...filters.subjects, subject];
        handleFilterChange('subjects', newSubjects);
    };

    const toggleCurriculum = (curriculum: string) => {
        const newCurriculums = filters.curriculum.includes(curriculum)
            ? filters.curriculum.filter(c => c !== curriculum)
            : [...filters.curriculum, curriculum];
        handleFilterChange('curriculum', newCurriculums);
    };

    const clearFilters = () => {
        const emptyFilters = {
            subjects: [],
            minRating: 0,
            maxPrice: 1000,
            verified: false,
            curriculum: [],
        };
        setFilters(emptyFilters);
        onFilter(emptyFilters);
    };

    const activeFilterCount = 
        filters.subjects.length + 
        filters.curriculum.length + 
        (filters.minRating > 0 ? 1 : 0) + 
        (filters.maxPrice < 1000 ? 1 : 0) + 
        (filters.verified ? 1 : 0);

    return (
        <div className="mb-6">
            {/* Search Bar */}
            <div className="flex gap-3 mb-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder="Search by name, subject, or expertise..."
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                    />
                </div>
                <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`px-6 py-3 rounded-xl border-2 font-semibold transition flex items-center gap-2 ${
                        showFilters || activeFilterCount > 0
                            ? 'border-primary bg-primary text-white'
                            : 'border-slate-200 hover:border-primary text-slate-700'
                    }`}
                >
                    <Filter className="w-5 h-5" />
                    Filters
                    {activeFilterCount > 0 && (
                        <span className="bg-white text-primary px-2 py-0.5 rounded-full text-xs font-bold">
                            {activeFilterCount}
                        </span>
                    )}
                </button>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold text-slate-900">Filters</h3>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={clearFilters}
                                className="text-sm text-slate-500 hover:text-slate-700 transition"
                            >
                                Clear all
                            </button>
                            <button
                                onClick={() => setShowFilters(false)}
                                className="p-2 hover:bg-slate-100 rounded-lg transition"
                            >
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Subjects */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-3">
                                Subjects
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {SUBJECTS.map((subject) => (
                                    <button
                                        key={subject}
                                        onClick={() => toggleSubject(subject)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                                            filters.subjects.includes(subject)
                                                ? 'bg-primary text-white'
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                    >
                                        {subject}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Curriculum */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-3">
                                Curriculum
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {CURRICULUMS.map((curriculum) => (
                                    <button
                                        key={curriculum}
                                        onClick={() => toggleCurriculum(curriculum)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                                            filters.curriculum.includes(curriculum)
                                                ? 'bg-primary text-white'
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                    >
                                        {curriculum}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Minimum Rating */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-3">
                                Minimum Rating
                            </label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="0"
                                    max="5"
                                    step="0.5"
                                    value={filters.minRating}
                                    onChange={(e) => handleFilterChange('minRating', parseFloat(e.target.value))}
                                    className="flex-1"
                                />
                                <div className="flex items-center gap-1 font-semibold text-slate-700 min-w-[60px]">
                                    <Star className="w-4 h-4 text-yellow-500 fill-current" />
                                    {filters.minRating.toFixed(1)}+
                                </div>
                            </div>
                        </div>

                        {/* Maximum Price */}
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-3">
                                Maximum Price (SAR/hr)
                            </label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="0"
                                    max="1000"
                                    step="50"
                                    value={filters.maxPrice}
                                    onChange={(e) => handleFilterChange('maxPrice', parseInt(e.target.value))}
                                    className="flex-1"
                                />
                                <div className="flex items-center gap-1 font-semibold text-slate-700 min-w-[80px]">
                                    <DollarSign className="w-4 h-4" />
                                    {filters.maxPrice}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Verified Only */}
                    <div className="mt-6 pt-6 border-t border-slate-100">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={filters.verified}
                                onChange={(e) => handleFilterChange('verified', e.target.checked)}
                                className="w-5 h-5 rounded border-slate-300 text-primary focus:ring-primary"
                            />
                            <span className="text-sm font-medium text-slate-700">
                                Show verified tutors only
                            </span>
                        </label>
                    </div>
                </div>
            )}
        </div>
    );
}
