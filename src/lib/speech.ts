/**
 * Turkish Speech Synthesis & Recognition Helper
 * Ported from vanilla script.js (cleanForSpeech, refreshTurkishVoice, speakTurkish)
 * Ensures emojis, markdown symbols, and currency icons are stripped before TTS.
 */

let cachedTurkishVoice: SpeechSynthesisVoice | null = null;
let voicesInitialized = false;

export function cleanForSpeech(text: string): string {
  return String(text || '')
    // Strip surrogate-pair emojis and miscellaneous symbols
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
    .replace(/[\u2600-\u27BF]/g, '')
    // Convert common math expressions into natural spoken Turkish before stripping markdown symbols
    .replace(/(\w+)\s*\^\s*(\w+)/g, '$1 üzeri $2')
    .replace(/>=|≥/g, ' büyük eşittir ')
    .replace(/<=|≤/g, ' küçük eşittir ')
    .replace(/!=|≠/g, ' eşit değildir ')
    // Strip markdown formatting characters
    .replace(/[*_~`#>]/g, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

export function refreshTurkishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    return cachedTurkishVoice;
  }

  const trVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('tr')
  );

  // Prefer natural/online neural Turkish voices (Google, Microsoft Emel/Ahmet, Yelda, etc.)
  const preferred = trVoices.find(
    (v) =>
      /natural|online|google|emel|ahmet|yelda|filiz/i.test(v.name)
  );

  cachedTurkishVoice = preferred || trVoices[0] || null;
  return cachedTurkishVoice;
}

export function initVoiceSupport(): void {
  if (voicesInitialized || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  voicesInitialized = true;
  refreshTurkishVoice();
  if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
    window.speechSynthesis.onvoiceschanged = () => {
      refreshTurkishVoice();
    };
  }
}

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakTurkish(text: string, options: SpeakOptions = {}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.();
    return false;
  }

  initVoiceSupport();
  const cleaned = cleanForSpeech(text);
  if (!cleaned) {
    options.onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = 'tr-TR';
    utterance.rate = options.rate ?? 0.98;
    utterance.pitch = options.pitch ?? 1.02;

    const voice = cachedTurkishVoice || refreshTurkishVoice();
    if (voice) {
      utterance.voice = voice;
    }

    if (options.onStart) utterance.onstart = () => options.onStart?.();
    if (options.onEnd) utterance.onend = () => options.onEnd?.();
    if (options.onError) utterance.onerror = () => options.onError?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancellation errors
    }
  }
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as Record<string, unknown>;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}
