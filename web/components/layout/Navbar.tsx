'use client';

import Image from "next/image";
import Link from "next/link";
import { User } from "lucide-react";
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

interface NavbarProps {
    transparent?: boolean;
}

export default function Navbar({ transparent = false }: NavbarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
                setUser(currentUser);
                setLoading(false);
            });
            return () => unsubscribe();
        } catch (error) {
            setLoading(false);
        }
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            // Ignore logout errors
        }
    };

    return (
        <nav className={`w-full py-6 px-8 flex justify-between items-center z-50 transition-all ${transparent ? 'absolute top-0 bg-transparent' : 'bg-white/80 backdrop-blur-md sticky top-0 border-b border-slate-100'}`}>
            <Link href="/" className="text-2xl font-bold text-primary flex items-center gap-2">
                <div className="relative w-10 h-10">
                    <Image
                        src="/logo.png"
                        alt="EduBees Logo"
                        fill
                        className="object-contain"
                    />
                </div>
                <span>EduBees</span>
            </Link>
            <div className="hidden md:flex gap-8 font-medium text-slate-600">
                <Link href="/tutors" className="hover:text-primary transition">Find Tutors</Link>
                <Link href="/courses" className="hover:text-primary transition">Courses</Link>
                <Link href="/privacy" className="hover:text-primary transition">Privacy</Link>
                <Link href="/become-tutor" className="hover:text-primary transition">Become a Tutor</Link>
            </div>
            <div className="flex gap-4 items-center">
                {loading ? (
                    <div className="w-8 h-8 rounded-full bg-slate-100 animate-pulse"></div>
                ) : user ? (
                    <div className="flex items-center gap-4">
                        <Link href="/dashboard" className="flex items-center gap-2 text-slate-700 font-medium hover:text-primary transition">
                            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                                <User className="w-4 h-4" />
                            </div>
                            <span className="hidden sm:inline">{user.isAnonymous ? 'Guest' : user.phoneNumber || 'User'}</span>
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="px-4 py-2 text-sm rounded-full border border-slate-200 hover:bg-slate-50 transition"
                        >
                            Logout
                        </button>
                    </div>
                ) : (
                    <>
                        <Link href="/login" className="px-6 py-2 rounded-full border border-slate-200 hover:border-primary hover:text-primary transition no-underline text-slate-700 font-medium">
                            Login
                        </Link>
                        <Link href="/signup" className="px-6 py-2 rounded-full bg-primary text-white hover:bg-primary-dark transition shadow-lg shadow-primary/30 no-underline font-medium">
                            Sign Up
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
