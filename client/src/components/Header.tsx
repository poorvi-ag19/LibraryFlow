import React, { useState, useEffect } from 'react';
import { Sun, Moon, Clock, Calendar, LogOut } from 'lucide-react';
import iitbhuLogo from '../assets/iitbhu_logo.png';

interface HeaderProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
  user: { email: string | null; displayName: string | null; photoURL: string | null } | null;
  isAdmin: boolean;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  toggleDarkMode,
  user,
  isAdmin,
  onLogout,
}) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md transition-colors duration-300 dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Branding Section */}
        <div className="flex items-center gap-3">
          <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-150 flex items-center justify-center h-10 sm:h-12 overflow-hidden">
            <img src={iitbhuLogo} alt="IIT BHU Logo" className="h-full object-contain" />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
                LibraryFlow
              </h1>
              <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-650 dark:bg-indigo-400/10 dark:text-indigo-400">
                Reading Room
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Seat Availability Portal
            </p>
          </div>
        </div>

        {/* Live Clock & Actions Section */}
        <div className="flex items-center gap-4">
          
          {/* Live Indicator + Time */}
          <div className="hidden items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-1.5 dark:border-slate-800/50 dark:bg-slate-900/50 md:flex">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Live
              </span>
            </div>
            
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
            
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{formatDate(time)}</span>
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
              <Clock className="h-3.5 w-3.5 text-indigo-500" />
              <span>{formatTime(time)}</span>
            </div>
          </div>

          {/* User Profile Info */}
          {user && (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-150 bg-slate-50/50 p-1 pr-3 dark:border-slate-800 dark:bg-slate-900/50">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="h-8 w-8 rounded-lg object-cover ring-2 ring-indigo-500/20"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white uppercase">
                  {(user.displayName || user.email || 'U').charAt(0)}
                </div>
              )}
              <div className="hidden flex-col text-left max-w-[120px] lg:flex">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {(user.displayName || 'User').split(' ')[0]}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-450 truncate">
                  {user.email}
                </span>
              </div>
              {isAdmin && (
                <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-violet-600 dark:bg-violet-400/10 dark:text-violet-400">
                  Admin
                </span>
              )}
            </div>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={toggleDarkMode}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Toggle theme"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 text-amber-400 transition-transform duration-300 rotate-0 hover:rotate-45" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600 transition-transform duration-300 hover:-rotate-12" />
            )}
          </button>

          {/* Sign Out Button */}
          {user && (
            <button
              onClick={onLogout}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 shadow-sm transition-all hover:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-900 dark:text-rose-450 dark:hover:bg-rose-950/20"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      
      {/* Mobile Live Time bar */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-1.5 dark:border-slate-800/80 dark:bg-slate-900/80 md:hidden text-xs">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          </span>
          <span className="font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Live
          </span>
        </div>
        <div className="flex gap-3 text-slate-600 dark:text-slate-400">
          <span>{formatDate(time)}</span>
          <span className="font-semibold text-slate-900 dark:text-white tabular-nums">{formatTime(time)}</span>
        </div>
      </div>
    </header>
  );
};
