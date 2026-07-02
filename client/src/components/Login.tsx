import React, { useState } from 'react';
import { AlertCircle, ServerCrash, UserCheck, ShieldAlert } from 'lucide-react';
import { signInWithGoogle, isFirebaseConfigured, isInstituteEmail, logOut } from '../utils/firebase';
import type { User } from 'firebase/auth';
import iitbhuLogo from '../assets/iitbhu_logo.png';

interface LoginProps {
  onLoginSuccess: (user: User | { email: string; displayName: string; photoURL: string | null }, isAdminUser: boolean) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      if (!isFirebaseConfigured) {
        throw new Error('Firebase is not configured.');
      }
      
      const result = await signInWithGoogle();
      const user = result.user;
      
      if (isInstituteEmail(user.email)) {
        // Determine if they are admin
        const isAdminUser = 
          user.email?.toLowerCase() === 'admin@iitbhu.ac.in' ||
          user.email?.toLowerCase() === 'admin@itbhu.ac.in' ||
          user.email?.toLowerCase() === 'libraryadmin@iitbhu.ac.in' ||
          user.email?.toLowerCase() === 'agarw.aditya.19@gmail.com' ||
          user.email?.toLowerCase() === 'admin@library.com';
          
        onLoginSuccess(user, isAdminUser);
      } else {
        // Not an institute email, sign them out immediately
        await logOut();
        setError('Access Denied. Please sign in with your IIT BHU institute email ID (@itbhu.ac.in).');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during sign-in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Demo mode handler for local testing when Firebase isn't configured or for rapid evaluation
  const handleDemoSignIn = (role: 'student' | 'admin') => {
    const demoUser = role === 'admin' 
      ? {
          email: 'admin@library.com',
          displayName: 'Librarian Admin (Demo)',
          photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=admin',
        }
      : {
          email: 'student.demo@itbhu.ac.in',
          displayName: 'Aditya Agarwal (Demo)',
          photoURL: 'https://api.dicebear.com/7.x/adventurer/svg?seed=aditya',
        };
    
    onLoginSuccess(demoUser, role === 'admin');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50/50 px-4 py-12 sm:px-6 lg:px-8 transition-colors duration-300 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      
      {/* Background decorative blobs */}
      <div className="absolute top-1/4 left-1/4 -z-10 h-72 w-72 rounded-full bg-indigo-400/10 blur-3xl dark:bg-indigo-500/5 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 -z-10 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl dark:bg-violet-500/5 animate-pulse delay-75" />

      <div className="w-full max-w-md space-y-8">
        
        {/* Branding & Header */}
        <div className="flex flex-col items-center text-center">
          <div className="bg-white p-2 rounded-2xl shadow-md border border-slate-100 flex items-center justify-center h-16 sm:h-20 max-w-[280px] overflow-hidden animate-scale-in">
            <img src={iitbhuLogo} alt="IIT BHU Logo" className="h-full object-contain" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            IIT BHU LibraryFlow
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Real-Time Reading Room Seat Allotment Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900/80 backdrop-blur-md transition-colors animate-fade-in">
          
          {/* Welcome Message */}
          <div className="mb-6 text-center">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Welcome Back
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Sign in to view seat availability or manage allotments
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl bg-rose-50/70 p-4 border border-rose-100 text-xs text-rose-700 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400 animate-slide-up">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <div>
                <span className="font-bold">Authentication Error</span>
                <p className="mt-0.5 opacity-90">{error}</p>
              </div>
            </div>
          )}

          {/* Firebase Setup Warning (if not configured) */}
          {!isFirebaseConfigured && (
            <div className="mb-6 rounded-2xl bg-amber-50/70 p-4 border border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-400">
              <div className="flex gap-2">
                <ServerCrash className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="font-bold">Firebase Setup Required</span>
                  <p className="mt-1 opacity-95 leading-relaxed">
                    Firebase credentials are not set up in your `.env.local` file yet. To connect your live database:
                  </p>
                  <ol className="mt-2 list-decimal list-inside space-y-1 pl-1 opacity-90">
                    <li>Create a Firebase project.</li>
                    <li>Enable Google Auth & Firestore.</li>
                    <li>Paste your keys in `client/.env.local`.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* Login Buttons */}
          <div className="space-y-4">
            {isFirebaseConfigured ? (
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-3.5 px-4 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 disabled:opacity-50"
              >
                {loading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent dark:border-indigo-400" />
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                  </svg>
                )}
                Sign In with Google
              </button>
            ) : (
              <button
                disabled
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-100 py-3.5 px-4 text-sm font-semibold text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-650 cursor-not-allowed"
              >
                <svg className="h-5 w-5 opacity-55" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="currentColor" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="currentColor" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="currentColor" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="currentColor" />
                </svg>
                Google Login (Disabled)
              </button>
            )}

            {/* Divider */}
            <div className="relative flex py-2 items-center justify-center">
              <div className="flex-grow border-t border-slate-100 dark:border-slate-800"></div>
              <span className="flex-shrink mx-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {!isFirebaseConfigured ? 'Try Demo Mode' : 'Or Test Locally'}
              </span>
              <div className="flex-grow border-t border-slate-100 dark:border-slate-800"></div>
            </div>

            {/* Local / Demo Mode Options */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleDemoSignIn('student')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/10 py-2.5 px-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50/30 dark:border-indigo-900/50 dark:bg-indigo-950/10 dark:text-indigo-400 dark:hover:bg-indigo-950/30 transition-all"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Demo Student
              </button>
              <button
                onClick={() => handleDemoSignIn('admin')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-violet-200 bg-violet-50/10 py-2.5 px-2 text-xs font-semibold text-violet-600 hover:bg-violet-50/30 dark:border-violet-900/50 dark:bg-violet-950/10 dark:text-violet-400 dark:hover:bg-violet-950/30 transition-all"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Demo Admin
              </button>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="text-center text-xs text-slate-400 dark:text-slate-500">
          <p>Authorized access only. By signing in, you agree to comply with IIT BHU Library guidelines.</p>
        </div>
      </div>
    </div>
  );
};
