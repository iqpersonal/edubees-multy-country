'use client';

import { useSuppressHydrationMismatch } from '@/lib/hooks/useSuppressHydrationMismatch';

/**
 * HydrationErrorSuppressor
 * 
 * Suppresses specific hydration mismatch errors caused by external scripts
 * that modify the DOM after React hydration. This component should be placed
 * early in the component tree to catch and suppress the errors.
 * 
 * Currently suppresses:
 * - expansion-alids-init class added by page_all.js script
 */
export function HydrationErrorSuppressor() {
  useSuppressHydrationMismatch();
  return null; // This component has no visual output
}
