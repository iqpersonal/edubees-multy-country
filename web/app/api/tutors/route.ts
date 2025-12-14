import { db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  Query,
  DocumentData,
  limit,
  startAfter,
  orderBy,
} from "firebase/firestore";
import { NextRequest, NextResponse } from "next/server";
import type { FilterParams, TutorListResponse, TutorCardProps } from "@/types/tutor";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const curriculum = searchParams.getAll("curriculum");
    const languages = searchParams.getAll("languages");
    const minRate = searchParams.get("minRate") ? parseInt(searchParams.get("minRate")!) : undefined;
    const maxRate = searchParams.get("maxRate") ? parseInt(searchParams.get("maxRate")!) : undefined;
    const minExperience = searchParams.get("minExperience")
      ? parseInt(searchParams.get("minExperience")!)
      : undefined;
    const minRating = searchParams.get("minRating")
      ? parseFloat(searchParams.get("minRating")!)
      : undefined;
    const teachingPreference = searchParams.get("teachingPreference") || undefined;
    const search = searchParams.get("search")?.toLowerCase() || undefined;
    const sortBy = (searchParams.get("sortBy") as any) || "popular";
    const pageSize = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const offset = parseInt(searchParams.get("offset") || "0");

    const constraints: any[] = [where("isActive", "==", true)];

    if (minRate !== undefined) {
      constraints.push(where("hourlyRate", ">=", minRate));
    }
    if (maxRate !== undefined) {
      constraints.push(where("hourlyRate", "<=", maxRate));
    }
    if (minExperience !== undefined) {
      constraints.push(where("yearsOfExperience", ">=", minExperience));
    }
    if (minRating !== undefined) {
      constraints.push(where("averageRating", ">=", minRating));
    }
    if (teachingPreference) {
      constraints.push(where("teachingPreferences", "array-contains", teachingPreference));
    }
    if (curriculum.length > 0) {
      constraints.push(where("curriculums", "array-contains-any", curriculum));
    }

    let orderByClause: any[] = [];
    switch (sortBy) {
      case "rated":
        orderByClause = [orderBy("averageRating", "desc"), orderBy("createdAt", "desc")];
        break;
      case "price":
        orderByClause = [orderBy("hourlyRate", "asc"), orderBy("createdAt", "desc")];
        break;
      case "experience":
        orderByClause = [orderBy("yearsOfExperience", "desc"), orderBy("createdAt", "desc")];
        break;
      case "popular":
      default:
        orderByClause = [orderBy("studentCount", "desc"), orderBy("createdAt", "desc")];
    }

    let tutorQuery: Query<DocumentData>;
    if (constraints.length > 0 && orderByClause.length > 0) {
      tutorQuery = query(collection(db, "tutors"), ...constraints, ...orderByClause);
    } else {
      tutorQuery = query(collection(db, "tutors"), ...orderByClause);
    }

    const snapshot = await getDocs(tutorQuery);
    let allTutors: any[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    if (languages.length > 0) {
      allTutors = allTutors.filter((tutor) =>
        tutor.languages?.some((lang: any) => languages.includes(lang.language))
      );
    }

    if (search) {
      allTutors = allTutors.filter(
        (tutor) =>
          tutor.name?.toLowerCase().includes(search) ||
          tutor.bio?.toLowerCase().includes(search)
      );
    }

    const total = allTutors.length;
    const tutors = allTutors.slice(offset, offset + pageSize).map((tutor) => ({
      id: tutor.id,
      name: tutor.name,
      profilePictureUrl: tutor.profilePictureUrl,
      bio: tutor.bio?.substring(0, 150) + "...",
      hourlyRate: tutor.hourlyRate,
      averageRating: tutor.averageRating,
      yearsOfExperience: tutor.yearsOfExperience,
      curriculums: tutor.curriculums,
      reviewCount: tutor.reviewCount,
    })) as TutorCardProps[];

    const response: TutorListResponse = {
      tutors,
      total,
      hasMore: offset + pageSize < total,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error fetching tutors:", error);
    return NextResponse.json(
      { error: "Failed to fetch tutors" },
      { status: 500 }
    );
  }
}
