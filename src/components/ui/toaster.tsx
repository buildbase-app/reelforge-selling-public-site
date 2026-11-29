'use client';

import { useTheme } from 'next-themes';
import { Toaster as Sonner } from 'sonner';

/**
 * Sonner's toaster in the page's current theme (studio issue #742): on its
 * own it draws every toast light.
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      richColors
      position="bottom-right"
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
    />
  );
}
