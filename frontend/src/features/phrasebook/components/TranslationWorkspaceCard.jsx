import { useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Languages,
  Mic,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Select } from '../../../components/ui/Select';
import {
  SUPPORTED_LANGUAGES,
  TRANSLATION_CONTEXTS,
  getLanguageMeta,
} from '../utils/languageConfig';
import {
  unconfiguredTranslationProvider,
  validateTranslationRequest,
} from '../utils/translationEngine';
import {
  detectSpeechCapabilities,
  findBestVoiceForLanguage,
} from '../utils/speechCapabilities';
import { unconfiguredOcrProvider } from '../utils/ocrAdapter';

export function TranslationWorkspaceCard({
  defaultTargetLang = 'hi',
  provider = unconfiguredTranslationProvider,
  ocrProvider = unconfiguredOcrProvider,
}) {
  const speechCaps = detectSpeechCapabilities();

  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState(defaultTargetLang);
  const [context, setContext] = useState('general');
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ocrNotice, setOcrNotice] = useState('');

  const targetMeta = getLanguageMeta(targetLang);

  async function handleTranslate(e) {
    e.preventDefault();
    setErrorMsg('');
    setResult(null);

    const validationError = validateTranslationRequest({
      text: inputText,
      sourceLang,
      targetLang,
      context,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsTranslating(true);
    try {
      const res = await provider.translate({
        text: inputText,
        sourceLang,
        targetLang,
        context,
      });
      if (!res.ok) {
        setErrorMsg(res.errorMessage || 'Translation provider unavailable.');
      } else {
        setResult(res);
      }
    } finally {
      setIsTranslating(false);
    }
  }

  function handleSpeakResult() {
    if (!result?.translatedText || !speechCaps.ttsSupported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(result.translatedText);
    utterance.lang = targetMeta?.speech_lang || targetLang;
    const matched = findBestVoiceForLanguage(
      window.speechSynthesis.getVoices(),
      utterance.lang
    );
    if (matched) utterance.voice = matched;
    utterance.onend = () => setIsPaused(false);
    setIsPaused(false);
    window.speechSynthesis.speak(utterance);
  }

  function handleTogglePause() {
    if (!speechCaps.pauseResumeSupported) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }

  async function handleCopy() {
    if (!result?.translatedText || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  }

  function handleSpeechToText() {
    if (!speechCaps.sttSupported) {
      setErrorMsg('Speech-to-text recognition is not supported in this browser.');
      return;
    }
    const win = window;
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    const rec = new Recognition();
    rec.lang = getLanguageMeta(sourceLang)?.speech_lang || 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) setInputText(transcript);
    };
    rec.onerror = () => setErrorMsg('Could not capture voice input. Try typing instead.');
    rec.start();
  }

  async function handleOcrSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await ocrProvider.extractText(file);
    setOcrNotice(res.errorMessage || (res.extractedText ? `Extracted: ${res.extractedText}` : ''));
    if (res.ok && res.extractedText) {
      setInputText(res.extractedText);
    }
    e.target.value = '';
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Multilingual Translation Workspace (15 Languages)
          </CardTitle>
          <Badge variant={provider.isConfigured ? 'success' : 'warning'}>
            {provider.isConfigured ? provider.name : 'Bhashini Unconfigured'}
          </Badge>
        </div>
        <CardDescription>
          10 Indian languages (Hindi, Marathi, Bengali, Gujarati, Tamil, Telugu, Kannada, Malayalam, Punjabi, English) + 5 international languages (Japanese, French, Spanish, German, Arabic).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {!provider.isConfigured && (
          <Alert variant="info" title="Live machine translation not yet configured">
            The Bhashini Edge Function adapter is integration-ready but inactive until server-side credentials are set. We never fabricate live translations — curated offline phrasebooks below remain fully usable.
          </Alert>
        )}

        <form onSubmit={handleTranslate} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="Source Language" value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}>
              <option value="auto">Auto-detect (when supported)</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.native_name})
                </option>
              ))}
            </Select>

            <Select label="Target Language" value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.native_name})
                </option>
              ))}
            </Select>

            <Select label="Travel Context" value={context} onChange={(e) => setContext(e.target.value)}>
              {TRANSLATION_CONTEXTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>

          <textarea
            aria-label="Text to translate"
            rows={3}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type or speak a travel phrase to translate..."
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" isLoading={isTranslating}>
              Translate
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleSpeechToText}
              disabled={!speechCaps.sttSupported}
              title={speechCaps.sttSupported ? 'Speak phrase' : 'Speech recognition unavailable in this browser'}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              {speechCaps.sttSupported ? 'Speak Input' : 'Mic Unsupported'}
            </Button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Photo OCR (Ready)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleOcrSelect}
              />
            </label>
          </div>
        </form>

        {errorMsg && <Alert variant="warning">{errorMsg}</Alert>}
        {ocrNotice && <Alert variant="info" title="OCR status">{ocrNotice}</Alert>}

        {result && (
          <div className="space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-800/60 dark:bg-brand-950/20">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="success">Live Translation ({result.providerName})</Badge>
              <div className="flex gap-1.5">
                {speechCaps.ttsSupported && (
                  <>
                    <Button size="sm" variant="ghost" onClick={handleSpeakResult} aria-label="Play translation">
                      <Volume2 className="h-4 w-4" />
                    </Button>
                    {speechCaps.pauseResumeSupported && (
                      <Button size="sm" variant="ghost" onClick={handleTogglePause} aria-label={isPaused ? 'Resume' : 'Pause'}>
                        {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                      </Button>
                    )}
                  </>
                )}
                <Button size="sm" variant="ghost" onClick={handleCopy} aria-label="Copy translation">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <p
              dir={targetMeta?.direction || 'ltr'}
              className="text-xl font-semibold text-slate-900 dark:text-slate-100"
            >
              {result.translatedText}
            </p>
            {result.transliteration && (
              <p className="text-xs italic text-slate-600 dark:text-slate-400">
                {result.transliteration}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
