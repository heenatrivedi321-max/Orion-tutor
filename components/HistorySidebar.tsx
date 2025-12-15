
import React from 'react';
import { X, MessageSquare, Plus, Lock, Calendar, Clock, Crown, Download } from 'lucide-react';
import { ChatSession, UserTier } from '../types';
import { Tooltip } from './Tooltip';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (session: ChatSession) => void;
  onNewChat: () => void;
  userTier: UserTier;
  onUpgradeClick: () => void;
  onExportSession: (session: ChatSession) => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  userTier,
  onUpgradeClick,
  onExportSession
}) => {
  // Sorting sessions by date (newest first)
  const sortedSessions = [...sessions].sort((a, b) => b.timestamp - a.timestamp);

  // Group by date (Today, Yesterday, Older)
  const groupedSessions = sortedSessions.reduce((groups, session) => {
    const date = new Date(session.timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let key = 'Older';
    if (date.toDateString() === today.toDateString()) {
      key = 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      key = 'Yesterday';
    }

    if (!groups[key]) groups[key] = [];
    groups[key].push(session);
    return groups;
  }, {} as Record<string, ChatSession[]>);

  const groupOrder = ['Today', 'Yesterday', 'Older'];

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Panel */}
      <div className={`
        fixed top-0 left-0 h-full w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <MessageSquare size={20} className="text-indigo-600" />
            History
          </h2>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-4">
          <Tooltip content="Start a fresh conversation topic" position="bottom">
            <button
                onClick={() => {
                onNewChat();
                onClose(); // Optional: close sidebar on new chat
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-all shadow-sm shadow-indigo-200 active:scale-95"
            >
                <Plus size={18} />
                New Chat
            </button>
          </Tooltip>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-thin">
          {userTier === 'free' ? (
            <div className="flex flex-col items-center justify-center h-64 text-center p-6 space-y-4">
               <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                  <Lock size={32} />
               </div>
               <div>
                 <h3 className="font-semibold text-slate-800">History is locked</h3>
                 <p className="text-sm text-slate-500 mt-2">Upgrade to Pro to save unlimited conversations and revisit past problems.</p>
               </div>
               <Tooltip content="Unlock history, streaks, and more!" position="top">
                <button 
                    onClick={() => {
                    onUpgradeClick();
                    onClose();
                    }}
                    className="flex items-center gap-2 text-sm font-semibold text-amber-600 bg-amber-50 px-4 py-2 rounded-lg hover:bg-amber-100 transition-colors"
                >
                    <Crown size={14} className="fill-current" />
                    Unlock History
                </button>
               </Tooltip>
            </div>
          ) : sortedSessions.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
              <p className="text-sm">No saved sessions yet.</p>
              <p className="text-xs mt-1">Start chatting to save history.</p>
            </div>
          ) : (
            <div className="space-y-6 px-2">
              {groupOrder.map(group => {
                const groupSessions = groupedSessions[group];
                if (!groupSessions || groupSessions.length === 0) return null;

                return (
                  <div key={group}>
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
                      {group}
                    </h3>
                    <div className="space-y-1">
                      {groupSessions.map(session => (
                        <button
                          key={session.id}
                          onClick={() => {
                            onSelectSession(session);
                            onClose();
                          }}
                          className={`
                            w-full text-left p-3 rounded-lg text-sm transition-all duration-200 group relative
                            hover:scale-[1.02] hover:shadow-md
                            ${currentSessionId === session.id 
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm' 
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'}
                          `}
                        >
                          <div className="flex justify-between items-start">
                            <div className="font-medium truncate pr-4 flex-1">
                              {session.title || 'Untitled Session'}
                            </div>
                            
                            {/* Export Button (Visible on Hover for Ultimate) */}
                            {userTier === 'ultimate' && (
                                <div 
                                    role="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onExportSession(session);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-600 transition-opacity"
                                    title="Export PDF"
                                >
                                    <Download size={14} />
                                </div>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-3 mt-1.5 text-xs opacity-60">
                            <span className="flex items-center gap-1">
                              <Clock size={10} />
                              {new Date(session.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare size={10} />
                              {session.messages.filter(m => m.role === 'user').length} queries
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 text-center">
            {userTier === 'free' ? 'Free Plan' : `${userTier === 'pro' ? 'Pro' : 'Ultimate'} Plan Active`}
        </div>
      </div>
    </>
  );
};