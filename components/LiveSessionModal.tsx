import React, { useEffect, useRef, useState } from 'react';
import { MicOff, PhoneOff, RefreshCw, Activity } from 'lucide-react';
import { LiveSession } from '../services/geminiService';

interface LiveSessionModalProps {
  onClose: () => void;
}

export const LiveSessionModal: React.FC<LiveSessionModalProps> = ({ onClose }) => {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [volume, setVolume] = useState(0);
  const sessionRef = useRef<LiveSession | null>(null);
  
  const connect = () => {
    setStatus('connecting');
    const session = new LiveSession();
    sessionRef.current = session;

    session.onStatusChange = (newStatus) => {
        if (newStatus === 'disconnected') {
            onClose();
        } else if (newStatus === 'connected' || newStatus === 'connecting' || newStatus === 'error') {
            setStatus(newStatus);
        }
    };

    session.onAudioLevel = (level) => {
        // Direct volume update for responsiveness (level is 0-1)
        setVolume(level); 
    };

    session.connect();
  };

  useEffect(() => {
    connect();

    return () => {
      sessionRef.current?.disconnect();
    };
  }, []); 

  const handleEndCall = () => {
    sessionRef.current?.disconnect();
    onClose();
  };

  const handleRetry = () => {
    sessionRef.current?.disconnect();
    connect();
  };

  // Helper to render dynamic bars
  const renderVisualizerBars = () => {
      const bars = [1, 2, 3, 4, 5];
      return (
        <div className="flex items-center justify-center gap-1.5 h-24">
            {bars.map((i) => {
                // Calculate height based on volume with some variance per bar for "waveform" look
                // Center bar (3) is tallest, edges are shorter
                let multiplier = 1;
                if (i === 1 || i === 5) multiplier = 0.4;
                if (i === 2 || i === 4) multiplier = 0.7;
                
                // Base height + dynamic height
                // Min height 10%, Max height 100%
                const heightPercent = Math.max(10, Math.min(100, volume * 100 * multiplier * 1.5 + 10));
                
                return (
                    <div 
                        key={i}
                        className="w-4 bg-white rounded-full transition-all duration-75 ease-out shadow-[0_0_10px_rgba(255,255,255,0.3)]"
                        style={{ 
                            height: `${status === 'connected' ? heightPercent : 10}%`,
                            opacity: status === 'connected' ? 0.9 : 0.3
                        }}
                    />
                );
            })}
        </div>
      );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/95 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="flex flex-col items-center gap-12 text-white w-full max-w-md p-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">Live Tutor</h2>
            <p className="text-slate-400">
                {status === 'connecting' && 'Connecting to Gemini...'}
                {status === 'connected' && 'Listening & Speaking...'}
                {status === 'error' && 'Connection failed'}
            </p>
        </div>

        {/* Visualizer Area */}
        <div className="relative h-64 w-full flex items-center justify-center">
            
            {/* Background Glow */}
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl transition-opacity duration-500 ${status === 'connected' ? 'opacity-100' : 'opacity-0'}`}></div>

            {/* Main Visualizer */}
            <div className="relative z-10 flex flex-col items-center justify-center gap-6">
                 
                 {/* Connection Spinner */}
                 {status === 'connecting' && (
                     <div className="relative">
                        <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                     </div>
                 )}

                 {/* Error Icon */}
                 {status === 'error' && (
                     <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 border-2 border-red-500/30">
                        <MicOff size={32} />
                     </div>
                 )}

                 {/* Active Waveform */}
                 {status === 'connected' && (
                     <div className="flex flex-col items-center gap-4">
                        {renderVisualizerBars()}
                        
                        {/* Status Label (Voice Activity) */}
                        <div className={`flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-white/5 border border-white/10 transition-colors ${volume > 0.1 ? 'text-indigo-300 border-indigo-500/30' : 'text-slate-500'}`}>
                             <Activity size={12} className={volume > 0.1 ? "animate-pulse" : ""} />
                             <span>{volume > 0.1 ? 'Voice Active' : 'Idle'}</span>
                        </div>
                     </div>
                 )}
            </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-6">
            {status === 'error' ? (
                 <button 
                    onClick={handleRetry}
                    className="group flex flex-col items-center gap-2"
                 >
                    <div className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors">
                        <RefreshCw size={24} />
                    </div>
                    <span className="text-xs text-slate-400 font-medium">Retry</span>
                </button>
            ) : null}

            <button 
                onClick={handleEndCall}
                className="group flex flex-col items-center gap-2"
            >
                <div className="w-14 h-14 rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center transition-colors border border-red-500/20 shadow-lg shadow-red-900/20">
                    <PhoneOff size={24} />
                </div>
                <span className="text-xs text-slate-400 font-medium group-hover:text-red-400">End Call</span>
            </button>
        </div>

        <div className="text-center max-w-xs text-xs text-slate-500 leading-relaxed">
            {status === 'error' 
                ? "Please ensure microphone permissions are allowed and try again."
                : "Speak naturally. The AI uses real-time audio analysis to listen and respond instantly."
            }
        </div>
      </div>
    </div>
  );
};