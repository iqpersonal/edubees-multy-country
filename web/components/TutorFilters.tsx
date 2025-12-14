"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useCallback, useEffect } from "react";
import { Search, X, ChevronDown } from "lucide-react";

export const CURRICULUMS = ["IB", "GCSE", "AP", "CBSE", "IGCSE", "A-Level", "SAT", "ACT"];
export const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Chinese",
  "Arabic",
  "Hindi",
  "Japanese",
];
export const TEACHING_PREFERENCES = ["individual", "group", "both"];

interface TutorFiltersProps {
  onFiltersChange?: (filters: any) => void;
}

export function TutorFilters({ onFiltersChange }: TutorFiltersProps) {
  const t = useTranslations("tutors.filters");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCurriculums, setSelectedCurriculums] = useState<string[]>(
    searchParams.getAll("curriculum")
  );
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    searchParams.getAll("languages")
  );
  const [priceRange, setPriceRange] = useState({
    min: parseInt(searchParams.get("minRate") || "0"),
    max: parseInt(searchParams.get("maxRate") || "200"),
  });
  const [experience, setExperience] = useState({
    min: parseInt(searchParams.get("minExperience") || "0"),
  });
  const [rating, setRating] = useState(
    parseFloat(searchParams.get("minRating") || "0")
  );
  const [teachingPreference, setTeachingPreference] = useState(
    searchParams.get("teachingPreference") || ""
  );
  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "popular");

  const updateFilters = useCallback(() => {
    const params = new URLSearchParams();

    if (search) params.append("search", search);
    selectedCurriculums.forEach((c) => params.append("curriculum", c));
    selectedLanguages.forEach((l) => params.append("languages", l));
    if (priceRange.min > 0) params.append("minRate", priceRange.min.toString());
    if (priceRange.max < 200) params.append("maxRate", priceRange.max.toString());
    if (experience.min > 0) params.append("minExperience", experience.min.toString());
    if (rating > 0) params.append("minRating", rating.toString());
    if (teachingPreference) params.append("teachingPreference", teachingPreference);
    if (sortBy) params.append("sortBy", sortBy);

    router.push(`/${locale}/tutors?${params.toString()}`);
    onFiltersChange?.({
      search,
      curriculums: selectedCurriculums,
      languages: selectedLanguages,
      priceRange,
      experience,
      rating,
      teachingPreference,
      sortBy,
    });
  }, [
    search,
    selectedCurriculums,
    selectedLanguages,
    priceRange,
    experience,
    rating,
    teachingPreference,
    sortBy,
    router,
    locale,
    onFiltersChange,
  ]);

  useEffect(() => {
    const timer = setTimeout(updateFilters, 300);
    return () => clearTimeout(timer);
  }, [search, selectedCurriculums, selectedLanguages, priceRange, experience, rating, teachingPreference, sortBy, updateFilters]);

  const resetFilters = () => {
    setSearch("");
    setSelectedCurriculums([]);
    setSelectedLanguages([]);
    setPriceRange({ min: 0, max: 200 });
    setExperience({ min: 0 });
    setRating(0);
    setTeachingPreference("");
    setSortBy("popular");
  };

  const toggleCurriculum = (curriculum: string) => {
    setSelectedCurriculums((prev) =>
      prev.includes(curriculum)
        ? prev.filter((c) => c !== curriculum)
        : [...prev, curriculum]
    );
  };

  const toggleLanguage = (language: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(language)
        ? prev.filter((l) => l !== language)
        : [...prev, language]
    );
  };

  const hasActiveFilters =
    search ||
    selectedCurriculums.length > 0 ||
    selectedLanguages.length > 0 ||
    priceRange.min > 0 ||
    priceRange.max < 200 ||
    experience.min > 0 ||
    rating > 0 ||
    teachingPreference;

  return (
    <aside className="bg-white rounded-lg border border-gray-200 p-6 max-h-fit sticky top-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-gray-900">{t("title")}</h2>
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            {t("reset")}
          </button>
        )}
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t("search")}
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t("sortBy")}
        </label>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        >
          <option value="popular">{t("sortPopular")}</option>
          <option value="rated">{t("sortHighestRated")}</option>
          <option value="price">{t("sortLowestPrice")}</option>
          <option value="experience">{t("sortMostExperience")}</option>
        </select>
      </div>

      <hr className="my-6" />

      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("curriculum")}</h3>
        <div className="space-y-2">
          {CURRICULUMS.map((curriculum) => (
            <label
              key={curriculum}
              className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
            >
              <input
                type="checkbox"
                checked={selectedCurriculums.includes(curriculum)}
                onChange={() => toggleCurriculum(curriculum)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{curriculum}</span>
            </label>
          ))}
        </div>
      </div>

      <hr className="my-6" />

      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("languages")}</h3>
        <div className="space-y-2">
          {LANGUAGES.map((language) => (
            <label
              key={language}
              className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
            >
              <input
                type="checkbox"
                checked={selectedLanguages.includes(language)}
                onChange={() => toggleLanguage(language)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{language}</span>
            </label>
          ))}
        </div>
      </div>

      <hr className="my-6" />

      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("priceRange")}</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-600">
              {t("minPrice")}: ${priceRange.min}
            </label>
            <input
              type="range"
              min="0"
              max="200"
              value={priceRange.min}
              onChange={(e) =>
                setPriceRange({
                  ...priceRange,
                  min: Math.min(parseInt(e.target.value), priceRange.max),
                })
              }
              className="w-full"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">
              {t("maxPrice")}: ${priceRange.max}
            </label>
            <input
              type="range"
              min="0"
              max="200"
              value={priceRange.max}
              onChange={(e) =>
                setPriceRange({
                  ...priceRange,
                  max: Math.max(parseInt(e.target.value), priceRange.min),
                })
              }
              className="w-full"
            />
          </div>
        </div>
      </div>

      <hr className="my-6" />

      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("minExperience")}</h3>
        <div>
          <label className="text-xs text-gray-600">
            {t("years")}: {experience.min}+
          </label>
          <input
            type="range"
            min="0"
            max="50"
            value={experience.min}
            onChange={(e) => setExperience({ min: parseInt(e.target.value) })}
            className="w-full"
          />
        </div>
      </div>

      <hr className="my-6" />

      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("minRating")}</h3>
        <select
          value={rating}
          onChange={(e) => setRating(parseFloat(e.target.value))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        >
          <option value="0">{t("allRatings")}</option>
          <option value="4">4+ </option>
          <option value="4.5">4.5+ </option>
        </select>
      </div>

      <hr className="my-6" />

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">
          {t("teachingPreference")}
        </h3>
        <select
          value={teachingPreference}
          onChange={(e) => setTeachingPreference(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        >
          <option value="">{t("allPreferences")}</option>
          <option value="individual">{t("individual")}</option>
          <option value="group">{t("group")}</option>
          <option value="both">{t("both")}</option>
        </select>
      </div>
    </aside>
  );
}
