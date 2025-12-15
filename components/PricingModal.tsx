import React from 'react';
import { Check, X, Crown, Zap, BookOpen, Youtube } from 'lucide-react';
import { UserTier } from '../types';

interface PricingModalProps {
  onClose: () => void;
  onUpgrade: (tier: UserTier) => void;
  currentTier: UserTier;
}

export const PricingModal: React.FC<PricingModalProps> = ({ onClose, onUpgrade, currentTier }) => {
  
  const handlePayment = (planName: string, amount: number, tier: UserTier) => {
    if (currentTier === tier || (currentTier === 'ultimate' && tier === 'pro')) {
        return; // Already active or downgrading (simple logic for now)
    }

    const options = {
      key: "rzp_live_Rlx6gs5bFhxfe3", // Using provided Key ID
      amount: amount * 100, // Amount in paisa
      currency: "INR",
      name: "Socratic Math Tutor",
      description: `${planName} Subscription`,
      handler: function (response: any) {
         console.log("Payment Successful", response);
         onUpgrade(tier);
         onClose();
      },
      prefill: {
          name: "Student",
          email: "student@example.com",
          contact: "9999999999"
      },
      theme: {
          color: "#4f46e5"
      }
    };

    if (window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.open();
    } else {
        alert("Razorpay SDK not loaded. Please check your internet connection.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto py-10">
      <div className="bg-white rounded-3xl w-full max-w-5xl mx-4 shadow-2xl overflow-hidden relative">
        <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors z-10"
        >
            <X size={24} />
        </button>

        <div className="p-8 text-center bg-indigo-50 border-b border-indigo-100">
            <h2 className="text-3xl font-bold text-slate-800 mb-2">Upgrade your learning</h2>
            <p className="text-slate-600">Choose the plan that fits your study needs.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            
            {/* FREE TIER */}
            <div className="p-8 flex flex-col h-full">
                <div className="mb-6">
                    <h3 className="text-lg font-semibold text-slate-800">Free</h3>
                    <div className="text-3xl font-bold text-slate-900 mt-2">₹0<span className="text-base font-normal text-slate-500">/mo</span></div>
                    <p className="text-sm text-slate-500 mt-2">Basics for homework help.</p>
                </div>
                <ul className="space-y-4 mb-8 flex-1">
                    <li className="flex items-start gap-3 text-sm text-slate-600">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>5 questions per day</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-600">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>3 hints per problem</span>
                    </li>
                     <li className="flex items-start gap-3 text-sm text-slate-600">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>Basic concept breakdown</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-400 line-through">
                        <X size={18} className="shrink-0 mt-0.5" />
                        <span>Smart YouTube Recommendations</span>
                    </li>
                </ul>
                <button 
                    disabled={true}
                    className="w-full py-3 px-4 rounded-xl bg-slate-100 text-slate-400 font-medium cursor-default"
                >
                    Current Plan
                </button>
            </div>

            {/* PRO TIER */}
            <div className="p-8 flex flex-col h-full relative bg-white">
                <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                    Most Popular
                </div>
                <div className="mb-6">
                    <h3 className="text-lg font-semibold text-indigo-600 flex items-center gap-2">
                        <Zap size={20} className="fill-current" /> Pro
                    </h3>
                    <div className="text-3xl font-bold text-slate-900 mt-2">₹99<span className="text-base font-normal text-slate-500">/mo</span></div>
                    <p className="text-sm text-slate-500 mt-2">Unlimited learning support.</p>
                </div>
                <ul className="space-y-4 mb-8 flex-1">
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span className="font-medium">Unlimited questions & hints</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>Full worked solutions</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span className="flex items-center gap-2">
                             Smart YouTube Videos <Youtube size={14} className="text-red-500 fill-red-500" />
                        </span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>History & Streak saving</span>
                    </li>
                </ul>
                <button 
                    onClick={() => handlePayment("Pro", 99, 'pro')}
                    className={`w-full py-3 px-4 rounded-xl font-medium transition-all shadow-md hover:shadow-lg ${
                        currentTier === 'pro' || currentTier === 'ultimate'
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 active:scale-95'
                    }`}
                >
                    {currentTier === 'pro' ? 'Active Plan' : currentTier === 'ultimate' ? 'Included' : 'Upgrade to Pro'}
                </button>
            </div>

            {/* ULTIMATE TIER */}
            <div className="p-8 flex flex-col h-full bg-slate-50/50">
                <div className="mb-6">
                     <h3 className="text-lg font-semibold text-amber-600 flex items-center gap-2">
                        <Crown size={20} className="fill-current" /> Ultimate
                    </h3>
                    <div className="text-3xl font-bold text-slate-900 mt-2">₹299<span className="text-base font-normal text-slate-500">/mo</span></div>
                    <p className="text-sm text-slate-500 mt-2">For serious exam prep.</p>
                </div>
                <ul className="space-y-4 mb-8 flex-1">
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span className="font-medium">Everything in Pro</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>JEE/CBSE/SAT Prep Library</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>Mock Tests & Timed Challenges</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                        <Check size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <span>PDF Exports & Notes</span>
                    </li>
                </ul>
                <button 
                     onClick={() => handlePayment("Ultimate", 299, 'ultimate')}
                     className={`w-full py-3 px-4 rounded-xl font-medium transition-all shadow-md hover:shadow-lg ${
                        currentTier === 'ultimate'
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 hover:scale-105 active:scale-95'
                    }`}
                >
                     {currentTier === 'ultimate' ? 'Active Plan' : 'Get Ultimate'}
                </button>
            </div>

        </div>
        <div className="bg-slate-50 p-4 text-center text-xs text-slate-400 border-t border-slate-100">
            Secure payments via Razorpay. Cancel anytime.
        </div>
      </div>
    </div>
  );
};