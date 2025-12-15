import React, { useState, useEffect } from 'react';
import { User, GraduationCap, Volume2, Square, Lock, CheckCircle, Youtube, ExternalLink, Download, HelpCircle } from 'lucide-react';
import { ChatMessage } from '../types';
import { Tooltip } from './Tooltip';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  onExport?: (message: ChatMessage) => void;
  onWhy?: (message: ChatMessage) => void;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({ message, onExport, onWhy }) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system-upsell';
  const isCorrect = message.isCorrectAnswer;
  
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const updateVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    updateVoices();
    window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', updateVoices);
  }, []);

  useEffect(() => {
    return () => {
      if (isSpeaking) window.speechSynthesis.cancel();
    };
  }, [isSpeaking]);

  const getSpeakableText = (text: string) => {
    let cleanText = text.replace(/```svg[\s\S]*?```/g, 'Visual aid generated.');
    cleanText = cleanText.replace(/```[\s\S]*?```/g, '');
    cleanText = cleanText.replace(/[*#_`]/g, ''); // Strip markdown chars
    cleanText = cleanText.replace(/\$\$([\s\S]*?)\$\$/g, ' equation ');
    cleanText = cleanText.replace(/\$([\s\S]*?)\$/g, ' variable ');
    return cleanText;
  };

  const handleSpeak = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      window.speechSynthesis.cancel();
      const text = getSpeakableText(message.text);
      const utterance = new SpeechSynthesisUtterance(text);
      
      const preferredVoice = 
        voices.find(v => v.name.includes('Google UK English Male')) || 
        voices.find(v => v.name.includes('Microsoft David')) || 
        voices.find(v => v.name.includes('Daniel')) ||
        voices.find(v => v.name.toLowerCase().includes('male')) ||
        voices.find(v => v.lang === 'en-US') || 
        voices[0];
                             
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 0.95; 
      utterance.pitch = 1.0; 
      utterance.volume = 1.0;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  // --- RENDERING LOGIC ---

  const renderMath = (text: string) => {
      if (!window.katex) return <span className="font-mono">{text}</span>;
      try {
          const isBlock = text.startsWith('$$');
          const formula = isBlock ? text.slice(2, -2) : text.slice(1, -1);
          const html = window.katex.renderToString(formula, { displayMode: isBlock, throwOnError: false });
          return <span dangerouslySetInnerHTML={{ __html: html }} className={isBlock ? "block my-2 overflow-x-auto" : ""} />;
      } catch (e) {
          return <span className="text-red-500 text-xs font-mono">{text}</span>;
      }
  };

  const renderMarkdownText = (text: string) => {
      // Split by Bold (**...** or __...__)
      const parts = text.split(/(\*\*.*?\*\*|__.*?__)/g);
      return parts.map((part, i) => {
          if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
              return <strong key={i}>{part.slice(2, -2)}</strong>;
          }
          // Split by Italic (*...* or _..._)
          const italicParts = part.split(/(\*.*?\*|_.*?_)/g);
          return italicParts.map((sub, j) => {
               // Only treat as italic if it looks like a pair and isn't part of math 
               if ((sub.startsWith('*') && sub.endsWith('*') && sub.length > 2) || (sub.startsWith('_') && sub.endsWith('_') && sub.length > 2)) {
                   return <em key={`${i}-${j}`}>{sub.slice(1, -1)}</em>;
               }
               // Code snippets (`...`)
               const codeParts = sub.split(/(`.*?`)/g);
               return codeParts.map((subCode, k) => {
                   if (subCode.startsWith('`') && subCode.endsWith('`') && subCode.length > 2) {
                       return <code key={`${i}-${j}-${k}`} className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded text-xs font-mono">{subCode.slice(1, -1)}</code>;
                   }
                   return <span key={`${i}-${j}-${k}`}>{subCode}</span>;
               });
          });
      });
  };

  const renderLine = (line: string, key: number) => {
      // Check for headers
      if (line.startsWith('### ')) {
          return <h3 key={key} className="text-sm font-bold mt-3 mb-1 text-indigo-700">{renderMarkdownText(line.slice(4))}</h3>;
      }
      if (line.startsWith('## ')) {
          return <h2 key={key} className="text-base font-bold mt-4 mb-2 text-slate-800">{renderMarkdownText(line.slice(3))}</h2>;
      }
      if (line.startsWith('# ')) {
          return <h1 key={key} className="text-lg font-bold mt-4 mb-2 text-slate-900">{renderMarkdownText(line.slice(2))}</h1>;
      }
      // Check for bullets
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
           const content = line.trim().replace(/^[-*]\s+/, '');
           return (
              <div key={key} className="flex gap-2 ml-2 my-1">
                  <span className="text-slate-400">•</span>
                  <span>{renderRichText(content)}</span>
              </div>
           );
      }
      
      // Check for numbered lists
      if (/^\d+\.\s/.test(line.trim())) {
           const content = line.trim().replace(/^\d+\.\s+/, '');
           const number = line.trim().match(/^\d+\./)?.[0];
           return (
              <div key={key} className="flex gap-2 ml-2 my-1">
                  <span className="text-slate-400 font-medium min-w-[1.5em]">{number}</span>
                  <span>{renderRichText(content)}</span>
              </div>
           );
      }

      return <div key={key} className="min-h-[1.5em]">{renderRichText(line)}</div>;
  };

  const renderRichText = (text: string) => {
      // Split by LaTeX math blocks ($$...$$ or $...$)
      // Capture delimiters in regex to preserve them for identification
      const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
      
      return parts.map((part, index) => {
          if (part.startsWith('$')) {
              return <React.Fragment key={index}>{renderMath(part)}</React.Fragment>;
          }
          // If not math, render as markdown text
          return <React.Fragment key={index}>{renderMarkdownText(part)}</React.Fragment>;
      });
  };

  const renderContent = (fullText: string) => {
      // 1. Split by SVG Code Blocks
      const chunks = fullText.split(/(```svg[\s\S]*?```)/g);
      
      return chunks.map((chunk, i) => {
          if (chunk.startsWith('```svg')) {
              const svgContent = chunk.replace(/^```svg\s*/, '').replace(/```$/, '');
              return (
                  <div key={i} className="my-3 p-4 bg-white rounded-lg border border-slate-200 shadow-sm flex justify-center items-center overflow-x-auto">
                      <div className="w-full max-w-[300px]" dangerouslySetInnerHTML={{ __html: svgContent }} />
                  </div>
              );
          }
          
          if (!chunk) return null;

          // 2. Process text lines (handling headers, lists, etc.)
          const lines = chunk.split('\n');
          return (
              <div key={i}>
                  {lines.map((line, lineIdx) => renderLine(line, lineIdx))}
              </div>
          );
      });
  };

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} mb-6 group`}>
      <div className={`flex flex-col gap-2 max-w-[85%] md:max-w-[70%] items-${isUser ? 'end' : 'start'}`}>
      
      <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`
          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center relative
          ${isUser 
            ? 'bg-slate-200 text-slate-600' 
            : isSystem 
              ? 'bg-amber-100 text-amber-600 border border-amber-200' 
              : isCorrect
                ? 'bg-green-600 text-white shadow-lg shadow-green-200 ring-2 ring-green-100 ring-offset-2'
                : 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'}
        `}>
          {isUser ? <User size={16} /> : isSystem ? <Lock size={16} /> : isCorrect ? <CheckCircle size={18} /> : <GraduationCap size={18} />}
          
          {/* Subtle glow for correct answer avatar */}
          {isCorrect && <div className="absolute inset-0 bg-green-400 rounded-full animate-ping opacity-20 duration-1000"></div>}
        </div>

        {/* Bubble */}
        <div className={`
          flex flex-col gap-2 p-4 rounded-2xl text-[15px] leading-relaxed shadow-sm relative transition-all duration-500
          ${isUser 
            ? 'bg-white text-slate-800 rounded-tr-none border border-slate-100' 
            : isSystem
              ? 'bg-amber-50 text-slate-800 rounded-tl-none border border-amber-100'
              : isCorrect
                ? 'bg-green-50 text-slate-800 rounded-tl-none border border-green-200 shadow-green-100'
                : 'bg-indigo-50/80 text-slate-800 rounded-tl-none border border-indigo-100'}
        `}>
          {/* Success Badge */}
          {isCorrect && (
              <div className="absolute -top-2.5 -right-2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm animate-in zoom-in slide-in-from-bottom-2">
                  Correct!
              </div>
          )}

          {message.image && (
            <div className="mb-2 rounded-lg overflow-hidden border border-black/5 shadow-sm max-w-sm bg-white">
              <img src={message.image} alt="Upload" className="w-full h-auto object-cover max-h-[300px]" />
            </div>
          )}
          
          {/* Content */}
          <div className="w-full overflow-hidden break-words">
            {isUser ? message.text : renderContent(message.text)}
          </div>

          {/* Footer Metadata & Actions */}
          <div className={`flex items-center mt-1 ${isUser ? 'justify-end' : 'justify-between'}`}>
              
              {!isUser && !isSystem && (
                <div className="flex items-center gap-1">
                   <Tooltip content={isSpeaking ? "Stop Speaking" : "Read Aloud"} position="right">
                    <button 
                        onClick={handleSpeak}
                        className={`p-1.5 rounded-full transition-colors opacity-0 group-hover:opacity-100 ${isCorrect ? 'text-green-600 hover:bg-green-100' : 'text-indigo-400 hover:text-indigo-700 hover:bg-indigo-100/50'}`}
                    >
                        {isSpeaking ? <Square size={14} className="fill-current" /> : <Volume2 size={16} />}
                    </button>
                  </Tooltip>
                  
                  {/* Export PDF Button */}
                  <Tooltip content="Export Solution (Pro)" position="right">
                    <button 
                        onClick={() => onExport?.(message)}
                        className={`p-1.5 rounded-full transition-colors opacity-0 group-hover:opacity-100 ${isCorrect ? 'text-green-600 hover:bg-green-100' : 'text-indigo-400 hover:text-indigo-700 hover:bg-indigo-100/50'}`}
                    >
                        <Download size={16} />
                    </button>
                  </Tooltip>

                  {/* Why Button */}
                  <Tooltip content="Explain reasoning" position="right">
                    <button 
                        onClick={() => onWhy?.(message)}
                        className={`flex items-center gap-1 px-2 py-1 rounded-full transition-colors text-xs font-medium opacity-0 group-hover:opacity-100 ${isCorrect ? 'text-green-600 hover:bg-green-100' : 'text-indigo-500 hover:bg-indigo-100 hover:text-indigo-700'}`}
                    >
                        <HelpCircle size={14} />
                        <span className="hidden sm:inline">Why?</span>
                    </button>
                  </Tooltip>
                </div>
              )}

              <div className="text-[10px] opacity-40 select-none">
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
          </div>
        </div>
      </div>

      {/* YouTube Recommendations (Outside bubble but aligned) */}
      {message.youtubeVideos && message.youtubeVideos.length > 0 && (
          <div className="ml-11 max-w-[85%] md:max-w-[70%] animate-in fade-in slide-in-from-top-2">
              <div className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <Youtube size={14} className="text-red-600 fill-red-600" />
                  Recommended Videos
              </div>
              <div className="flex flex-col gap-2">
                  {message.youtubeVideos.map((video) => (
                      <a 
                        key={video.id}
                        href={`https://www.youtube.com/watch?v=${video.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-3 p-2 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:scale-[1.01] transition-all group/video"
                      >
                          <div className="relative w-24 h-16 bg-slate-100 rounded-lg overflow-hidden shrink-0">
                                <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/10 group-hover/video:bg-black/0 transition-colors flex items-center justify-center">
                                    <div className="w-6 h-6 bg-white/90 rounded-full flex items-center justify-center shadow-sm">
                                        <div className="w-0 h-0 border-t-[3px] border-t-transparent border-l-[6px] border-l-red-600 border-b-[3px] border-b-transparent ml-0.5"></div>
                                    </div>
                                </div>
                          </div>
                          <div className="flex-1 min-w-0 py-0.5">
                                <h4 className="text-sm font-semibold text-slate-800 line-clamp-2 leading-tight group-hover/video:text-indigo-600 transition-colors">
                                    {video.title}
                                </h4>
                                <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-500">
                                    <span>{video.channelTitle}</span>
                                    <ExternalLink size={10} />
                                </div>
                          </div>
                      </a>
                  ))}
              </div>
          </div>
      )}
      
      </div>
    </div>
  );
};