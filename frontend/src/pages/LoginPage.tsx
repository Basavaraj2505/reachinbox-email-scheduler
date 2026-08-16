import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { ShieldCheck, Zap, Server, Clock, ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, devLogin } = useAuth();
  const { error } = useToast();
  const [devEmail, setDevEmail] = useState('developer@reachinbox.ai');
  const [isDevLoggingIn, setIsDevLoggingIn] = useState(false);

  const handleDevLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDevLoggingIn(true);
    try {
      await devLogin(devEmail);
    } catch (err: any) {
      error(err.message || 'Developer login failed');
    } finally {
      setIsDevLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background glowing gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-tr from-indigo-600/20 via-violet-600/15 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 text-center">
        {/* Brand Icon */}
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-2xl shadow-indigo-600/40 border border-indigo-400/30 mb-6">
          <svg
            className="w-7 h-7 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>

        <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          ReachInbox
        </h2>
        <p className="mt-2 text-sm text-slate-400 max-w-sm mx-auto">
          Production-grade distributed email job scheduler powered by BullMQ delayed jobs & Redis
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="glass-panel py-8 px-6 sm:px-10 rounded-3xl shadow-2xl border border-slate-800 space-y-6">
          {/* Primary Real Google OAuth Button */}
          <div>
            <button
              onClick={loginWithGoogle}
              className="w-full flex items-center justify-center gap-3 px-4 py-3.5 border border-slate-700 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 font-semibold shadow-lg hover:border-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 active:scale-[0.98]"
            >
              {/* Google G Logo SVG */}
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-900 px-3 text-slate-500 font-semibold tracking-wider">
                Dev & Local Testing
              </span>
            </div>
          </div>

          {/* Quick Dev Login Form */}
          <form onSubmit={handleDevLogin} className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Development Test Account
              </label>
              <input
                type="email"
                value={devEmail}
                onChange={(e) => setDevEmail(e.target.value)}
                placeholder="developer@reachinbox.ai"
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              loading={isDevLoggingIn}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full text-xs"
            >
              One-Click Developer Login
            </Button>
          </form>

          {/* Architecture Highlights Pill Badges */}
          <div className="pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-950/40 border border-slate-800/60">
              <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>Zero-Cron Delayed Jobs</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-950/40 border border-slate-800/60">
              <Server className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Multi-Sender Pool</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-950/40 border border-slate-800/60">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span>Atomic Idempotency</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-950/40 border border-slate-800/60">
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Redis Rate Limits</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
