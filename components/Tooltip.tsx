import React from 'react';

interface TooltipProps {
  children: React.ReactNode;
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  disabled?: boolean;
}

export const Tooltip: React.FC<TooltipProps> = ({ 
  children, 
  content, 
  position = 'top',
  disabled = false 
}) => {
  if (disabled || !content) return <>{children}</>;

  const positionClasses = {
    top: 'bottom-full mb-2 left-1/2 -translate-x-1/2',
    bottom: 'top-full mt-2 left-1/2 -translate-x-1/2',
    left: 'right-full mr-2 top-1/2 -translate-y-1/2',
    right: 'left-full ml-2 top-1/2 -translate-y-1/2',
  };

  return (
    <div className="group relative flex items-center justify-center z-50">
      {children}
      <div className={`
        absolute ${positionClasses[position]}
        hidden group-hover:block
        px-2.5 py-1.5
        bg-slate-800 text-white text-xs font-medium
        rounded-lg shadow-xl
        whitespace-nowrap
        pointer-events-none
        animate-in fade-in zoom-in-95 duration-200
        z-[100]
      `}>
        {content}
        {/* Triangle pointer */}
        <div className={`
          absolute w-2 h-2 bg-slate-800 rotate-45
          ${position === 'top' ? '-bottom-1 left-1/2 -translate-x-1/2' : ''}
          ${position === 'bottom' ? '-top-1 left-1/2 -translate-x-1/2' : ''}
          ${position === 'left' ? '-right-1 top-1/2 -translate-y-1/2' : ''}
          ${position === 'right' ? '-left-1 top-1/2 -translate-y-1/2' : ''}
        `} />
      </div>
    </div>
  );
};