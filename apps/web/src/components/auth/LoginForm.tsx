import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Lock, AlertCircle, Eye, EyeOff, Loader2, Zap } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface LoginFormProps {
  onLoginSuccess?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const { login, isAuthenticated, status, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Auto-login if already authenticated
  useEffect(() => {
    if (isAuthenticated && onLoginSuccess) {
      onLoginSuccess();
    }
  }, [isAuthenticated, onLoginSuccess]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLocalError(null);
    
    try {
      await login(email, password);
      onLoginSuccess?.();
    } catch (err) {
      setLocalError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [email, password, login, onLoginSuccess]);

  const currentError = localError || error;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#05020e] relative overflow-hidden">
      {/* Background glow effects */}
      <div 
        className="absolute -top-32 -left-32 w-96 h-96 rounded-full blur-3xl pointer-events-none z-0"
        style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 70%)' }}
      />
      <div 
        className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full blur-3xl pointer-events-none z-0"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)' }}
      />
      
      {/* Grid pattern */}
      <div className="absolute inset-0 z-0 opacity-20" style={{
        backgroundImage: `
          linear-gradient(rgba(168,85,247,0.1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(168,85,247,0.1) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px'
      }} />

      <div className="relative z-10 w-full max-w-md">
        {/* Logo / Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-700 via-indigo-600 to-fuchsia-500 mb-4 shadow-[0_0_30px_rgba(168,85,247,0.4)]">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-cyber font-bold text-white tracking-wider mb-1">
            NEXSUS
          </h1>
          <p className="text-xs font-mono text-purple-300 uppercase tracking-widest">
            CyberResearch-X Command Center
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-[#0a0517]/95 border border-purple-500/30 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(168,85,247,0.2)] backdrop-blur-sm">
          {/* Status indicator */}
          {status === 'loading' && (
            <div className="mb-6 p-3 rounded-lg bg-purple-950/30 border border-purple-500/30 flex items-center gap-2 text-sm text-purple-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Restoring session...</span>
            </div>
          )}

          {status === 'error' && (
            <div className="mb-6 p-3 rounded-lg bg-rose-950/30 border border-rose-500/30 flex items-center gap-2 text-sm text-rose-300">
              <AlertCircle className="w-4 h-4" />
              <span>Session expired. Please log in again.</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-xs font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
                Analyst Email
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400/70" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#120826] border border-purple-500/30 text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50 text-sm font-mono"
                  placeholder="analyst@nexsus.local"
                  disabled={isLoading}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-xs font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
                Access Code
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400/70" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-2.5 rounded-lg bg-[#120826] border border-purple-500/30 text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50 text-sm font-mono"
                  placeholder="••••••••"
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-300 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Display */}
            {currentError && (
              <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 flex items-center gap-2 text-sm text-rose-300 animate-in slide-in-from-top-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span className="text-xs font-mono">{currentError}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || status === 'loading'}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-purple-600 via-indigo-600 to-fuchsia-600 hover:from-purple-500 hover:via-indigo-500 hover:to-fuchsia-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-cyber font-bold tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all relative overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                {isLoading || status === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4 text-cyan-300" />
                )}
                {isLoading || status === 'loading' ? 'Initializing...' : 'Access Command Center'}
              </span>
              {/* Shimmer effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[shimmer_2s_infinite]" />
            </button>
          </form>

          {/* Security Notice */}
          <div className="mt-4 text-center">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              Authorized analysts only • All access is audited
            </p>
          </div>
        </div>
      </div>

      {/* Style for shimmer animation */}
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default LoginForm;