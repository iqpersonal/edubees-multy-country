import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { Metadata } from 'next';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import QueryProvider from '@/lib/providers/QueryProvider';
import { ClientBodyWrapper } from '@/components/ClientBodyWrapper';
// Force Next.js to trace the i18n directory
import '@/i18n/request';

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
    subsets: ["arabic"],
    weight: ['100', '200', '300', '400', '500', '600', '700'],
    variable: '--font-ibm-plex-arabic'
});

export const metadata: Metadata = {
    title: "Talimi | Excellence in GCC Education",
    description: "Premium online tuition for Saudi National Curriculum, IGCSE, and Qudrat.",
};

export function generateStaticParams() {
    return [{ locale: 'en' }, { locale: 'ar' }];
}

export default async function RootLayout({
    children,
    params
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    // Validate that the incoming locale is valid
    if (!['en', 'ar'].includes(locale)) {
        notFound();
    }

    // Enable static rendering
    setRequestLocale(locale);

    // Providing all messages to the client
    // side is the easiest way to get started
    const messages = await getMessages();

    const bodyClassName = `${inter.variable} ${ibmPlexSansArabic.variable} font-sans bg-slate-50 text-slate-900`;

    return (
        <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
            <body suppressHydrationWarning>
                <ClientBodyWrapper className={bodyClassName}>
                    <ErrorBoundary>
                        <QueryProvider>
                            <NextIntlClientProvider messages={messages}>
                                {children}
                            </NextIntlClientProvider>
                        </QueryProvider>
                    </ErrorBoundary>
                </ClientBodyWrapper>
            </body>
        </html>
    );
}
