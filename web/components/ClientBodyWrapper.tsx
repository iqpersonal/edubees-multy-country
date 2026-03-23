'use client';

import { ReactNode, useEffect, useState } from 'react';

interface ClientBodyWrapperProps {
    children: ReactNode;
    className: string;
}

/**
 * ClientBodyWrapper - Applies dynamic body className only on the client side
 * This prevents hydration mismatches caused by external scripts that modify the body
 * after React hydration (e.g., page_all.js adding expansion-alids-init class)
 * 
 * By only applying className on the client after hydration, we avoid the mismatch
 * that occurs when server renders without the class but client expects it
 */
export function ClientBodyWrapper({ children, className }: ClientBodyWrapperProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // Only apply the class name after hydration is complete
        if (typeof document !== 'undefined' && document.body) {
            document.body.className = className;
        }
        setMounted(true);

        // Suppress the specific hydration mismatch errors from external scripts
        if (process.env.NODE_ENV === 'development') {
            const originalError = console.error;

            console.error = (...args: any[]) => {
                const message = args[0]?.toString?.() || '';

                // Suppress hydration mismatches related to className changes
                // caused by external scripts like page_all.js
                if (
                    message.includes('expansion-alids-init') ||
                    (message.includes('A tree hydrated') && message.includes('className'))
                ) {
                    return; // Silently suppress these specific errors
                }

                // Pass through all other errors
                originalError(...args);
            };

            return () => {
                console.error = originalError;
            };
        }
    }, [className]);

    return <>{children}</>;
}
