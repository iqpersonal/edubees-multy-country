import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-4 text-center">
            <h1 className="text-8xl font-black text-slate-200 mb-4">404</h1>
            <h2 className="text-2xl font-bold mb-2 text-slate-900">Page Not Found</h2>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">Sorry, we couldn't find the page you're looking for.</p>
            <Link
                href="/"
                className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20"
            >
                Back to Home
            </Link>
        </div>
    );
}
