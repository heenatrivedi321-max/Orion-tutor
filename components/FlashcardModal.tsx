import React, { useState, useRef } from 'react';
import { X, Upload, FileText, Image as ImageIcon, Youtube, Loader2, RefreshCw, ChevronLeft, ChevronRight, BookOpen, Layers } from 'lucide-react';
import { Flashcard } from '../types';
import { generateFlashcards } from '../services/geminiService';
import { Tooltip } from './Tooltip';

interface FlashcardModalProps {
  onClose: () => void;
}

export const FlashcardModal: React.FC<FlashcardModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'topic' | 'pdf' | 'image' | 'youtube'>('topic');
  const [inputText, setInputText] = useState('');
  const [imageFile, setImageFile] = useState<{file: File, preview: string} | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- PDF EXTRACTION LOGIC ---
  const extractTextFromPDF = async (file: File): Promise<string> => {
    if (!window.pdfjsLib) return "";
    
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    // Limit to first 5 pages to avoid token limits and performance issues
    const maxPages = Math.min(pdf.numPages, 5);
    
    for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += `--- Page ${i} ---\n${pageText}\n`;
    }
    return fullText;
  };

  const handleGenerate = async () => {
    if (loading) return;
    setLoading(true);
    setFlashcards([]);
    setCurrentIndex(0);
    setIsFlipped(false);

    try {
        let contentToProcess = inputText;
        let imageBase64 = undefined;

        if (activeTab === 'pdf' && pdfFile) {
            contentToProcess = await extractTextFromPDF(pdfFile);
        } else if (activeTab === 'image' && imageFile) {
            // Convert image to base64
            imageBase64 = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target?.result as string);
                reader.readAsDataURL(imageFile.file);
            });
            contentToProcess = "Generate flashcards from this image.";
        }

        const cards = await generateFlashcards(contentToProcess, activeTab, imageBase64);
        setFlashcards(cards);
    } catch (e) {
        console.error(e);
        alert("Failed to generate flashcards. Please try again.");
    } finally {
        setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (activeTab === 'pdf' && file.type === 'application/pdf') {
          setPdfFile(file);
      } else if (activeTab === 'image' && file.type.startsWith('image/')) {
          setImageFile({
              file,
              preview: URL.createObjectURL(file)
          });
      }
  };

  const renderInputScreen = () => (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Flashcard Studio</h2>
            <p className="text-slate-500 mt-1">Generate AI study cards from any source</p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center gap-2 mb-8 bg-slate-100 p-1 rounded-xl w-fit mx-auto">
            {[
                { id: 'topic', label: 'Topic / Text', icon: FileText },
                { id: 'pdf', label: 'PDF', icon: BookOpen },
                { id: 'image', label: 'Image', icon: ImageIcon },
                { id: 'youtube', label: 'YouTube', icon: Youtube },
            ].map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => {
                        setActiveTab(tab.id as any);
                        setInputText('');
                        setPdfFile(null);
                        setImageFile(null);
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        activeTab === tab.id 
                        ? 'bg-white text-indigo-600 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                    }`}
                >
                    <tab.icon size={16} />
                    <span className="hidden sm:inline">{tab.label}</span>
                </button>
            ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col max-w-lg mx-auto w-full gap-4">
            
            {activeTab === 'topic' && (
                <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Paste your notes, a paragraph, or just type a math topic (e.g., 'Calculus Derivatives')..."
                    className="w-full h-40 p-4 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50/50 resize-none transition-all outline-none"
                />
            )}

            {activeTab === 'youtube' && (
                <div className="space-y-2">
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Paste YouTube Video URL..."
                        className="w-full p-4 rounded-xl border-2 border-slate-200 focus:border-indigo-500 outline-none"
                    />
                    <div className="text-xs text-slate-400 px-1">
                        AI will generate cards based on the video topic.
                    </div>
                </div>
            )}

            {(activeTab === 'pdf' || activeTab === 'image') && (
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-40 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/50 transition-all gap-2"
                >
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept={activeTab === 'pdf' ? "application/pdf" : "image/*"}
                        onChange={handleFileChange}
                    />
                    
                    {activeTab === 'pdf' && pdfFile ? (
                        <div className="flex flex-col items-center text-indigo-600">
                            <BookOpen size={32} className="mb-2" />
                            <span className="font-semibold">{pdfFile.name}</span>
                        </div>
                    ) : activeTab === 'image' && imageFile ? (
                        <div className="relative w-full h-full p-2">
                            <img src={imageFile.preview} alt="Preview" className="w-full h-full object-contain rounded-lg" />
                        </div>
                    ) : (
                        <>
                            <Upload size={32} />
                            <span className="font-medium">Click to upload {activeTab === 'pdf' ? 'PDF' : 'Image'}</span>
                        </>
                    )}
                </div>
            )}

            <button
                onClick={handleGenerate}
                disabled={(!inputText && !pdfFile && !imageFile) || loading}
                className="mt-4 w-full py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
            >
                {loading ? <Loader2 size={20} className="animate-spin" /> : <Layers size={20} />}
                {loading ? 'Generating Cards...' : 'Generate Flashcards'}
            </button>
        </div>
    </div>
  );

  const renderStudyScreen = () => (
      <div className="flex flex-col h-full items-center justify-center animate-in zoom-in-95 duration-300">
          
          <div className="mb-6 flex items-center gap-4 text-sm font-medium text-slate-400">
             <span>Card {currentIndex + 1} of {flashcards.length}</span>
             <div className="h-1 w-24 bg-slate-200 rounded-full overflow-hidden">
                 <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${((currentIndex + 1) / flashcards.length) * 100}%` }}></div>
             </div>
          </div>

          <div className="relative w-full max-w-xl aspect-[3/2] perspective-1000 group cursor-pointer" onClick={() => setIsFlipped(!isFlipped)}>
             <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                 
                 {/* Front */}
                 <div className="absolute inset-0 backface-hidden bg-white rounded-3xl shadow-xl border border-slate-200 p-8 flex flex-col items-center justify-center text-center">
                    <div className="text-xs font-bold text-indigo-500 uppercase tracking-widest mb-4">Question</div>
                    <div className="text-xl md:text-2xl font-semibold text-slate-800 leading-relaxed">
                        {flashcards[currentIndex].front}
                    </div>
                    <div className="absolute bottom-6 text-slate-400 text-xs">Click to flip</div>
                 </div>

                 {/* Back */}
                 <div className="absolute inset-0 backface-hidden bg-indigo-600 rounded-3xl shadow-xl p-8 flex flex-col items-center justify-center text-center rotate-y-180">
                    <div className="text-xs font-bold text-indigo-200 uppercase tracking-widest mb-4">Answer</div>
                    <div className="text-lg md:text-xl font-medium text-white leading-relaxed">
                        {flashcards[currentIndex].back}
                    </div>
                 </div>
             </div>
          </div>

          <div className="flex items-center gap-4 mt-8">
              <button 
                onClick={() => {
                    if (currentIndex > 0) {
                        setCurrentIndex(prev => prev - 1);
                        setIsFlipped(false);
                    }
                }}
                disabled={currentIndex === 0}
                className="p-3 rounded-full bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                  <ChevronLeft size={24} />
              </button>

              <button 
                onClick={() => {
                   setFlashcards([]);
                   setActiveTab('topic');
                }}
                className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors font-medium text-sm flex items-center gap-2"
              >
                  <RefreshCw size={16} /> New Set
              </button>

              <button 
                onClick={() => {
                    if (currentIndex < flashcards.length - 1) {
                        setCurrentIndex(prev => prev + 1);
                        setIsFlipped(false);
                    }
                }}
                disabled={currentIndex === flashcards.length - 1}
                className="p-3 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                  <ChevronRight size={24} />
              </button>
          </div>
      </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col">
       <div className="flex-none p-4 flex justify-between items-center bg-white border-b border-slate-200">
           <div className="flex items-center gap-2 text-indigo-600 font-bold text-lg">
               <Layers size={24} />
               <span>Orion Flashcards</span>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
               <X size={24} className="text-slate-400" />
           </button>
       </div>

       <div className="flex-1 p-6 overflow-y-auto">
           {flashcards.length > 0 ? renderStudyScreen() : renderInputScreen()}
       </div>
    </div>
  );
};