import React from 'react';
import { Sparkles, Brain } from 'lucide-react';

export const ThinkingIndicator: React.FC = () => {
  return (
    <div className="flex items-start gap-3 p-4 bg-white/50 rounded-2xl animate-pulse w-fit max-w-[80%]">
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
            <Brain size={16} />
        </div>
        <div className="flex flex-col gap-2 pt-1">
            <div className="flex items-center gap-2 text-indigo-600 font-medium text-sm">
                <Sparkles size={14} className="animate-spin-slow" />
                <span>Deeply analyzing problem...</span>
            </div>
            <div className="h-2 w-32 bg-indigo-100 rounded-full"></div>
            <div className="h-2 w-24 bg-indigo-100 rounded-full"></div>
        </div>
    </div>
  );
};
