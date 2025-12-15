

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system-upsell';
  text: string;
  image?: string; // base64 string
  timestamp: number;
  isCorrectAnswer?: boolean;
  youtubeVideos?: YouTubeVideo[];
}

export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export type LoadingState = 'idle' | 'thinking' | 'error';
export type UserTier = 'free' | 'pro' | 'ultimate';

export interface Attachment {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface ReminderConfig {
  enabled: boolean;
  time: string; // "HH:MM" 24h format
  days: number[]; // 0 = Sunday, 1 = Monday, etc.
}

export interface UserProfile {
  name: string;
  username: string;
  grade?: string;
  reminderConfig?: ReminderConfig;
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: number;
  messages: ChatMessage[];
}

declare global {
  interface Window {
    Razorpay: any;
    jspdf: any;
    katex: any;
    pdfjsLib: any;
  }
}