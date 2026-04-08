import { VoiceIntent } from '../types';

const INTENTS = {
  navigate_to: [
    /navigate to (.+)/i,
    /take me to (.+)/i,
    /go to (.+)/i,
    /route to (.+)/i,
    /directions to (.+)/i,
    /how do i get to (.+)/i,
  ],
  find_safest_route: [
    /find safest route/i,
    /safest way/i,
    /safe route/i,
    /show.*safest path/i,
    /which route.*safer/i,
    /prioritize safety/i,
  ],
  is_area_safe: [
    /is this area safe/i,
    /how safe is here/i,
    /am i in a safe area/i,
    /check safety here/i,
    /is it safe around here/i,
  ],
  is_it_safe_at_night: [
    /is it safe at night/i,
    /safe to walk at night/i,
    /night safety/i,
    /safe after dark/i,
  ],
  help_panic: [
    /^help$/i,
    /^emergency$/i,
    /help me/i,
    /i need help/i,
    /i feel unsafe/i,
    /i'?m in danger/i,
    /alert.*contacts/i,
  ],
  cancel_panic: [
    /cancel emergency/i,
    /false alarm/i,
    /i'?m safe now/i,
    /deactivate panic/i,
  ],
};

export function parseIntent(text: string): VoiceIntent {
  const normalizedText = text.trim().toLowerCase();

  for (const [intent, patterns] of Object.entries(INTENTS)) {
    for (const pattern of patterns) {
      const match = normalizedText.match(pattern);
      if (match) {
        const slots: Record<string, string> = {};

        if (intent === 'navigate_to' && match[1]) {
          slots.destination = match[1].trim();
        }

        return {
          intent,
          slots,
          confidence: 0.9,
        };
      }
    }
  }

  return {
    intent: 'unknown',
    slots: {},
    confidence: 0.0,
  };
}

export class VoiceRecognition {
  private recognition: any;
  private isListening = false;
  private onResultCallback?: (text: string) => void;
  private onErrorCallback?: (error: string) => void;

  constructor() {
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new (window as any).webkitSpeechRecognition();
    } else if ('SpeechRecognition' in window) {
      this.recognition = new (window as any).SpeechRecognition();
    }

    if (this.recognition) {
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (this.onResultCallback) {
          this.onResultCallback(transcript);
        }
        this.isListening = false;
      };

      this.recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (this.onErrorCallback) {
          this.onErrorCallback(event.error);
        }
        this.isListening = false;
      };

      this.recognition.onend = () => {
        this.isListening = false;
      };
    }
  }

  isSupported(): boolean {
    return !!this.recognition;
  }

  start(onResult: (text: string) => void, onError?: (error: string) => void) {
    if (!this.recognition) {
      if (onError) {
        onError('Speech recognition not supported');
      }
      return;
    }

    if (this.isListening) {
      return;
    }

    this.onResultCallback = onResult;
    this.onErrorCallback = onError;
    this.isListening = true;

    try {
      this.recognition.start();
    } catch (error) {
      console.error('Error starting recognition:', error);
      this.isListening = false;
      if (onError) {
        onError('Failed to start recognition');
      }
    }
  }

  stop() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  getIsListening(): boolean {
    return this.isListening;
  }
}

export class TextToSpeech {
  private synth: SpeechSynthesis | null = null;

  constructor() {
    if ('speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  isSupported(): boolean {
    return !!this.synth;
  }

  speak(text: string, options: { rate?: number; pitch?: number; volume?: number } = {}) {
    if (!this.synth) {
      console.warn('Text-to-speech not supported');
      return;
    }

    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = options.rate || 1.0;
    utterance.pitch = options.pitch || 1.0;
    utterance.volume = options.volume || 1.0;

    this.synth.speak(utterance);
  }

  cancel() {
    if (this.synth) {
      this.synth.cancel();
    }
  }
}
