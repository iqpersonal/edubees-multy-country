import CourseDetails from '@/components/courses/CourseDetails';
import Navbar from '@/components/layout/Navbar';

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return (
        <main className="min-h-screen bg-slate-50">
            <Navbar />
            <CourseDetails courseId={id} />
        </main>
    );
}
