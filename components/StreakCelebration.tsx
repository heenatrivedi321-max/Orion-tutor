import React, { useEffect, useState } from 'react';
import { Flame, CheckCircle, Trophy, X, Star } from 'lucide-react';

interface StreakCelebrationProps {
  streak: number;
  onClose: () => void;
}

export const StreakCelebration: React.FC<StreakCelebrationProps> = ({ streak, onClose }) => {
  const [showConfetti, setShowConfetti] = useState(false);

  // Determine next milestone
  const milestones = [3, 7, 14, 30, 50, 100, 365];
  const nextMilestone = milestones.find(m => m > streak) || (streak + 10);
  
  // Progress to next milestone
  // Using a visual percentage relative to 0 for simplicity, or we could scale it between prev and next.
  // Visual scaling: 0 to nextMilestone
  const progressPercent = Math.min(100, Math.max(5, (streak / nextMilestone) * 100));

  useEffect(() => {
    // Play a simple success sound if available
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3');
    audio.volume = 0.5;
    audio.play().catch(e => console.log("Audio play blocked", e));
    
    setShowConfetti(true);

    // Auto close after 6 seconds
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [onClose]);

  // Generate confetti pieces
  const confettiPieces = Array.from({ length: 40 }).map((_, i) => ({
    id: i,
    left: Math.random() * 100 + '%',
    animationDelay: Math.random() * 0.5 + 's',
    backgroundColor: ['#fca5a5', '#fcd34d', '#86efac', '#93c5fd', '#d8b4fe', '#ffffff'][Math.floor(Math.random() * 6)],
    size: Math.random() * 6 + 4 + 'px'
  }));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/95 backdrop-blur-md animate-in fade-in duration-300 overflow-hidden">
      
      {/* CSS for custom animations */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fall {
            0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
            100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
        @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
        }
        .animate-fall {
            animation-name: fall;
            animation-timing-function: linear;
            animation-fill-mode: forwards;
        }
      `}} />

      {/* Confetti Overlay */}
      {showConfetti && (
         <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {confettiPieces.map((p) => (
                <div 
                    key={p.id}
                    className="absolute rounded-sm animate-fall"
                    style={{
                        left: p.left,
                        top: '-20px',
                        width: p.size,
                        height: p.size,
                        backgroundColor: p.backgroundColor,
                        animationDuration: `${2 + Math.random() * 2}s`,
                        animationDelay: p.animationDelay
                    }}
                />
            ))}
         </div>
      )}

      <div className="relative w-full max-w-sm p-8 text-center z-10">
        <button 
            onClick={onClose}
            className="absolute top-0 right-0 p-2 text-white/40 hover:text-white transition-colors"
        >
            <X size={24} />
        </button>

        <div className="flex flex-col items-center gap-8 animate-in zoom-in slide-in-from-bottom-10 duration-700">
            
            {/* Visual Icon Group */}
            <div className="relative">
                {/* Background Glows */}
                <div className="absolute inset-0 bg-orange-500 blur-3xl opacity-30 animate-pulse rounded-full"></div>
                <div className="absolute -inset-10 bg-gradient-to-tr from-yellow-500/20 to-purple-500/20 rounded-full blur-2xl animate-spin-slow" style={{ animationDuration: '10s' }}></div>

                {/* Main Icon Circle */}
                <div className="relative z-10 w-36 h-36 bg-gradient-to-br from-orange-400 via-orange-500 to-red-600 rounded-full flex items-center justify-center shadow-2xl shadow-orange-500/40 ring-4 ring-white/10 ring-offset-4 ring-offset-slate-900">
                    <Flame size={72} className="text-white fill-white animate-bounce drop-shadow-md" style={{ animationDuration: '2s' }} />
                </div>
                
                {/* Floating Trophy Badge */}
                <div className="absolute -top-2 -right-4 bg-gradient-to-r from-yellow-300 to-yellow-500 text-yellow-900 rounded-full p-3 border-4 border-slate-900 shadow-xl animate-bounce" style={{ animationDelay: '0.5s' }}>
                    <Trophy size={28} className="fill-yellow-100" />
                </div>
            </div>

            {/* Text Content */}
            <div className="space-y-1">
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white via-orange-100 to-orange-200 uppercase tracking-tight drop-shadow-sm">
                    Streak on Fire!
                </h2>
                <div className="flex items-baseline justify-center gap-2">
                    <span className="text-6xl font-extrabold text-white tracking-tighter drop-shadow-xl">{streak}</span>
                    <span className="text-2xl font-bold text-white/60 uppercase tracking-wide">Days</span>
                </div>
            </div>

            {/* Progress / Milestone Card */}
            <div className="w-full space-y-4 bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-inner">
                
                <div className="flex items-center justify-between text-xs font-bold text-white/60 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5"><CheckCircle size={14} className="text-emerald-400" /> Active</span>
                    <span className="flex items-center gap-1.5 text-yellow-400">
                        Next Goal: {nextMilestone} <Star size={12} className="fill-current" />
                    </span>
                </div>

                {/* Progress Bar Container */}
                <div className="relative h-5 bg-slate-800/50 rounded-full overflow-hidden shadow-inner border border-white/5">
                    {/* Bar */}
                    <div 
                        className="absolute left-0 top-0 h-full bg-gradient-to-r from-orange-500 to-yellow-500 rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(249,115,22,0.6)]"
                        style={{ width: `${progressPercent}%` }}
                    >
                         {/* Shimmer Overlay */}
                         <div className="absolute top-0 left-0 w-full h-full bg-white/20 skew-x-[-20deg]" style={{ animation: 'shimmer 2s infinite linear' }}></div>
                    </div>
                </div>
                
                <p className="text-center text-sm text-white/80 font-medium">
                    {nextMilestone - streak} more day{nextMilestone - streak !== 1 ? 's' : ''} to reach a <span className="text-yellow-400 font-bold">{nextMilestone}-day streak!</span>
                </p>
            </div>

            {/* Continue Button */}
            <button 
                onClick={onClose}
                className="w-full py-4 bg-white text-orange-600 font-extrabold rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 group"
            >
                <span>Keep it going</span>
                <Flame size={20} className="fill-current group-hover:scale-110 transition-transform" />
            </button>
        </div>
      </div>
    </div>
  );
};