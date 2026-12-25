import React, { useEffect, useRef, useState } from 'react';
import { 
  Mail, 
  Lock, 
  Sparkles, 
  UserPlus, 
  LogIn, 
  AlertCircle,
  ArrowLeft
} from './Icons';
import { ensureGuestSession, getApiUrl, setAuthToken } from '../services/dbService';

interface AuthScreenProps {
  onAuthSuccess: (user: any) => void;
  onCancel?: () => void;
}

export default function AuthScreen({ onAuthSuccess, onCancel }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const [apiUrlInput, setApiUrlInput] = useState(() => {
    try {
      return localStorage.getItem("LENS_LOGIC_API_URL") || "";
    } catch {
      return "";
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
    const targetUrl = getApiUrl(endpoint);

    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: targetUrl.startsWith('/') ? 'same-origin' : 'omit',
        body: JSON.stringify({ email, password })
      });

      // Verify if the response is JSON, because proxies might return HTML on 404/500
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const textError = await response.text();
        console.error("API response is not JSON:", textError);
        throw new Error(
          "Backend API returned HTML instead of JSON. This usually means the API URL is incorrect, the route was not found (404), or the backend server is offline."
        );
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.error || 'Authentication failed. Please try again.');
      }

      const authenticatedUser = data?.user;
      if (!authenticatedUser || typeof authenticatedUser !== 'object' || typeof authenticatedUser.uid !== 'string') {
        throw new Error('Authentication failed. Invalid server response.');
      }
      if (data?.token) {
        setAuthToken(data.token);
      }

      // Store cached user profile safely
      try {
        localStorage.setItem('lenslogic_user', JSON.stringify(authenticatedUser));
      } catch {
        // Ignore storage quota errors
      }
      
      if (mountedRef.current) {
        onAuthSuccess(authenticatedUser);
      }
    } catch (err: any) {
      console.error(err);
      if (mountedRef.current) {
        setError(err?.message || 'An unexpected error occurred.');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleGuestMode = async () => {
    setLoading(true);
    setError('');
    try {
      const guestUser = await ensureGuestSession();
      if (mountedRef.current) {
        onAuthSuccess(guestUser);
      }
    } catch (err: any) {
      if (mountedRef.current) {
        setError('Failed to log in as guest. ' + (err?.message || 'Please try again.'));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#f8fafc] text-slate-800 flex flex-col items-center justify-center p-4 sm:p-6 pb-safe relative overflow-hidden font-sans">
      {/* Background Soft Ambient Lights */}
      <div className="absolute top-[-15%] left-[-15%] w-[55%] h-[55%] bg-indigo-100/50 blur-[130px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-15%] w-[55%] h-[55%] bg-sky-100/45 blur-[130px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-md z-10">
        {/* Header/Logo */}
        <div className="flex flex-col items-center mb-6 sm:mb-8">
          <img
            src="/assets/aistudio/LOGO_MAIN_8eaf34b9.png"
            alt="SNYMETADATA Studio logo"
            className="h-9 sm:h-11 w-auto object-contain mb-2.5 sm:mb-3"
          />
          <p className="text-slate-500 text-xs text-center max-w-xs leading-relaxed">
            AI-Powered Metadata Studio for Stock Image Contributors
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white/95 rounded-3xl p-5 sm:p-8 border border-slate-200/90 shadow-[0_10px_35px_rgba(0,0,0,0.04)] relative overflow-hidden backdrop-blur-xl">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
            {isSignUp ? <UserPlus className="w-4 h-4 text-indigo-600" /> : <LogIn className="w-4 h-4 text-indigo-600" />}
            {isSignUp ? "Create Professional Account" : "Sign In to Studio"}
          </h2>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-600 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-600 focus:bg-white transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer mt-5 active:scale-[0.99]"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  {isSignUp ? "Create Free Account" : "Access Studio"}
                  <Sparkles className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative flex py-4 items-center">
            <div className="flex-grow border-t border-slate-100"></div>
            <span className="flex-shrink mx-3 text-[10px] text-slate-400 font-bold uppercase tracking-widest">or</span>
            <div className="flex-grow border-t border-slate-100"></div>
          </div>

          <button
            onClick={handleGuestMode}
            disabled={loading}
            className="w-full min-h-[44px] py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
          >
            Explore as Guest
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="min-h-[36px] sm:min-h-0 px-2 text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer"
            >
              {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Create one"}
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[36px] sm:min-h-0 px-2 text-xs text-slate-500 hover:text-slate-800 font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Studio
              </button>
            )}
          </div>
        </div>

        {/* Backend Connection Settings */}
        <div className="mt-3.5 p-3.5 rounded-2xl bg-white border border-slate-200/80 text-center shadow-xs">
          <details className="group">
            <summary className="text-xs font-medium text-slate-600 hover:text-slate-800 cursor-pointer list-none flex items-center justify-center gap-1.5 select-none">
              <span>🔧 Connection Settings (Vercel / Custom Domain)</span>
              <span className="transition-transform group-open:rotate-180 text-[10px]">▼</span>
            </summary>
            <div className="mt-3 text-left space-y-2 pt-2 border-t border-slate-100">
              <p className="text-[11px] text-slate-500 leading-relaxed">
                If hosted on Vercel or custom domain, specify your backend API URL:
              </p>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Backend API Base URL</label>
                <input
                  type="text"
                  placeholder="https://your-backend.run.app"
                  value={apiUrlInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setApiUrlInput(val);
                    const trimmed = val.trim();
                    try {
                      if (!trimmed) {
                        localStorage.removeItem("LENS_LOGIC_API_URL");
                      } else {
                        const parsed = new URL(trimmed);
                        const isValidProtocol = parsed.protocol === "https:" || parsed.protocol === "http:";
                        const hasCredentials = Boolean(parsed.username || parsed.password);
                        const hasExtras = Boolean(parsed.search || parsed.hash);
                        if (isValidProtocol && !hasCredentials && !hasExtras) {
                          const cleanPath = parsed.pathname.replace(/\/+$/, "");
                          localStorage.setItem("LENS_LOGIC_API_URL", `${parsed.origin}${cleanPath}`);
                        } else {
                          localStorage.removeItem("LENS_LOGIC_API_URL");
                        }
                      }
                    } catch {
                      try {
                        localStorage.removeItem("LENS_LOGIC_API_URL");
                      } catch {
                        // Ignore storage errors
                      }
                    }
                  }}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-mono"
                />
              </div>
              <p className="text-[9px] text-slate-400 italic font-mono">
                Targeting: {apiUrlInput.trim() || "Relative Paths (Default)"}
              </p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
