'use client';

import { useThemeStore } from '../store/themeStore';
import { useEffect, useState } from 'react';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
        document.documentElement.style.colorScheme = 'dark';
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = 'light';
      }
    }
  }, [isDarkMode, mounted]);

  // To prevent flash of unstyled content/hydration mismatch, 
  // you might want to show nothing or a specific state, 
  // but for simple dark mode toggle, just returning children is usually fine
  // as long as we don't render something different based on isDarkMode during SSR.
  
  return <>{children}</>;
}
