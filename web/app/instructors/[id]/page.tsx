import InstructorProfile from '@/components/instructors/InstructorProfile';
import Navbar from '@/components/layout/Navbar';

export default async function InstructorPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return (
        <main className="min-h-screen bg-slate-50">
            <Navbar />
            <InstructorProfile instructorId={id} />
        </main>
    );
}