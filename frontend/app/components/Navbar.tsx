'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/authStore';
import { Button } from './Button';
import { useThemeStore } from '../store/themeStore';
import { LayoutDashboard, LogOut, User, Moon, Sun } from 'lucide-react';

export const Navbar = () => {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();
  const { isDarkMode, toggleDarkMode } = useThemeStore();

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  if (!isAuthenticated) return null;

  return (
    <nav className="bg-background border-b border-gray-200 dark:border-gray-700 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link href="/dashboard" className="flex-shrink-0 flex items-center gap-2 font-bold text-xl text-blue-600">
              <LayoutDashboard className="h-6 w-6" />
              LeadSmart
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleDarkMode}
              className="p-2"
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-gray-600" />}
            </Button>
            <div className="flex items-center gap-2 text-sm text-foreground font-medium">
              <User className="h-4 w-4" />
              {user?.name} ({user?.role})
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2 text-foreground">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};
