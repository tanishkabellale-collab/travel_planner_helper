import { useCallback, useEffect, useState } from 'react';

export function useSpeech() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window;

  const [speakingId, setSpeakingId] = useState(null);
  const [speechNotice, setSpeechNotice] = useState('');

  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, [isSupported]);

  const speak = useCallback(
    (phrase) => {
      setSpeechNotice('');

      if (!isSupported) {
        setSpeechNotice(
          'Audio playback is not supported in this browser. Use the phonetic guide or Show Local mode instead.'
        );
        return;
      }

      if (speakingId === phrase.id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(phrase.translatedText);
      utterance.lang = phrase.speechLang || 'en-US';
      utterance.rate = 0.88; // Slightly slower for clarity while traveling.

      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = (phrase.speechLang || '').toLowerCase().split('-')[0];
      const matchedVoice = voices.find(
        (voice) =>
          voice.lang.toLowerCase() === (phrase.speechLang || '').toLowerCase() ||
          voice.lang.toLowerCase().startsWith(targetPrefix)
      );
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => setSpeakingId(phrase.id);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => {
        setSpeakingId(null);
        setSpeechNotice(
          `Your device may not have a ${phrase.languageName} voice installed. Try reading the phonetic guide or opening Show Local mode.`
        );
      };

      setSpeakingId(phrase.id);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, speakingId, stop]
  );

  return { isSupported, speakingId, speechNotice, setSpeechNotice, speak, stop };
}
