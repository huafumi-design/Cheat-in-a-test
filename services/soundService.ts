class SoundService {
  private audioCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;

  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.connect(this.audioCtx.destination);
    }
  }

  playAlert() {
    this.playTone(600, 'sawtooth', 0.1, 0.5);
    setTimeout(() => this.playTone(800, 'sawtooth', 0.1, 0.5), 150);
  }

  playBusted() {
    this.playTone(100, 'sawtooth', 0.5, 1.0);
    this.playTone(80, 'square', 0.5, 1.0);
  }

  playSuccess() {
    this.playTone(1200, 'sine', 0.05, 0.1);
  }

  playHeartbeat() {
     this.playTone(60, 'sine', 0.05, 0.1);
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number) {
    if (!this.audioCtx || !this.gainNode) return;
    
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
    
    gain.gain.setValueAtTime(volume, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.gainNode);
    
    osc.start();
    osc.stop(this.audioCtx.currentTime + duration);
  }
}

export const soundService = new SoundService();