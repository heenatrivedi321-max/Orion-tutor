import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, X, Paperclip, GraduationCap, Zap, Target, Mic, Crown, Calendar, Lightbulb, Flame, Menu, ClipboardList, CheckCircle, Bell, Layers } from 'lucide-react';
import { ChatMessage, LoadingState, Attachment, UserTier, UserProfile, ChatSession, ReminderConfig, YouTubeVideo } from './types';
import { sendMessageToGemini } from './services/geminiService';
import { searchYouTubeVideos } from './services/youtubeService';
import { ChatMessageBubble } from './components/ChatMessageBubble';
import { ThinkingIndicator } from './components/ThinkingIndicator';
import { LiveSessionModal } from './components/LiveSessionModal';
import { PricingModal } from './components/PricingModal';
import { ReminderModal } from './components/ReminderModal';
import { Onboarding } from './components/Onboarding';
import { HistorySidebar } from './components/HistorySidebar';
import { Tooltip } from './components/Tooltip';
import { StreakCelebration } from './components/StreakCelebration';
import { FlashcardModal } from './components/FlashcardModal';

const App: React.FC = () => {
  // --- STATE ---
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  
  // Modals & Sidebars
  const [isLiveOpen, setIsLiveOpen] = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [isFlashcardOpen, setIsFlashcardOpen] = useState(false);
  
  // User Data
  const [userTier, setUserTier] = useState<UserTier>('free');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [whyUsed, setWhyUsed] = useState(0); // Track "Why?" explanations
  const [streak, setStreak] = useState(0);
  const [isDailyTestDone, setIsDailyTestDone] = useState(false);
  
  // Interception State for Grade
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [isAskingGrade, setIsAskingGrade] = useState(false);
  
  // UI State
  const [showPracticeOptions, setShowPracticeOptions] = useState(false);

  // Session Data
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // --- STREAK & TEST LOGIC ---
  const checkDailyTestStatus = (username: string) => {
    const today = new Date().toISOString().split('T')[0];
    const key = `orion_last_test_${username}`;
    const lastTestDate = localStorage.getItem(key);
    setIsDailyTestDone(lastTestDate === today);
  };

  const markDailyTestComplete = () => {
    if (!userProfile) return;
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem(`orion_last_test_${userProfile.username}`, today);
    setIsDailyTestDone(true);
    setIsCelebrationOpen(true); // Trigger celebration
  };

  const updateStreak = (username: string): string => {
    const key = `orion_streak_${username}`;
    const stored = localStorage.getItem(key);
    const today = new Date().toISOString().split('T')[0];
    
    let newStreak = 1;
    let message = "";

    if (stored) {
        try {
            const data = JSON.parse(stored);
            const lastDate = data.lastDate;
            
            if (lastDate === today) {
                newStreak = data.count; // Already logged in today
            } else {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];
                
                if (lastDate === yesterdayStr) {
                    newStreak = data.count + 1;
                    message = `🔥 **Streak Ignited!**\n\nYou're on a ${newStreak}-day learning streak! Keep it up!`;
                } else {
                    newStreak = 1; // Broken streak or missed a day
                    message = `🔥 **Streak Reset**\n\nIt happens! Today is Day 1 of your new streak. Let's go!`;
                }
            }
        } catch (e) {
            newStreak = 1;
        }
    } else {
         message = `🔥 **Welcome to Day 1!**\n\nCome back tomorrow to build your learning streak.`;
    }

    localStorage.setItem(key, JSON.stringify({ count: newStreak, lastDate: today }));
    setStreak(newStreak);
    
    return message;
  };

  // --- REMINDER LOGIC ---
  const handleSaveReminder = (config: ReminderConfig) => {
    if (!userProfile) return;
    const updatedProfile = { ...userProfile, reminderConfig: config };
    setUserProfile(updatedProfile);
    localStorage.setItem('orion_user_profile', JSON.stringify(updatedProfile));
    setIsReminderOpen(false);

    // Prompt user for permission immediately if enabled
    if (config.enabled && Notification.permission === 'default') {
        Notification.requestPermission();
    }
  };

  useEffect(() => {
    // Logic to check every 30 seconds if it's time to notify
    const interval = setInterval(() => {
        if (!userProfile?.reminderConfig?.enabled) return;
        if (Notification.permission !== 'granted') return;

        const now = new Date();
        const config = userProfile.reminderConfig;
        
        // Check Day
        if (!config.days.includes(now.getDay())) return;

        // Check Time
        const currentHours = now.getHours();
        const currentMinutes = now.getMinutes();
        const [targetHours, targetMinutes] = config.time.split(':').map(Number);

        if (currentHours === targetHours && currentMinutes === targetMinutes) {
            // Check if we already notified today at this time to avoid duplicate alerts in the same minute
            const lastNotifiedKey = `orion_last_notif_${userProfile.username}`;
            const lastNotifiedVal = sessionStorage.getItem(lastNotifiedKey);
            const currentVal = `${now.toDateString()}-${config.time}`;

            if (lastNotifiedVal !== currentVal) {
                new Notification("Time to Study! 📚", {
                    body: `Hey ${userProfile.name}, keep your streak alive with a quick session on Orion!`,
                    icon: '/favicon.ico' // Assuming standard icon path
                });
                sessionStorage.setItem(lastNotifiedKey, currentVal);
            }
        }
    }, 30000); // Check every 30s

    return () => clearInterval(interval);
  }, [userProfile]);

  // --- SESSION LOGIC ---
  const loadSessions = (username: string) => {
    try {
      const stored = localStorage.getItem(`orion_sessions_${username}`);
      if (stored) {
        setSessions(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Error loading sessions", e);
    }
  };

  const saveSessions = (updatedSessions: ChatSession[]) => {
    if (!userProfile || userTier === 'free') return; // Only save for Pro/Ultimate
    try {
      localStorage.setItem(`orion_sessions_${userProfile.username}`, JSON.stringify(updatedSessions));
    } catch (e) {
      console.error("Error saving sessions", e);
    }
  };

  const createSessionTitle = (msgs: ChatMessage[]): string => {
    const firstUserMsg = msgs.find(m => m.role === 'user');
    if (!firstUserMsg) return 'New Conversation';
    
    let title = firstUserMsg.text.slice(0, 30);
    if (firstUserMsg.text.length > 30) title += '...';
    if (!title && firstUserMsg.image) return 'Image Analysis';
    return title || 'New Conversation';
  };

  const startNewChat = (name: string, extraMsg?: string) => {
    const initialMessages: ChatMessage[] = [
      {
        id: 'welcome',
        role: 'model',
        text: `Hello, ${name}! 👋 \nWhat can I teach you today?`,
        timestamp: Date.now()
      }
    ];

    if (extraMsg) {
        initialMessages.push({
            id: 'streak-msg',
            role: 'model',
            text: extraMsg,
            timestamp: Date.now() + 100 
        });
    }

    setMessages(initialMessages);
    setCurrentSessionId(Date.now().toString()); // Generate ID for current session
    setHintsUsed(0);
    setWhyUsed(0);
    setInputText('');
    setAttachment(null);
    setPendingMessage(null);
    setIsAskingGrade(false);
  };

  // --- RESTORE USER ON MOUNT ---
  useEffect(() => {
    const storedProfileStr = localStorage.getItem('orion_user_profile');
    if (storedProfileStr) {
      try {
        const profile = JSON.parse(storedProfileStr);
        setUserProfile(profile);

        // Restore Tier
        const storedTier = localStorage.getItem(`orion_tier_${profile.username}`);
        if (storedTier) setUserTier(storedTier as UserTier);

        // Restore Streak & Test Status
        const streakMsg = updateStreak(profile.username);
        checkDailyTestStatus(profile.username);
        
        loadSessions(profile.username);

        // Start Chat
        startNewChat(profile.name, streakMsg);
      } catch (e) {
        console.error("Error restoring user profile", e);
        localStorage.removeItem('orion_user_profile');
      }
    }
  }, []);

  // Auto-save effect
  useEffect(() => {
    if (!userProfile || userTier === 'free' || !currentSessionId) return;

    // Only save if we have meaningful messages (more than just welcome)
    if (messages.length > 1) {
      setSessions(prev => {
        const existingIndex = prev.findIndex(s => s.id === currentSessionId);
        let newSessions;
        
        const updatedSession: ChatSession = {
          id: currentSessionId,
          timestamp: Date.now(), // update timestamp on change
          title: existingIndex !== -1 ? prev[existingIndex].title : createSessionTitle(messages),
          messages: messages
        };

        if (existingIndex !== -1) {
          // Update existing
          newSessions = [...prev];
          newSessions[existingIndex] = updatedSession;
        } else {
          // Add new
          newSessions = [updatedSession, ...prev];
        }
        
        saveSessions(newSessions);
        return newSessions;
      });
    }
  }, [messages, currentSessionId, userTier]); // Dependencies for saving

  // --- ONBOARDING & INIT ---
  const handleOnboardingComplete = (profile: UserProfile) => {
    setUserProfile(profile);
    localStorage.setItem('orion_user_profile', JSON.stringify(profile));
    
    // Calculate streak
    const streakMsg = updateStreak(profile.username);
    checkDailyTestStatus(profile.username);
    
    // Load History
    loadSessions(profile.username);

    startNewChat(profile.name, streakMsg);
  };

  const handleSelectSession = (session: ChatSession) => {
    setMessages(session.messages);
    setCurrentSessionId(session.id);
    setHintsUsed(0); // Reset local hint counter
    setWhyUsed(0); // Reset explanation counter
    setPendingMessage(null);
    setIsAskingGrade(false);
  };

  const handleExportPDF = (session: ChatSession) => {
    if (userTier !== 'ultimate') {
        setIsPricingOpen(true);
        return;
    }

    if (!window.jspdf) {
        alert("PDF export is initializing. Please try again in a moment.");
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        // Setup margins and fonts
        let yPos = 20;
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 15;
        const maxLineWidth = pageWidth - (margin * 2);

        // Title
        doc.setFontSize(22);
        doc.setTextColor(79, 70, 229); // Indigo 600
        doc.text("Orion Tutor - Session Transcript", margin, yPos);
        yPos += 10;
        
        // Session Info
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Title: ${session.title}`, margin, yPos);
        yPos += 6;
        doc.text(`Date: ${new Date(session.timestamp).toLocaleString()}`, margin, yPos);
        yPos += 6;
        doc.text(`Student: ${userProfile?.name} (@${userProfile?.username})`, margin, yPos);
        yPos += 15;

        // Line Divider
        doc.setDrawColor(200);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 10;

        // Messages
        session.messages.forEach(msg => {
            const isUser = msg.role === 'user';
            
            // Check for page break
            if (yPos > 270) {
                doc.addPage();
                yPos = 20;
            }

            // Role Header
            doc.setFontSize(11);
            doc.setFont(undefined, 'bold');
            if (isUser) {
                doc.setTextColor(71, 85, 105); // Slate 600
                doc.text("Student:", margin, yPos);
            } else {
                doc.setTextColor(79, 70, 229); // Indigo 600
                doc.text("Orion AI:", margin, yPos);
            }
            yPos += 7;

            // Content
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(51, 65, 85); // Slate 800
            
            // Clean text (remove basic markdown symbols for cleaner PDF)
            const cleanText = msg.text.replace(/[*#]/g, '');
            const lines = doc.splitTextToSize(cleanText, maxLineWidth);
            doc.text(lines, margin, yPos);
            
            yPos += (lines.length * 5) + 10;
        });

        // Save
        doc.save(`Orion_Tutor_${session.title.replace(/\s+/g, '_').slice(0, 20)}_${Date.now()}.pdf`);

    } catch (e) {
        console.error("PDF Export Error", e);
        alert("Failed to generate PDF. Please try again.");
    }
  };

  const handleExportMessagePDF = (msg: ChatMessage) => {
    if (userTier === 'free') {
        setIsPricingOpen(true);
        return;
    }

    if (!window.jspdf) return;
    
    // Find context (preceding user message)
    const msgIndex = messages.findIndex(m => m.id === msg.id);
    const questionMsg = msgIndex > 0 && messages[msgIndex-1].role === 'user' ? messages[msgIndex-1] : null;

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        let yPos = 20;
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 15;
        const maxLineWidth = pageWidth - (margin * 2);

        // Header
        doc.setFontSize(18);
        doc.setTextColor(79, 70, 229); // Indigo 600
        doc.text("Orion Tutor - Solution Export", margin, yPos);
        yPos += 8;
        
        doc.setFontSize(9);
        doc.setTextColor(150);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, margin, yPos);
        yPos += 12;

        doc.setDrawColor(226, 232, 240); // Slate 200
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 12;

        // Print Question if available
        if (questionMsg) {
            doc.setFontSize(12);
            doc.setTextColor(15, 23, 42); // Slate 900
            doc.setFont(undefined, 'bold');
            doc.text("Problem / Question:", margin, yPos);
            yPos += 6;

            doc.setFontSize(11);
            doc.setTextColor(51, 65, 85); // Slate 700
            doc.setFont(undefined, 'normal');
            
            const qText = questionMsg.text.replace(/[*#]/g, '');
            const qLines = doc.splitTextToSize(qText, maxLineWidth);
            doc.text(qLines, margin, yPos);
            yPos += (qLines.length * 6) + 12;
        }

        // Print Solution (Target Message)
        doc.setFontSize(12);
        doc.setTextColor(79, 70, 229); // Indigo 600
        doc.setFont(undefined, 'bold');
        doc.text("Solution / Explanation:", margin, yPos);
        yPos += 6;

        doc.setFontSize(11);
        doc.setTextColor(30, 41, 59); // Slate 800
        doc.setFont(undefined, 'normal');
        
        const ansText = msg.text.replace(/[*#]/g, '').replace(/```svg[\s\S]*?```/g, '[Visual Aid]');
        const ansLines = doc.splitTextToSize(ansText, maxLineWidth);
        
        // Handling long text pagination
        for (let i = 0; i < ansLines.length; i++) {
            if (yPos > 280) {
                doc.addPage();
                yPos = 20;
            }
            doc.text(ansLines[i], margin, yPos);
            yPos += 6;
        }

        doc.save('Orion_Solution_StepByStep.pdf');
    } catch(e) {
        console.error("PDF Export Error", e);
        alert("Failed to export PDF.");
    }
  };

  // Auto-scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loadingState]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
    }
  }, [inputText]);

  // Handlers
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setAttachment({
            file,
            previewUrl: URL.createObjectURL(file),
            base64: ev.target.result as string,
            mimeType: file.type
          });
          setHintsUsed(0);
          setWhyUsed(0); // Reset for new problem
        }
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveAttachment = () => {
    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl);
    }
    setAttachment(null);
  };

  // Helper to centralize sending logic
  const triggerSendMessage = async (text: string, att: Attachment | null, overrideDisplayText?: string) => {
    if (loadingState !== 'idle') return;

    // --- GRADE INTERCEPTION LOGIC ---
    // If we don't know the grade, intercept the first question
    if (userProfile && !userProfile.grade && !isAskingGrade) {
        const userMessage: ChatMessage = {
          id: Date.now().toString(),
          role: 'user',
          text: overrideDisplayText || text.trim(),
          image: att?.base64,
          timestamp: Date.now()
        };
        setMessages(prev => [...prev, userMessage]);
        
        // Save pending message to send after grade is obtained
        setPendingMessage(text.trim());
        // Do not clear attachment yet if there is one, so we can send it later
        setIsAskingGrade(true);

        setTimeout(() => {
            const systemMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'model',
                text: "Before we start, could you tell me which class or grade you are in? This helps me explain things better!",
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, systemMsg]);
        }, 500);

        setInputText('');
        setLoadingState('idle'); // Keep idle so they can reply
        return;
    }

    // If we are currently asking for grade, this input IS the grade
    if (isAskingGrade) {
        const newGrade = text.trim();
        const updatedProfile = { ...userProfile!, grade: newGrade };
        setUserProfile(updatedProfile);
        localStorage.setItem('orion_user_profile', JSON.stringify(updatedProfile));
        
        const userMessage: ChatMessage = {
          id: Date.now().toString(),
          role: 'user',
          text: newGrade,
          timestamp: Date.now()
        };
        
        // Add the grade answer to the message history for display
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);

        setIsAskingGrade(false);
        setLoadingState('thinking');
        setInputText('');

        // Now send the original pending message with the new context
        const msgToSend = pendingMessage || "Hello"; // Fallback if lost
        const attToSend = attachment; // Use preserved attachment

        try {
             // We add a small context to the AI about the just-provided grade
             const contextualizedMsg = `${msgToSend} (System: The user just specified their grade as ${newGrade}. Please answer the original question now.)`;

             let responseText = await sendMessageToGemini(
                updatedMessages, 
                contextualizedMsg,
                attToSend?.base64,
                attToSend?.mimeType,
                userTier,
                newGrade
            );

            // YT Video Check (Moved to shared logic below, but we can duplicate here for simplicity of flow)
            let youtubeVideos: YouTubeVideo[] = [];
            const ytMatch = responseText.match(/\[\[YT_SEARCH: (.*?)\]\]/);
            if (ytMatch) {
                 if (userTier === 'pro' || userTier === 'ultimate') {
                     youtubeVideos = await searchYouTubeVideos(ytMatch[1]);
                 }
                 responseText = responseText.replace(ytMatch[0], '');
            }

            const botMessage: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'model',
                text: responseText,
                timestamp: Date.now(),
                youtubeVideos: youtubeVideos.length > 0 ? youtubeVideos : undefined
            };
            setMessages(prev => [...prev, botMessage]);
            setLoadingState('idle');
            setPendingMessage(null);
            setAttachment(null);

        } catch (error) {
            console.error(error);
            setLoadingState('error');
        }
        return;
    }
    // --------------------------------

    if (att) {
        setHintsUsed(0);
        setWhyUsed(0);
    }

    const isHintRequest = text.toLowerCase().includes('hint') || text.toLowerCase().includes('clue');
    if (isHintRequest) {
        setHintsUsed(prev => prev + 1);
    }

    // Check for free tier limits (System Upsell Injection)
    if (userTier === 'free' && isHintRequest && hintsUsed >= 2) { // Trigger on 3rd attempt (index 2)
       const userMessage: ChatMessage = {
          id: Date.now().toString(),
          role: 'user',
          text: overrideDisplayText || text.trim(),
          image: att?.base64,
          timestamp: Date.now()
       };
       setMessages(prev => [...prev, userMessage]);
       
       // Inject System Upsell
       setTimeout(() => {
         const upsellMsg: ChatMessage = {
             id: (Date.now() + 1).toString(),
             role: 'system-upsell', // Custom role
             text: "You've used all your free hints for this problem!",
             timestamp: Date.now()
         };
         setMessages(prev => [...prev, upsellMsg]);
       }, 500);
       return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: overrideDisplayText || text.trim(),
      image: att?.base64,
      timestamp: Date.now()
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    
    setInputText('');
    setAttachment(null);
    setLoadingState('thinking');
    setShowPracticeOptions(false);
    
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    try {
      let responseText = await sendMessageToGemini(
        messages, 
        userMessage.text,
        att?.base64,
        att?.mimeType,
        userTier,
        userProfile?.grade
      );

      // Check for Daily Test Completion Tag
      if (responseText.includes('[[DAILY_TEST_COMPLETE]]')) {
        markDailyTestComplete();
      }

      // Check for Correct Answer Tag
      let isCorrect = false;
      if (responseText.includes('[[CORRECT_ANSWER]]')) {
        isCorrect = true;
        responseText = responseText.replace('[[CORRECT_ANSWER]]', '');
        
        // Play success sound
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3');
        audio.volume = 0.5;
        audio.play().catch(() => {});
      }
      
      responseText = responseText.replace('[[DAILY_TEST_COMPLETE]]', '');

      // Check for YouTube Search Tag
      let youtubeVideos: YouTubeVideo[] = [];
      const ytMatch = responseText.match(/\[\[YT_SEARCH: (.*?)\]\]/);
      
      if (ytMatch) {
          // Only fetch if user is Pro/Ultimate (extra safety layer on top of AI prompt)
          if (userTier === 'pro' || userTier === 'ultimate') {
              const query = ytMatch[1];
              youtubeVideos = await searchYouTubeVideos(query);
          }
          // Remove the tag from the text shown to user
          responseText = responseText.replace(ytMatch[0], '');
      }

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now(),
        isCorrectAnswer: isCorrect,
        youtubeVideos: youtubeVideos.length > 0 ? youtubeVideos : undefined
      };

      setMessages(prev => [...prev, botMessage]);
      setLoadingState('idle');

    } catch (error) {
      console.error(error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "I'm sorry, I encountered an error while analyzing that. Please try again.",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
      setLoadingState('error');
    }
  };

  const handleSend = () => {
    if ((!inputText.trim() && !attachment) || loadingState !== 'idle') return;
    triggerSendMessage(inputText, attachment);
  };

  const handleStartDailyTest = () => {
    if (loadingState !== 'idle') return;
    setHintsUsed(0);
    // Explicitly ask for grade consideration and ask for answers
    triggerSendMessage(
        "Start my Daily Test. Generate 5 math questions appropriate for my grade/level. Ask me for the answer after each question or present them one by one.", 
        null, 
        "Start Daily Challenge 🎯"
    );
  }

  const handleRequestSolution = () => {
    if (loadingState !== 'idle') return;
    
    if (inputText.trim() || attachment) {
        const textToSend = inputText 
            ? `${inputText}\n\nPlease provide the full solution immediately.` 
            : "Please provide the full solution for the image immediately.";
        triggerSendMessage(textToSend, attachment);
    } 
    else if (messages.length > 1) {
        triggerSendMessage("Please provide the full solution to the problem we are discussing.", null);
    }
  };

  // Modified to support difficulty
  const handleRequestPractice = (difficulty?: string) => {
    if (loadingState !== 'idle') return;
    setHintsUsed(0);
    
    let prompt = "Please give me a practice problem related to the topic we are discussing.";
    if (difficulty) {
        prompt = `Please give me a ${difficulty} difficulty practice problem related to the topic we are discussing.`;
    }
    
    triggerSendMessage(prompt, null);
    setShowPracticeOptions(false);
  };

  const handleRequestTimetable = () => {
    if (loadingState !== 'idle') return;
    setHintsUsed(0);
    triggerSendMessage("I need a custom study timetable. Please ask me the questions you need to create one.", null);
  }

  const handleRequestExamPrep = () => {
    if (loadingState !== 'idle') return;
    if (userTier !== 'ultimate') {
        setIsPricingOpen(true);
        return;
    }
    setHintsUsed(0);
    triggerSendMessage("I want to start Exam Prep Mode. Please ask me about my target exam (JEE, SAT, etc.) and what topic I should focus on for a timed mock test.", null);
  }

  const handleRequestHint = () => {
    if (loadingState !== 'idle') return;

    if (userTier === 'free' && hintsUsed >= 3) {
        setIsPricingOpen(true);
        return;
    }
    
    triggerSendMessage("Please give me a small hint for the next step.", null);
  }

  const handleRequestWhy = (msg: ChatMessage) => {
    if (loadingState !== 'idle') return;

    if (userTier === 'free' && whyUsed >= 1) {
        setIsPricingOpen(true);
        return;
    }

    setWhyUsed(prev => prev + 1);

    // Determine context: is this the last message?
    const isLastMessage = messages.length > 0 && messages[messages.length - 1].id === msg.id;
    
    let prompt = "";
    if (isLastMessage) {
        prompt = "Why did we do that? Please explain the reasoning behind this step in simple terms.";
    } else {
        // Quote the message for context
        const snippet = msg.text.slice(0, 100);
        prompt = `Regarding the step where you said: "${snippet}...", can you explain why we did that? Please explain the underlying concept.`;
    }

    triggerSendMessage(prompt, null);
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleUpgradeSuccess = (newTier: UserTier) => {
    setUserTier(newTier);
    if (userProfile) {
        localStorage.setItem(`orion_tier_${userProfile.username}`, newTier);
    }
    
    const upgradeMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'model',
        text: `🎉 **Upgrade Successful!**\n\nYou are now on the **${newTier.toUpperCase()}** plan. \n\nEnjoy unlimited questions, hints, history, and full solutions!`,
        timestamp: Date.now()
    }
    setMessages(prev => [...prev, upgradeMsg]);
  };

  const handleOpenFlashcards = () => {
    if (userTier === 'free') {
        setIsPricingOpen(true);
        return;
    }
    setIsFlashcardOpen(true);
  };

  // Helper for system upsell
  const handleUpgradeClick = () => {
      setIsPricingOpen(true);
  };

  if (!userProfile) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  const hasHistory = messages.length > 1;
  const canSolve = loadingState === 'idle' && (hasHistory || inputText.trim().length > 0 || attachment !== null);
  const canPractice = loadingState === 'idle' && hasHistory;
  
  const suggestionChips = [
    { label: "Solve...", text: "Solve this step-by-step: ", tooltip: "Get step-by-step help" },
    { label: "Explain...", text: "Explain the concept of ", tooltip: "Deep dive into a concept" },
    { label: "Practice...", text: "Give me a practice problem for ", tooltip: "Generate a quiz question" },
    { label: "Study Plan", text: "Create a study timetable for ", tooltip: "Build a custom schedule" },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Live Session Modal */}
      {isLiveOpen && <LiveSessionModal onClose={() => setIsLiveOpen(false)} />}
      
      {/* Streak Celebration Modal */}
      {isCelebrationOpen && <StreakCelebration streak={streak} onClose={() => setIsCelebrationOpen(false)} />}
      
      {/* Reminder Config Modal */}
      {isReminderOpen && (
        <ReminderModal 
            onClose={() => setIsReminderOpen(false)} 
            onSave={handleSaveReminder}
            initialConfig={userProfile.reminderConfig}
        />
      )}

      {/* Pricing Modal */}
      {isPricingOpen && (
        <PricingModal 
            onClose={() => setIsPricingOpen(false)} 
            onUpgrade={handleUpgradeSuccess}
            currentTier={userTier}
        />
      )}

      {/* Flashcard Modal */}
      {isFlashcardOpen && (
        <FlashcardModal onClose={() => setIsFlashcardOpen(false)} />
      )}

      {/* History Sidebar */}
      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={() => startNewChat(userProfile.name)}
        userTier={userTier}
        onUpgradeClick={() => setIsPricingOpen(true)}
        onExportSession={handleExportPDF}
      />

      {/* Header */}
      <header className="flex-none bg-white border-b border-slate-200 px-4 md:px-6 py-4 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3 md:gap-4">
          {/* Menu Button */}
          <Tooltip content="History & Sessions" position="bottom">
            <button 
                onClick={() => setIsHistoryOpen(true)}
                className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
                <Menu size={24} />
            </button>
          </Tooltip>

          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-md shadow-indigo-200 relative hidden xs:block">
                <GraduationCap size={20} />
                {userTier !== 'free' && (
                    <div className="absolute -top-1 -right-1 bg-amber-400 text-white rounded-full p-0.5 border-2 border-white">
                        <Crown size={8} className="fill-current" />
                    </div>
                )}
            </div>
            <div>
                <h1 className="text-lg md:text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                    Orion Tutor
                    {userTier !== 'free' && (
                        <span className="hidden sm:inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                            {userTier}
                        </span>
                    )}
                </h1>
                <p className="text-xs text-slate-500 font-medium hidden sm:block">@{userProfile.username} {userProfile.grade && `• ${userProfile.grade}`}</p>
            </div>
          </div>
        </div>
        
        {/* Header Actions */}
        <div className="flex items-center gap-2 md:gap-3">
             <Tooltip content="Set Study Reminders" position="bottom">
                <button
                    onClick={() => setIsReminderOpen(true)}
                    className={`p-2 rounded-lg transition-colors ${userProfile.reminderConfig?.enabled ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                >
                    <Bell size={20} className={userProfile.reminderConfig?.enabled ? "fill-current" : ""} />
                </button>
             </Tooltip>

             <Tooltip content="Flashcards (Pro)" position="bottom">
                <button
                    onClick={handleOpenFlashcards}
                    className={`p-2 rounded-lg transition-colors ${isFlashcardOpen ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}
                >
                    <Layers size={20} />
                </button>
             </Tooltip>

             <Tooltip content="Your Daily Learning Streak" position="bottom">
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-orange-50 text-orange-600 rounded-lg border border-orange-100 mr-1 cursor-help">
                    <Flame size={16} className="fill-orange-500 animate-pulse" />
                    <span className="text-sm font-bold">{streak}</span>
                </div>
             </Tooltip>

             <Tooltip content={userTier === 'free' ? "Upgrade to Pro" : "Manage Subscription"} position="bottom">
                <button
                    onClick={() => setIsPricingOpen(true)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 text-xs md:text-sm font-medium ${
                        userTier === 'free'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md hover:shadow-lg'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                    <Crown size={16} className={userTier === 'free' ? "fill-current" : ""} />
                    <span className="hidden sm:inline">{userTier === 'free' ? 'Upgrade' : 'My Plan'}</span>
                </button>
            </Tooltip>
            
            <Tooltip content="Talk to AI Tutor (Voice Mode)" position="bottom">
                <button
                    onClick={() => setIsLiveOpen(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all duration-200 hover:scale-105 active:scale-95 shadow-md shadow-indigo-200 text-xs md:text-sm font-medium"
                >
                    <Mic size={16} />
                    <span className="hidden sm:inline">Live Tutor</span>
                </button>
            </Tooltip>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth">
        <div className="max-w-3xl mx-auto flex flex-col min-h-full">
            
            {/* Daily Challenge Card - Show if not done today */}
            {!isDailyTestDone && (
                <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white shadow-lg flex items-center justify-between animate-in fade-in slide-in-from-top-4">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white/20 rounded-full">
                            <Target size={24} className="text-white" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Daily Challenge</h3>
                            <p className="text-white/80 text-sm">Complete 5 questions to keep your streak!</p>
                        </div>
                    </div>
                    <button 
                        onClick={handleStartDailyTest}
                        className="px-5 py-2 bg-white text-violet-600 font-bold rounded-xl shadow-md hover:bg-slate-50 transition-colors active:scale-95"
                    >
                        Start
                    </button>
                </div>
            )}

            {/* Messages */}
            {messages.map((msg) => (
                <ChatMessageBubble 
                    key={msg.id} 
                    message={msg} 
                    onExport={handleExportMessagePDF}
                    onWhy={handleRequestWhy}
                />
            ))}
            
            {/* Thinking Indicator */}
            {loadingState === 'thinking' && <ThinkingIndicator />}
            
            {/* Spacer */}
            <div ref={messagesEndRef} className="h-4" />
        </div>
      </main>

      {/* Input Area */}
      <footer className="flex-none p-4 bg-white border-t border-slate-200 z-10">
         <div className="max-w-3xl mx-auto space-y-4">
            {/* Suggestion Chips (Only show if not in grade-asking mode) */}
            {!inputText && !attachment && !isAskingGrade && (
                <div className="flex flex-wrap gap-2 justify-center mb-2 animate-in fade-in slide-in-from-bottom-2">
                    {suggestionChips.map((chip, idx) => (
                        <Tooltip key={idx} content={chip.tooltip} position="top">
                            <button 
                                onClick={() => setInputText(chip.text)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 text-xs rounded-full border border-slate-200 hover:border-indigo-200 transition-all duration-200 hover:scale-105 hover:shadow-sm active:scale-95"
                            >
                                <span className="font-semibold">{chip.label}</span>
                            </button>
                        </Tooltip>
                    ))}
                </div>
            )}
            
            {/* Input Wrapper */}
             <div className="relative bg-slate-50 border border-slate-200 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-300 transition-all shadow-sm">
                
                {/* Hints Badge */}
                <div className={`absolute -top-3 left-4 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                    userTier === 'free' 
                    ? 'bg-amber-50 text-amber-600 border-amber-100' 
                    : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                }`}>
                    {userTier === 'free' ? `Hints: ${Math.max(0, 3 - hintsUsed)}/3 left` : '∞ Hints'}
                </div>

                {/* Attachment Preview */}
                {attachment && (
                  <div className="relative mb-2 mx-1 inline-block">
                    <img 
                      src={attachment.previewUrl} 
                      alt="Preview" 
                      className="h-20 w-auto rounded-lg border border-slate-200 shadow-sm"
                    />
                    <button
                      onClick={handleRemoveAttachment}
                      className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 shadow-sm hover:bg-red-600"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}

                <textarea
                    ref={textareaRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={isAskingGrade ? "e.g., 10th grade, 2nd Year College..." : "Type a math problem, ask for help, or upload an image..."}
                    rows={1}
                    className="w-full bg-transparent border-none focus:ring-0 text-slate-800 placeholder-slate-400 resize-none max-h-40 py-2 px-2"
                    spellCheck={true}
                    autoCapitalize="sentences"
                    autoCorrect="on"
                    autoComplete="on"
                    enterKeyHint="send"
                />

                {/* Toolbar */}
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/50">
                    <div className="flex items-center gap-1">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleFileSelect} 
                            className="hidden" 
                            accept="image/*" 
                        />
                        <Tooltip content="Upload an image" position="top">
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isAskingGrade}
                                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all hover:scale-110 active:scale-95 disabled:opacity-30"
                            >
                                <Paperclip size={18} />
                            </button>
                        </Tooltip>
                        
                        <div className="w-px h-4 bg-slate-300 mx-1"></div>

                        <Tooltip content={userTier === 'free' ? `Get a hint (${3 - hintsUsed} left today)` : "Get a step-by-step hint"} position="top">
                            <button 
                                onClick={handleRequestHint}
                                disabled={isAskingGrade}
                                className="p-2 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-all hover:scale-110 active:scale-95 disabled:opacity-30"
                            >
                                <Lightbulb size={18} />
                            </button>
                        </Tooltip>

                         <Tooltip content="Generate a practice problem" position="top">
                            <div className="relative">
                                {showPracticeOptions && (
                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-white rounded-xl shadow-xl border border-slate-200 p-2 flex flex-col gap-1 min-w-[120px] animate-in slide-in-from-bottom-2 z-20">
                                        <div className="text-xs font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">Difficulty</div>
                                        {['Easy', 'Medium', 'Hard'].map(level => (
                                            <button
                                                key={level}
                                                onClick={() => handleRequestPractice(level)}
                                                className="text-left px-3 py-2 hover:bg-indigo-50 text-slate-700 rounded-lg text-sm transition-colors font-medium w-full"
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <button 
                                    onClick={() => setShowPracticeOptions(!showPracticeOptions)}
                                    disabled={!canPractice || isAskingGrade}
                                    className={`p-2 rounded-lg transition-all hover:scale-110 active:scale-95 disabled:opacity-30 disabled:hover:scale-100 ${showPracticeOptions ? 'bg-green-100 text-green-700' : 'text-slate-400 hover:text-green-600 hover:bg-green-50'}`}
                                >
                                    <Target size={18} />
                                </button>
                            </div>
                        </Tooltip>

                        <Tooltip content={userTier === 'free' ? "Basic 7-day study plan" : "Dynamic smart timetable"} position="top">
                             <button 
                                onClick={handleRequestTimetable}
                                disabled={isAskingGrade}
                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all hover:scale-110 active:scale-95 disabled:opacity-30"
                            >
                                <Calendar size={18} />
                            </button>
                        </Tooltip>

                        <Tooltip content={userTier === 'ultimate' ? "Start Mock Test / Exam Prep" : "Exam Prep Mode (Ultimate)"} position="top">
                            <button 
                                onClick={handleRequestExamPrep}
                                disabled={isAskingGrade}
                                className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all hover:scale-110 active:scale-95 disabled:opacity-30"
                            >
                                <ClipboardList size={18} />
                            </button>
                        </Tooltip>
                        
                        <Tooltip content={userTier === 'pro' || userTier === 'ultimate' ? "Instant Full Solution" : "Get Full Solution (Pro)"} position="top">
                            <button 
                                onClick={handleRequestSolution}
                                disabled={!canSolve || isAskingGrade}
                                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all hover:scale-110 active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
                            >
                                <Zap size={18} />
                            </button>
                        </Tooltip>
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={(!inputText.trim() && !attachment) || loadingState !== 'idle'}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-200 active:scale-95"
                    >
                        <Send size={18} />
                        <span className="hidden xs:inline">Send</span>
                    </button>
                </div>
             </div>
         </div>
      </footer>
    </div>
  );
};

export default App;