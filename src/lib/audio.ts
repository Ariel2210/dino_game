export type SfxKind = 'jump' | 'land' | 'over' | 'milestone';

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let currentMuted = false;

function getMutedInitial(): boolean {
  try {
    const raw = localStorage.getItem('dustbound:settings');
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { muted?: unknown };
    return parsed.muted === true;
  } catch {
    return false;
  }
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
  const Ctx = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext) {
    audioContext = new Ctx();
    masterGain = audioContext.createGain();
    masterGain.gain.value = currentMuted ? 0 : 0.18;
    masterGain.connect(audioContext.destination);
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }
  return audioContext;
}

function applyMutedToGain(muted: boolean): void {
  currentMuted = muted;
  if (!masterGain || !audioContext) return;
  const now = audioContext.currentTime;
  masterGain.gain.setValueAtTime(masterGain.gain.value, now);
  masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.18, now + 0.02);
}

export function setMuted(muted: boolean): void {
  applyMutedToGain(muted);
}

export function unlockAudio(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
}

function playTone(frequencyStart: number, frequencyEnd: number, duration: number, when: number): void {
  const ctx = audioContext;
  if (!ctx || !masterGain) return;
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequencyStart, when);
  if (frequencyEnd !== frequencyStart) {
    osc.frequency.linearRampToValueAtTime(frequencyEnd, when + duration);
  }
  gainNode.gain.setValueAtTime(0.0001, when);
  gainNode.gain.linearRampToValueAtTime(1, when + Math.min(0.01, duration * 0.3));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gainNode);
  gainNode.connect(masterGain);
  osc.onended = () => {
    try {
      osc.disconnect();
      gainNode.disconnect();
    } catch {
      // ignore disconnect errors
    }
  };
  osc.start(when);
  osc.stop(when + duration);
}

function playTwoTones(freq1: number, freq2: number, duration: number, gap: number): void {
  const ctx = audioContext;
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  playTone(freq1, freq1, duration, now);
  playTone(freq2, freq2, duration, now + gap);
}

export function playSfx(kind: SfxKind): void {
  if (currentMuted) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  if (kind === 'jump') {
    playTone(420, 620, 0.1, now);
  } else if (kind === 'land') {
    playTone(220, 120, 0.08, now);
  } else if (kind === 'over') {
    playTone(300, 90, 0.35, now);
  } else if (kind === 'milestone') {
    playTwoTones(660, 880, 0.09, 0.11);
  }
}

(function initMutedState(): void {
  currentMuted = getMutedInitial();
  if (typeof window !== 'undefined') {
    window.addEventListener('dustbound:settings', () => {
      try {
        const raw = localStorage.getItem('dustbound:settings');
        if (!raw) {
          applyMutedToGain(false);
          return;
        }
        const parsed = JSON.parse(raw) as { muted?: unknown };
        applyMutedToGain(parsed.muted === true);
      } catch {
        applyMutedToGain(false);
      }
    });
  }
})();