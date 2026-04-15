import CourseDetails from '@/components/courses/CourseDetails';
import Navbar from '@/components/layout/Navbar';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    try {
        const snap = await getDoc(doc(db, 'classes', id));
        if (snap.exists()) {
            const data = snap.data();
            const title = `${data.title} | EduBees`;
            const description = data.description?.slice(0, 160) || `${data.subject} course for ${data.board} students. Enroll now on EduBees.`;
            return {
                title,
                description,
                openGraph: {
                    title,
                    description,
                    type: 'website',
                    siteName: 'EduBees',
                },
                twitter: {
                    card: 'summary_large_image',
                    title,
                    description,
                },
            };
        }
    } catch {}
    return { title: 'Course | EduBees' };
}

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return (
        <main className="min-h-screen bg-slate-50">
            <Navbar />
            <CourseDetails courseId={id} />
        </main>
    );
}