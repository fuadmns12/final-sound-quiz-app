import type { Category } from '../types/quiz';

let currentUtterance: SpeechSynthesisUtterance | null = null;

const ED_WORDS_NEED_TRAILING_E = new Set(['lived', 'moved', 'loved', 'decided', 'invited']);
const DOUBLE_CONSONANT_AFTER_ED = /([bdfgmnprtv])\1$/i;

const stripSEsSuffix = (word: string): string => {
  const lowerWord = word.toLowerCase();

  if (lowerWord.endsWith('ies') && word.length > 3) {
    return `${word.slice(0, -3)}y`;
  }

  if (lowerWord.endsWith('zzes')) {
    return word.slice(0, -3);
  }

  if (/(sses|shes|ches|xes)$/i.test(lowerWord) || lowerWord.endsWith('uses')) {
    return word.slice(0, -2);
  }

  if (lowerWord.endsWith('ses')) {
    return word.slice(0, -1);
  }

  if (lowerWord.endsWith('s')) {
    return word.slice(0, -1);
  }

  return word;
};

const stripDEdSuffix = (word: string): string => {
  const lowerWord = word.toLowerCase();

  if (lowerWord.endsWith('ied') && word.length > 3) {
    return `${word.slice(0, -3)}y`;
  }

  if (lowerWord.endsWith('ed') && word.length > 2) {
    let stem = word.slice(0, -2);

    if (DOUBLE_CONSONANT_AFTER_ED.test(stem)) {
      stem = stem.slice(0, -1);
    }

    if (ED_WORDS_NEED_TRAILING_E.has(lowerWord)) {
      return `${stem}e`;
    }

    return stem;
  }

  if (lowerWord.endsWith('d') && word.length > 1) {
    return word.slice(0, -1);
  }

  return word;
};

export const toTtsWord = (word: string, category: Category): string => {
  const trimmedWord = word.trim();
  if (!trimmedWord) {
    return word;
  }

  return category === 's_es' ? stripSEsSuffix(trimmedWord) : stripDEdSuffix(trimmedWord);
};

const getPreferredVoice = (): SpeechSynthesisVoice | null => {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.name === 'Google US English') ||
    voices.find((v) => v.lang === 'en-US' && v.name.includes('Google')) ||
    voices.find((v) => v.lang === 'en-US') ||
    voices[0] ||
    null
  );
};

export const speak = (text: string, onEnd?: () => void): boolean => {
  if (!('speechSynthesis' in window)) return false;

  stopSpeaking();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.volume = 1;

  const voice = getPreferredVoice();
  if (voice) utterance.voice = voice;

  utterance.onend = () => {
    currentUtterance = null;
    onEnd?.();
  };

  utterance.onerror = () => {
    currentUtterance = null;
    onEnd?.();
  };

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
  return true;
};

export const stopSpeaking = (): void => {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  currentUtterance = null;
};

export const isSpeaking = (): boolean => {
  if (!('speechSynthesis' in window)) return false;
  return window.speechSynthesis.speaking;
};
