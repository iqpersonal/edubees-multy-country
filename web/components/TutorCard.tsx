"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { Star, Users } from "lucide-react";
import type { TutorCardProps } from "@/types/tutor";

export function TutorCard({
  id,
  name,
  profilePictureUrl,
  bio,
  hourlyRate,
  averageRating,
  yearsOfExperience,
  curriculums,
  reviewCount,
}: TutorCardProps) {
  const locale = useLocale();
  const router = useRouter();

  const handleClick = () => {
    router.push(`/${locale}/tutors/${id}`);
  };

  return (
    <button
      onClick={handleClick}
      className="w-full bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden text-left border border-gray-100 hover:border-blue-200"
    >
      <div className="relative w-full aspect-video bg-gray-200">
        {profilePictureUrl ? (
          <Image
            src={profilePictureUrl}
            alt={name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-200 to-blue-400 flex items-center justify-center text-white text-4xl font-bold">
            {name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex justify-between items-start gap-2 mb-2">
          <h3 className="font-semibold text-gray-900 line-clamp-2">{name}</h3>
          <div className="flex items-center gap-1 whitespace-nowrap flex-shrink-0">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-medium text-gray-700">
              {averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-gray-500">({reviewCount})</span>
          </div>
        </div>

        <p className="text-sm text-gray-600 line-clamp-2 mb-3">{bio}</p>

        <div className="flex flex-wrap gap-1 mb-3">
          {curriculums.slice(0, 2).map((curriculum) => (
            <span
              key={curriculum}
              className="inline-block px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded font-medium"
            >
              {curriculum}
            </span>
          ))}
          {curriculums.length > 2 && (
            <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded font-medium">
              +{curriculums.length - 2}
            </span>
          )}
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-gray-100 text-sm">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xs text-gray-500">Hourly Rate</p>
              <p className="font-semibold text-gray-900">${hourlyRate}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Experience</p>
              <p className="font-semibold text-gray-900">{yearsOfExperience} yrs</p>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
