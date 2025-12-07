import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const notoSansArabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: '--font-noto-sans-arabic' });

export const metadata: Metadata = {
    title: "Talimi | Excellence in GCC Education",
    description: "Premium online tuition for Saudi National Curriculum, IGCSE, and Qudrat.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" dir="ltr" suppressHydrationWarning>
            <body className={`${inter.variable} ${notoSansArabic.variable} font-sans bg-slate-50 text-slate-900`} suppressHydrationWarning>
                {children}
            </body>
        </html>
    );
}
