import { useTranslations } from 'next-intl';
import Link from 'next/link';

export default function NotFound() {
    const t = useTranslations('Errors.notFound');

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-4 text-center">
            <h1 className="text-8xl font-black text-slate-200 mb-4">404</h1>
            <h2 className="text-2xl font-bold mb-2 text-slate-900">{t('title')}</h2>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">{t('desc')}</p>
            <Link
                href="/"
                className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20"
            >
                {t('backButton')}
            </Link>
        </div>
    );
}
