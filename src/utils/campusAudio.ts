export interface CampusMusicTrack {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  progression: number[][];
  melody: number[];
  waveform: OscillatorType;
}

export const CAMPUS_MUSIC_TRACKS: CampusMusicTrack[] = [
  {
    id: 'majia-dawn',
    title: 'Majia Dawn Anthem',
    subtitle: 'JSUMAHS Ceremonial Chimes & Warm Keys',
    bpm: 92,
    // Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4
    progression: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 233.08, 293.66],
      [130.81, 196.0, 261.63, 349.23],
    ],
    melody: [523.25, 659.25, 587.33, 698.46, 523.25, 440.0, 466.16, 523.25],
    waveform: 'triangle',
  },
  {
    id: 'allied-serenity',
    title: 'Allied Health Serenity',
    subtitle: 'Calm Campus Courtyard Ambient Synth',
    bpm: 82,
    // Cmaj7 -> Am9 -> Fmaj7 -> G6
    progression: [
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 196.0, 246.94, 329.63],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melody: [659.25, 587.33, 523.25, 493.88, 440.0, 523.25, 587.33, 659.25],
    waveform: 'sine',
  },
  {
    id: 'informatics-pulse',
    title: 'Informatics Lab Pulse',
    subtitle: 'Computer Science & Health Data Groove',
    bpm: 100,
    // Gmaj7 -> Em7 -> Cmaj7 -> D6
    progression: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 246.94, 293.66, 392.0],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 293.66, 369.99],
    ],
    melody: [587.33, 659.25, 739.99, 783.99, 659.25, 587.33, 523.25, 587.33],
    waveform: 'triangle',
  },
];

export class CampusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private stepIndex = 0;
  private trackIndex = 0;
  private volume = 0.35;
  private muted = false;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    gainPeak: number,
    waveform: OscillatorType,
    delaySec = 0
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delaySec;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = waveform;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  private scheduleStep() {
    if (!this.playing) return;
    const track = CAMPUS_MUSIC_TRACKS[this.trackIndex % CAMPUS_MUSIC_TRACKS.length];
    const beatMs = (60 / track.bpm) * 1000;
    const chordIdx = Math.floor(this.stepIndex / 4) % track.progression.length;
    const subStep = this.stepIndex % 4;
    const chord = track.progression[chordIdx];

    if (subStep === 0) {
      chord.forEach((freq, idx) => {
        this.playTone(freq, (beatMs / 1000) * 3.8, 0.065, 'sine', idx * 0.03);
      });
    }

    const melodyFreq = track.melody[this.stepIndex % track.melody.length];
    this.playTone(melodyFreq, (beatMs / 1000) * 0.95, 0.08, track.waveform, 0.02);

    if (subStep === 2) {
      this.playTone(chord[1] * 2, (beatMs / 1000) * 0.65, 0.045, 'sine', 0.01);
    }

    this.stepIndex += 1;
    this.timerId = window.setTimeout(() => this.scheduleStep(), beatMs);
  }

  async start(trackIdx?: number): Promise<boolean> {
    if (typeof trackIdx === 'number') {
      this.trackIndex = trackIdx;
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.stopTimer();
    this.playing = true;
    this.scheduleStep();
    return true;
  }

  pause() {
    this.playing = false;
    this.stopTimer();
  }

  setTrack(trackIdx: number) {
    this.trackIndex = ((trackIdx % CAMPUS_MUSIC_TRACKS.length) + CAMPUS_MUSIC_TRACKS.length) % CAMPUS_MUSIC_TRACKS.length;
    this.stepIndex = 0;
    if (this.playing) {
      this.stopTimer();
      this.scheduleStep();
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  setVolume(vol: number) {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  private stopTimer() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  dispose() {
    this.pause();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
