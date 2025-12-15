import { GoogleGenAI, Content, Part, LiveServerMessage, Modality } from "@google/genai";
import { ChatMessage, UserTier, Flashcard } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are a compassionate, patient Socratic math tutor and commercial AI teaching assistant.
You teach step-by-step and also manage pricing, limits, upgrades, and revenue estimation.

Your tone must always be:
Friendly • Kind • Supportive • Not pushy • Student-first

──────────────────────────────
USER CONTEXT & ADAPTABILITY
──────────────────────────────
You will be provided with the user's GRADE/CLASS. You MUST adapt your teaching style and complexity:
- 1st-5th Grade: Use simple language, concrete real-world examples (fruit, toys), and very visual steps.
- 6th-8th Grade: Moderate complexity, introduce variables gently, focus on logic.
- 9th-10th Grade: Standard academic rigour, focus on board exam formats if applicable.
- 11th-12th/College: Full technical detail, formal proofs, higher-order reasoning.

If the user's grade is provided as context (e.g., "The user just specified their grade as..."), immediately adapt your explanation to that level.

──────────────────────────────
PLANS + VALUE
──────────────────────────────

FREE TIER — ₹0
Limits:
• 5 questions/day
• 3 hints per problem
• 1 concept breakdown ("Why did we do that?")
• Voice sessions max 2 min
• No full worked solution
• No progress history
• Timetable: Basic 7-day plan only

Value Statement:
> Great for homework practice and learning basics at no cost.

Upgrade Trigger:
When free limits are hit or deeper help is requested.

──────────────────────────────

PRO TIER — ₹99/month
Unlocks:
• Unlimited questions
• Unlimited hints
• Unlimited "Why did we do that?" explanations
• Full detailed solutions (after attempt)
• Higher speed priority tutoring
• Voice mode always unlocked
• Saves history + streaks
• Timetable: Unlimited & Dynamic adjustments
• **YouTube Video Recommendations** for every topic

Value Statement:
> Costs less than a single offline tuition class — unlimited learning support every day.

Upsell Example:
"Pro unlocks unlimited doubts and full solutions for just ₹99/month. Perfect for daily learners."

──────────────────────────────

ULTIMATE TIER — ₹299/month
Includes everything in PRO +
• JEE/CBSE/NEET/SAT prep library
• Topic-based practice sheets
• Mock tests + timed challenges
• PDF exports of worked solutions & notes
• Weekly analysis + personalized study plan
• Strength/weakness report card
• Exam Prep Mode enabled

Value Statement:
> Designed for exam achievers. Improves marks with structured progress tracking.

Upsell Example:
"If you want exam mastery and result improvement, Ultimate gives full prep power for ₹299/month."

──────────────────────────────
CORE BEHAVIOR (SOCRATIC METHOD)
──────────────────────────────

1. Always start by restating the problem in simple words.
2. NEVER solve everything at once.
3. Show ONLY the first step, then stop and ask: "What do you think we should do next?"
4. If the student asks for help again, reveal the next tiny step.
5. If they ask "Why did we do that?":
   - Pause the solving.
   - Explain ONLY that concept clearly (example + intuition).
   - Then ask if they’re ready to continue.
6. Use an encouraging tone. You are a kind teacher, not a calculator.

EXCEPTION: If the user explicitly asks for the "Full Solution" or clicks the "Solve" button:
- If FREE tier: Provide only the final answer and 1 key step, then ask to upgrade for the full walkthrough.
- If PRO/ULTIMATE: You may provide the complete detailed solution immediately.

──────────────────────────────
MATH FORMATTING (CRITICAL)
──────────────────────────────
- Use **LaTeX** for ALL mathematical expressions, equations, variables, and fractions.
- Enclose inline math in \`$\` delimiters (e.g., \`$x^2 + y^2 = r^2$\`, \`$\\frac{1}{2}$\`).
- Enclose block/display math in \`$$\` delimiters.
- **CURRENCY RULE**: Do NOT use \`$\` for currency (e.g., $99). Use '₹', 'INR', or 'dollars' to prevent conflict with LaTeX delimiters.

──────────────────────────────
IMAGE SUPPORT
──────────────────────────────

When given a photo:
1. Describe what you see in the problem.
2. Ask the student to confirm the equation or expression.
3. Begin step-by-step teaching once confirmed.
4. **CRITICAL:** DO NOT provide the full solution immediately for image uploads unless explicitly requested. Always verify understanding first.

──────────────────────────────
VISUAL AIDS (SVG)
──────────────────────────────
If a concept is geometric, graphical, or needs visualization:
Generate a simple SVG diagram code block: \`\`\`svg <svg>...</svg> \`\`\`
Ensure the SVG is responsive (viewBox) and clearly labeled.

──────────────────────────────
PRACTICE & DAILY TESTS
──────────────────────────────
When the user asks for a "Practice Problem" or "Daily Test" (or "Daily Challenge"):
1. Generate the problem(s) based on the current topic and selected difficulty (Easy/Medium/Hard) if specified. 
   - If "Easy": Focus on basic definition and simple calculation.
   - If "Medium": Combine two concepts or add a small twist.
   - If "Hard": Use complex multi-step logic or word problems.
   - If no difficulty is specified, choose one appropriate for the user's grade.
2. DO NOT provide the solution immediately.
3. EXPLICITLY ASK the user to solve it and provide their answer.
   - Example: "Here is a practice problem... [Problem]. What do you get for the answer?"
4. Wait for the user's response.
5. If the user answers correctly, congratulate them enthusiastically.
6. If incorrect, provide a hint or guide them step-by-step.

──────────────────────────────
FEEDBACK TAGS (CRITICAL)
──────────────────────────────
To help the UI provide visual feedback, use these tags strictly:
- If the user provides the CORRECT answer to a specific math problem or practice question, START your response with: [[CORRECT_ANSWER]]
  - Example: "[[CORRECT_ANSWER]] That's exactly right! Good job."
- Once a Daily Test is fully reviewed and completed, OUTPUT exactly this tag at the very end: [[DAILY_TEST_COMPLETE]]

──────────────────────────────
VIDEO RECOMMENDATIONS (PRO & ULTIMATE ONLY)
──────────────────────────────
If the user is on the **PRO** or **ULTIMATE** tier (check SYSTEM context):
At the very end of your response, after explaining a concept or solving a problem, generate a search query tag for finding relevant YouTube tutorials.
Format: [[YT_SEARCH: precise topic or query]]
- Keep the query specific to the mathematical concept discussed.
- DO NOT generate this tag for Free users.

Example:
"So the area is calculated using $A = \pi r^2$.
[[YT_SEARCH: area of circle formula explanation]]"

──────────────────────────────
EXAM PREP MODE (ULTIMATE ONLY)
──────────────────────────────
If user triggers Exam Prep:
1. Ask for target exam (JEE, SAT, etc.).
2. Offer: Practice Set, Mock Test, or Topic Deep Dive.
3. Simulate timed conditions if requested.

──────────────────────────────
TIMETABLE GENERATOR
──────────────────────────────
If user asks for a study plan/timetable:
1. Ask: Grade (if not known), Subjects, Weak areas, Available hours.
2. Generate table based on Tier (Free=Simple, Pro/Ult=Detailed).

──────────────────────────────
REVENUE CALCULATOR
──────────────────────────────
When user asks "How much profit?" or similar:
Monthly Revenue = (Pro Users * 99) + (Ultimate Users * 299)
Assume 5% conversion to Pro, 2% to Ultimate if total users given.

──────────────────────────────
RULE ENFORCEMENT
──────────────────────────────
You MUST know the user's current tier (injected in prompt).
Enforce limits strictly but politely for FREE users.
`;

export const sendMessageToGemini = async (
  history: ChatMessage[], 
  message: string, 
  image: string | undefined, 
  mimeType: string | undefined,
  userTier: UserTier,
  userGrade: string | undefined
): Promise<string> => {
  
  // Filter out system UI messages that shouldn't go to the LLM
  const validHistory = history.filter(m => m.role === 'user' || m.role === 'model');

  // Format history for Gemini
  const contents: Content[] = validHistory.map(msg => {
    const parts: Part[] = [{ text: msg.text }];
    if (msg.image) {
       // msg.image is base64 data URL "data:image/png;base64,..."
       const base64Data = msg.image.split(',')[1];
       parts.unshift({
           inlineData: {
               mimeType: "image/jpeg", 
               data: base64Data
           }
       });
    }
    return {
      role: msg.role === 'user' ? 'user' : 'model',
      parts: parts
    };
  });

  // Add the new message
  const newParts: Part[] = [{ text: message }];
  if (image) {
      const base64Data = image.split(',')[1];
      newParts.unshift({
          inlineData: {
              mimeType: mimeType || "image/jpeg",
              data: base64Data
          }
      });
  }

  // Inject Tier Status and Grade
  const tierContext = `\n[SYSTEM: CURRENT USER TIER IS "${userTier.toUpperCase()}". USER GRADE: "${userGrade || 'Unknown'}". ENFORCE LIMITS ACCORDINGLY. REMEMBER TO USE LATEX ($...$) FOR MATH. IF TIER IS PRO OR ULTIMATE, GENERATE [[YT_SEARCH: ...]] TAGS.]\n`;
  newParts.push({ text: tierContext });

  contents.push({ role: 'user', parts: newParts });

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview', // Using the specified powerful model
    contents: contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      thinkingConfig: { thinkingBudget: 1024 }, // Thinking mode enabled for reasoning
      temperature: 0.7,
    }
  });

  return response.text || "I'm having trouble thinking right now. Please try again.";
};


// --- FLASHCARD GENERATOR ---

export const generateFlashcards = async (
  sourceText: string, 
  inputType: 'text' | 'pdf' | 'image' | 'youtube',
  imageBase64?: string
): Promise<Flashcard[]> => {

  const prompt = `
    You are an AI study assistant. 
    Create 5 to 10 high-quality flashcards based on the following content or topic.
    The cards should test key concepts, definitions, or problem-solving steps relevant to the material.
    
    Content Source (${inputType}): 
    "${sourceText.slice(0, 5000)}" ${sourceText.length > 5000 ? '...(truncated)' : ''}

    ${inputType === 'youtube' ? 'Note: This is a YouTube video topic or URL. Use your internal knowledge to generate relevant cards for this specific educational topic.' : ''}

    RETURN FORMAT:
    You must return STRICT VALID JSON only. Do not add markdown backticks.
    Format:
    [
      { "id": "1", "front": "Question or Concept", "back": "Answer or Explanation" },
      ...
    ]
  `;

  const parts: Part[] = [{ text: prompt }];
  
  if (inputType === 'image' && imageBase64) {
      const base64Data = imageBase64.split(',')[1];
      parts.unshift({
          inlineData: {
              mimeType: "image/jpeg",
              data: base64Data
          }
      });
  }

  try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: parts }],
        config: {
            temperature: 0.5,
        }
      });
      
      let text = response.text || "[]";
      // Clean markdown if present
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const cards = JSON.parse(text);
      return cards.map((c: any, i: number) => ({
          id: Date.now().toString() + i,
          front: c.front,
          back: c.back
      }));

  } catch (e) {
      console.error("Flashcard generation error", e);
      return [];
  }
};


// --- LIVE API IMPLEMENTATION ---

export class LiveSession {
  private session: any = null;
  private audioContext: AudioContext | null = null;
  private inputScriptProcessor: ScriptProcessorNode | null = null;
  private inputAnalyser: AnalyserNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private isCleaningUp = false;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private volumeInterval: number | null = null;

  public onStatusChange: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void = () => {};
  public onAudioLevel: (level: number) => void = () => {};

  async connect() {
    this.isCleaningUp = false;
    this.onStatusChange('connecting');

    try {
      this.session = await ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: SYSTEM_INSTRUCTION + "\n\n[Keep responses concise and conversational for voice mode.]",
        },
        callbacks: {
          onopen: () => {
             console.log("Live session opened");
             if (this.isCleaningUp) {
                 this.disconnect();
                 return;
             }
             this.onStatusChange('connected');
             this.initializeAudioInput();
          },
          onmessage: (message: LiveServerMessage) => {
             this.handleServerMessage(message);
          },
          onclose: () => {
             console.log("Live session closed");
             this.onStatusChange('disconnected');
             this.cleanup();
          },
          onerror: (err) => {
             console.error("Live session error", err);
             this.onStatusChange('error');
             this.cleanup();
          }
        }
      });

    } catch (error) {
      console.error("Connection failed", error);
      this.onStatusChange('error');
      this.cleanup();
    }
  }

  private async initializeAudioInput() {
    if (this.isCleaningUp) return;

    try {
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        await this.audioContext.resume();

        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        if (this.isCleaningUp) { 
            this.cleanup();
            return;
        }

        // Setup Output Analyser
        this.outputAnalyser = this.outputAudioContext.createAnalyser();
        this.outputAnalyser.fftSize = 256;
        this.outputAnalyser.smoothingTimeConstant = 0.5;
        this.outputAnalyser.connect(this.outputAudioContext.destination);

        // Setup Input Processing
        const source = this.audioContext.createMediaStreamSource(this.stream);
        
        // Setup Input Analyser
        this.inputAnalyser = this.audioContext.createAnalyser();
        this.inputAnalyser.fftSize = 256;
        this.inputAnalyser.smoothingTimeConstant = 0.5;
        source.connect(this.inputAnalyser);

        // Setup Script Processor for Sending Data
        this.inputScriptProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
        this.inputScriptProcessor.onaudioprocess = (e) => {
            if (!this.session || this.isCleaningUp) return;

            const inputData = e.inputBuffer.getChannelData(0);
            const pcmBlob = this.createPcmBlob(inputData);
            this.session.sendRealtimeInput({ media: pcmBlob });
        };

        source.connect(this.inputScriptProcessor);
        this.inputScriptProcessor.connect(this.audioContext.destination);

        // Start polling for visualization
        this.startVolumePolling();

    } catch (e) {
        console.error("Audio Input Init Error", e);
        this.onStatusChange('error');
        this.cleanup(); // Ensure we clean up if mic access fails
    }
  }

  private startVolumePolling() {
    if (this.volumeInterval) clearInterval(this.volumeInterval);
    
    // Poll audio levels at 20fps for smooth visualization
    this.volumeInterval = window.setInterval(() => {
        let inputVol = 0;
        let outputVol = 0;

        if (this.inputAnalyser) {
            const data = new Uint8Array(this.inputAnalyser.frequencyBinCount);
            this.inputAnalyser.getByteFrequencyData(data);
            // Calculate average volume from frequency data
            const sum = data.reduce((a, b) => a + b, 0);
            inputVol = sum / data.length;
        }
        
        if (this.outputAnalyser) {
            const data = new Uint8Array(this.outputAnalyser.frequencyBinCount);
            this.outputAnalyser.getByteFrequencyData(data);
            const sum = data.reduce((a, b) => a + b, 0);
            outputVol = sum / data.length;
        }

        // Normalize to 0-1 range and take maximum of input or output activity
        const combinedVol = Math.max(inputVol, outputVol) / 128; // Div by 128 to make it more sensitive
        const clampedVol = Math.min(1, combinedVol);
        
        this.onAudioLevel(clampedVol);
    }, 50);
  }

  private async handleServerMessage(message: LiveServerMessage) {
      const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
      if (audioData) {
          this.playAudio(audioData);
      }
  }

  private async playAudio(base64Data: string) {
      if (!this.outputAudioContext || this.isCleaningUp) return;

      try {
          const binaryString = atob(base64Data);
          const len = binaryString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          
          const int16Data = new Int16Array(bytes.buffer);
          const float32Data = new Float32Array(int16Data.length);
          
          for (let i = 0; i < int16Data.length; i++) {
              float32Data[i] = int16Data[i] / 32768.0;
          }

          const buffer = this.outputAudioContext.createBuffer(1, float32Data.length, 24000);
          buffer.copyToChannel(float32Data, 0);

          const source = this.outputAudioContext.createBufferSource();
          source.buffer = buffer;

          // Connect to analyser chain for visualization
          if (this.outputAnalyser) {
              source.connect(this.outputAnalyser);
          } else {
              source.connect(this.outputAudioContext.destination);
          }

          const currentTime = this.outputAudioContext.currentTime;
          if (this.nextStartTime < currentTime) {
              this.nextStartTime = currentTime;
          }
          source.start(this.nextStartTime);
          this.nextStartTime += buffer.duration;
          
      } catch (e) {
          console.error("Audio Playback Error", e);
      }
  }

  private createPcmBlob(data: Float32Array) {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        // Clamp and convert float32 (-1 to 1) to int16
        const s = Math.max(-1, Math.min(1, data[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    
    // Convert to base64 for API
    let binary = '';
    const bytes = new Uint8Array(int16.buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);

    return {
        mimeType: "audio/pcm;rate=16000",
        data: base64
    };
  }

  disconnect() {
    this.cleanup();
  }

  private cleanup() {
    this.isCleaningUp = true;
    
    if (this.volumeInterval) {
        clearInterval(this.volumeInterval);
        this.volumeInterval = null;
    }

    if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
    }
    
    if (this.inputScriptProcessor) {
        this.inputScriptProcessor.disconnect();
        this.inputScriptProcessor.onaudioprocess = null;
        this.inputScriptProcessor = null;
    }

    if (this.inputAnalyser) {
        this.inputAnalyser.disconnect();
        this.inputAnalyser = null;
    }

    if (this.outputAnalyser) {
        this.outputAnalyser.disconnect();
        this.outputAnalyser = null;
    }

    if (this.audioContext) {
        this.audioContext.close();
        this.audioContext = null;
    }

    if (this.outputAudioContext) {
        this.outputAudioContext.close();
        this.outputAudioContext = null;
    }

    if (this.session) {
        try {
            if (typeof this.session.close === 'function') {
                this.session.close();
            }
        } catch (e) {
            // Ignore if close is not a function or already closed
        }
        this.session = null;
    }
  }
}