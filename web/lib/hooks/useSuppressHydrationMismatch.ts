'use client';

import { useEffect } from 'react';

/**
 * Suppresses specific hydration mismatch errors caused by external scripts
 * that modify the DOM after React hydration (e.g., expansion-alids-init class)
 * 
 * This hook:
 * - Only suppresses errors related to the external script modifications
 * - Allows all other console errors to pass through normally
 * - Only runs in development mode
 */
export function useSuppressHydrationMismatch() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const originalError = console.error;

      console.error = (...args: any[]) => {
        const message = args[0]?.toString?.() || '';
        
        // Suppress only the specific hydration mismatch caused by external scripts
        // that add classes to body element
        if (
          message.includes('expansion-alids-init') ||
          (message.includes('Hydration') && message.includes('mismatch') && message.includes('className'))
        ) {
          return; // Suppress this specific error silently
        }

        // Pass through all other errors
        originalError(...args);
      };

      // Cleanup: restore original console.error when component unmounts
      return () => {
        console.error = originalError;
      };
    }
  }, []);
}
