
import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { UserProfile } from '../types';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState<'name' | 'username' | 'success'>('name');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus input on mount and step change
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [step]);

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter a valid name.');
      return;
    }
    setError('');
    setStep('username');
  };

  const handleUsernameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Auto-format: remove spaces, lowercase
    let cleanUsername = username.trim().replace(/\s+/g, '_');
    
    if (cleanUsername.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    
    setError('');
    setUsername(cleanUsername);
    setStep('success');
    
    // Auto-complete after delay
    setTimeout(() => {
      onComplete({ name: name.trim(), username: cleanUsername });
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md mx-auto transition-all duration-500 ease-in-out">
        
        {/* Step 1: Name */}
        {step === 'name' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
            <div className="space-y-2 text-center">
              <div className="inline-block p-2 bg-indigo-50 rounded-xl mb-4">
                 <span className="text-2xl">👋</span>
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Welcome to Orion Tutor</h1>
              <p className="text-slate-500 text-lg">Let's get you started.</p>
            </div>

            <form onSubmit={handleNameSubmit} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="name" className="block text-sm font-medium text-slate-700 ml-1">
                  What's your name?
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-4 bg-white border-2 border-slate-200 rounded-2xl text-lg focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50 hover:border-indigo-300 transition-all duration-200 placeholder-slate-300"
                  placeholder="e.g. Arjun"
                  autoComplete="off"
                />
                {error && <p className="text-red-500 text-sm ml-1 animate-pulse">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={!name.trim()}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-semibold text-lg hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group shadow-lg shadow-indigo-200"
              >
                Continue
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </div>
        )}

        {/* Step 2: Username */}
        {step === 'username' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
            <div className="space-y-2 text-center">
              <h1 className="text-2xl font-bold text-slate-900">Nice to meet you, {name}!</h1>
              <p className="text-slate-500 text-lg">Now choose a username.</p>
            </div>

            <form onSubmit={handleUsernameSubmit} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="username" className="block text-sm font-medium text-slate-700 ml-1">
                  Pick a username people can know you by
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">@</span>
                  <input
                    ref={inputRef}
                    type="text"
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '_'))}
                    className="w-full pl-9 pr-4 py-4 bg-white border-2 border-slate-200 rounded-2xl text-lg focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50 hover:border-indigo-300 transition-all duration-200 placeholder-slate-300 font-mono"
                    placeholder="username"
                    autoComplete="off"
                    autoCapitalize="none"
                  />
                </div>
                <p className="text-xs text-slate-400 ml-1">No spaces allowed. Min 3 characters.</p>
                {error && <p className="text-red-500 text-sm ml-1 animate-pulse">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={username.length < 3}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-semibold text-lg hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group shadow-lg shadow-indigo-200"
              >
                Confirm
                <Check size={20} className="group-hover:scale-110 transition-transform" />
              </button>
            </form>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 'success' && (
          <div className="animate-in zoom-in duration-500 text-center space-y-6">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Check size={40} className="stroke-[3]" />
            </div>
            <div className="space-y-2">
                <h1 className="text-3xl font-bold text-slate-900">Great choice 👍</h1>
                <p className="text-slate-600 text-lg">
                    Awesome, <span className="font-semibold text-slate-900">{name}</span> (<span className="font-mono text-indigo-600">@{username}</span>) — you're all set!
                </p>
            </div>
            <div className="pt-8">
                <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
                <p className="text-sm text-slate-400 mt-3">Entering Orion Tutor...</p>
            </div>
          </div>
        )}

      </div>
      
      {/* Footer minimal */}
      <div className="fixed bottom-6 text-center w-full text-slate-300 text-xs">
        Powered by Gemini 3 Pro
      </div>
    </div>
  );
};
