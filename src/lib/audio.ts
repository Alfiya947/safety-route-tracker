export class Siren {
  private audioCtx: AudioContext | null = null;
  private oscillator1: OscillatorNode | null = null;
  private oscillator2: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private lfo: OscillatorNode | null = null;
  private isRunning = false;

  constructor() {
    // We initialize context on demand to satisfy browser autoplay policies
  }

  private init() {
    if (this.audioCtx) return;
    this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }

  start() {
    if (this.isRunning) return;
    this.init();
    if (!this.audioCtx) return;

    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    this.isRunning = true;

    // Create Oscillators
    this.oscillator1 = this.audioCtx.createOscillator();
    this.oscillator2 = this.audioCtx.createOscillator();
    this.gainNode = this.audioCtx.createGain();
    this.lfo = this.audioCtx.createOscillator();

    // Configure Siren Oscillators
    this.oscillator1.type = 'square';
    this.oscillator1.frequency.setValueAtTime(600, this.audioCtx.currentTime);
    
    this.oscillator2.type = 'sawtooth';
    this.oscillator2.frequency.setValueAtTime(605, this.audioCtx.currentTime);

    // LFO to create the "wailing" effect (oscillating frequency)
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(0.5, this.audioCtx.currentTime); // 0.5Hz cycle

    const lfoGain = this.audioCtx.createGain();
    lfoGain.gain.setValueAtTime(200, this.audioCtx.currentTime); // Frequency variation range

    // Connect LFO to Oscillator frequencies
    this.lfo.connect(lfoGain);
    lfoGain.connect(this.oscillator1.frequency);
    lfoGain.connect(this.oscillator2.frequency);

    // Initial Gain (Volume) - High decibel feel
    this.gainNode.gain.setValueAtTime(0, this.audioCtx.currentTime);
    this.gainNode.gain.linearRampToValueAtTime(0.5, this.audioCtx.currentTime + 0.1);

    // Route everything to speakers
    this.oscillator1.connect(this.gainNode);
    this.oscillator2.connect(this.gainNode);
    this.gainNode.connect(this.audioCtx.destination);

    // Start everything
    this.oscillator1.start();
    this.oscillator2.start();
    this.lfo.start();
  }

  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;

    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.1);
      setTimeout(() => {
        this.oscillator1?.stop();
        this.oscillator2?.stop();
        this.lfo?.stop();
        this.oscillator1?.disconnect();
        this.oscillator2?.disconnect();
        this.lfo?.disconnect();
        this.gainNode?.disconnect();
      }, 100);
    }
  }

  toggle() {
    if (this.isRunning) {
      this.stop();
    } else {
      this.start();
    }
  }
}
