export type LessonType = 'video' | 'text' | 'quiz' | 'assignment';

export interface Lesson {
    id: string;
    sectionId: string;
    courseId: string;
    title: string;
    type: LessonType;
    order: number;
    // Video lessons
    videoUrl?: string;
    videoDuration?: number; // seconds
    // Text lessons
    content?: string;
    // Quiz lessons
    quizQuestions?: QuizQuestion[];
    passingScore?: number;
    // Assignment lessons
    assignmentPrompt?: string;
    assignmentDueDate?: string;
    maxScore?: number;
    // Metadata
    isFree: boolean;
    estimatedMinutes?: number;
    createdAt: string;
    updatedAt: string;
}

export interface QuizQuestion {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation?: string;
}

export interface Section {
    id: string;
    courseId: string;
    title: string;
    description?: string;
    order: number;
    lessonCount: number;
    totalDuration: number; // minutes
    createdAt: string;
    updatedAt: string;
}

export interface Course {
    id: string;
    title: string;
    description: string;
    subject: string;
    level: string;
    thumbnail?: string;
    promoVideoUrl?: string;
    price: number;
    currency: string;
    creatorId: string;
    creatorName: string;
    status: 'draft' | 'published' | 'archived';
    sectionCount: number;
    lessonCount: number;
    totalDuration: number; // minutes
    enrolledCount: number;
    rating: number;
    reviewCount: number;
    tags: string[];
    requirements: string[];
    whatYouLearn: string[];
    createdAt: string;
    updatedAt: string;
    publishedAt?: string;
}

export interface Enrollment {
    userId: string;
    courseId: string;
    completedLessons: string[]; // lesson IDs
    currentLessonId?: string;
    progress: number; // 0-100
    enrolledAt: string;
    lastAccessedAt: string;
    completedAt?: string;
    certificateUrl?: string;
}

export interface Submission {
    id: string;
    lessonId: string;
    userId: string;
    type: 'quiz' | 'assignment';
    // Quiz
    answers?: number[];
    score?: number;
    passed?: boolean;
    // Assignment
    submissionText?: string;
    submissionFileUrl?: string;
    grade?: number;
    feedback?: string;
    gradedBy?: string;
    gradedAt?: string;
    submittedAt: string;
}