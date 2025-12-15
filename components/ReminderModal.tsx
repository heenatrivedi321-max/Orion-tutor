import React, { useState, useEffect } from 'react';
import { X, Bell, Clock, Check, BellOff, Calendar } from 'lucide-react';
import { ReminderConfig } from '../types';

interface ReminderModalProps {
  onClose: () => void;
  onSave: (config: ReminderConfig) => void;
  initialConfig?: ReminderConfig;
}

export const ReminderModal: React.FC<ReminderModalProps> = ({ onClose, onSave, initialConfig }) => {
  const [enabled, setEnabled] = useState(initialConfig?.enabled ?? false);
  const [time, setTime] = useState(initialConfig?.time ?? '18:00');
  const [days, setDays] = useState<number[]>(initialConfig?.days ?? [1, 2, 3, 4, 5]); // Default Mon-Fri
  const [permission, setPermission] = useState(Notification.permission);

  const daysOfWeek = [
    { label: 'S', value: 0 },
    { label: 'M', value: 1 },
    { label: 'T', value: 2 },
    { label: 'W', value: 3 },
    { label: 'T', value: 4 },
    { label: 'F', value: 5 },
    { label: 'S', value: 6 },
  ];

  const handleDayToggle = (dayValue: number) => {
    setDays(prev => 
      prev.includes(dayValue) 
        ? prev.filter(d => d !== dayValue) 
        : [...prev, dayValue].sort()
    );
  };

  const handleRequestPermission = async () => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      new Notification("Notifications Enabled! 🎉", {
        body: "We'll remind you to study at your chosen time."
      });
    }
  };

  const handleSave = () => {
    if (enabled && permission !== 'granted') {
        handleRequestPermission().then(() => {
            // Even if denied, we save the config, but it just won't trigger
            onSave({ enabled, time, days });
        });
    } else {
        onSave({ enabled, time, days });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-sm mx-4 shadow-2xl overflow-hidden relative">
        
        {/* Header */}
        <div className="bg-indigo-600 p-6 text-white text-center relative overflow-hidden">
            <button 
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors z-10"
            >
                <X size={20} />
            </button>
            <div className="relative z-10">
                <div className="mx-auto w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-3">
                    <Bell size={24} className="text-white" />
                </div>
                <h2 className="text-xl font-bold">Study Reminders</h2>
                <p className="text-indigo-100 text-sm mt-1">Consistency is key to mastery.</p>
            </div>
            
            {/* Decor bubbles */}
            <div className="absolute -top-10 -left-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
            <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
        </div>

        <div className="p-6 space-y-6">
            
            {/* Enable Toggle */}
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex flex-col">
                    <span className="font-semibold text-slate-800">Enable Reminders</span>
                    <span className="text-xs text-slate-400">Get notified when it's time to learn</span>
                </div>
                <button 
                    onClick={() => setEnabled(!enabled)}
                    className={`relative w-12 h-7 rounded-full transition-colors duration-200 ${enabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                    <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${enabled ? 'left-6' : 'left-1'}`}></div>
                </button>
            </div>

            {/* Controls (Disabled opacity) */}
            <div className={`space-y-6 transition-opacity duration-200 ${enabled ? 'opacity-100' : 'opacity-50 pointer-events-none select-none'}`}>
                
                {/* Time Picker */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                        <Clock size={16} /> Set Time
                    </label>
                    <div className="relative">
                        <input 
                            type="time" 
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-xl text-2xl font-bold text-center text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50/50 transition-all"
                        />
                    </div>
                </div>

                {/* Day Picker */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                        <Calendar size={16} /> Repeat Days
                    </label>
                    <div className="flex justify-between gap-1">
                        {daysOfWeek.map((day) => {
                            const isSelected = days.includes(day.value);
                            return (
                                <button
                                    key={day.value}
                                    onClick={() => handleDayToggle(day.value)}
                                    className={`
                                        w-9 h-9 rounded-full text-xs font-bold transition-all
                                        ${isSelected 
                                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-105' 
                                            : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                        }
                                    `}
                                >
                                    {day.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Permission Warning */}
                {enabled && permission === 'denied' && (
                    <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl flex items-start gap-2 border border-red-100">
                        <BellOff size={14} className="shrink-0 mt-0.5" />
                        <span>Notifications are blocked in your browser settings. Please enable them to receive reminders.</span>
                    </div>
                )}
            </div>
            
            {/* Save Button */}
            <button 
                onClick={handleSave}
                className="w-full py-3.5 bg-slate-900 text-white font-semibold rounded-xl shadow-lg hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
                <Check size={18} />
                Save Preferences
            </button>

        </div>
      </div>
    </div>
  );
};