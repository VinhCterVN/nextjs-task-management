'use client';

import { useEffect, useState } from 'react';

export function usePrefersColorScheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    if (media.matches) setTheme('dark');

    const listener = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', listener);

    return () => media.removeEventListener('change', listener);
  }, []);

  return theme;
}
