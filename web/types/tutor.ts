export interface Tutor {
  id: string;
  userId: string;
  name: string;
  bio: string;
  profilePictureUrl: string;
  curriculums: string[];
  languages: TutorLanguage[];
  hourlyRate: number;
  sessionRate: number;
  yearsOfExperience: number;
  teachingPreferences: TeachingPreference[];
  averageRating: number;
  reviewCount: number;
  studentCount: number;
  certifications: string[];
  qualifications: string[];
  availability: Availability;
  socialLinks: SocialLinks;
  createdAt: Date;
  updatedAt: Date;
}

export interface TutorLanguage {
  language: string;
  proficiencyLevel?: "basic" | "intermediate" | "fluent" | "native";
}

export type TeachingPreference = "individual" | "group" | "both";

export interface Availability {
  [day: string]: TimeSlot[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

export interface SocialLinks {
  whatsapp?: string;
  linkedin?: string;
  twitter?: string;
  email?: string;
  website?: string;
  youtube?: string;
  instagram?: string;
}

export interface TutorReview {
  id: string;
  tutorId: string;
  studentId: string;
  studentName: string;
  rating: number;
  reviewText: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TutorCardProps {
  id: string;
  name: string;
  profilePictureUrl: string;
  bio: string;
  hourlyRate: number;
  averageRating: number;
  yearsOfExperience: number;
  curriculums: string[];
  reviewCount: number;
}

export interface FilterParams {
  curriculum?: string[];
  languages?: string[];
  minRate?: number;
  maxRate?: number;
  minExperience?: number;
  minRating?: number;
  teachingPreference?: TeachingPreference;
  search?: string;
  sortBy?: "popular" | "rated" | "price" | "experience";
  limit?: number;
  offset?: number;
}

export interface TutorListResponse {
  tutors: TutorCardProps[];
  total: number;
  hasMore: boolean;
}

export interface TutorDetailResponse extends Tutor {
  reviews: TutorReview[];
  relatedTutors: TutorCardProps[];
}