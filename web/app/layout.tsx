import { Inter } from "next/font/google";
import "./globals.css";
import { Metadata } from 'next';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import QueryProvider from '@/lib/providers/QueryProvider';
import { ClientBodyWrapper } from '@/components/ClientBodyWrapper';

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });

export const metadata: Metadata = {
    title: "EduBees | Learn. Grow. Thrive.",
    description: "Expert tuition for CBSE and Kerala State Board. Live courses, one-on-one sessions, and batch learning from verified teachers.",
    icons: {
        icon: "/favicon.png",
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const bodyClassName = `${inter.variable} font-sans bg-slate-50 text-slate-900`;

    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <meta charSet="utf-8" />
            </head>
            <body suppressHydrationWarning>
                <ClientBodyWrapper className={bodyClassName}>
                    <ErrorBoundary>
                        <QueryProvider>
                            {children}
                        </QueryProvider>
                    </ErrorBoundary>
                </ClientBodyWrapper>
            </body>
        </html>
    );
}
