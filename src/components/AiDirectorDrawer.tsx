import React, { useState } from 'react';
import { Check, Loader2, Send, Sparkles, X } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import {
  AiServiceError,
  askAiDirectorAssistant,
  AssistantResponse,
} from '../services/aiService';
import { StudioLanguage, StudioProject } from '../types/studio';

interface AiDirectorDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: StudioLanguage;
  project: StudioProject;
  onApplyPatch: (patch: AssistantResponse) => void;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  patch?: AssistantResponse;
  applied?: boolean;
}

export const AiDirectorDrawer: React.FC<AiDirectorDrawerProps> = ({
  open,
  onClose,
  lang,
  project,
  onApplyPatch,
}) => {
  const t = UI_COPY[lang];
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  if (!open) return null;

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;
    setErrorMsg(null);
    setTurns((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setLoading(true);
    try {
      const result = await askAiDirectorAssistant({
        message: clean,
        lang,
        project,
      });
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: result.reply,
          patch: result,
          applied: false,
        },
      ]);
    } catch (err) {
      if (err instanceof AiServiceError) {
        const hint = lang === 'uz' ? err.hintUz : err.hintEn;
        setErrorMsg(`${err.message}${hint ? ` — ${hint}` : ''}`);
      } else {
        setErrorMsg(
          lang === 'uz'
            ? 'Soʻrov bajarilmadi. Qaytadan urinib koʻring.'
            : err instanceof Error
            ? err.message
            : 'Request failed'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApply = (idx: number) => {
    const turn = turns[idx];
    if (!turn?.patch) return;
    onApplyPatch(turn.patch);
    setTurns((prev) => prev.map((it, i) => (i === idx ? { ...it, applied: true } : it)));
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#23273b] bg-[#0e101a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1f2336] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-white">
              <Sparkles className="h-4 w-4 text-[#f59e0b]" />
              {t.aiAssistant.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#94a3b8]">{t.aiAssistant.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#262a3d] bg-[#141724] text-[#cbd5e1] hover:text-white"
            aria-label={lang === 'uz' ? 'Yordamchini yopish' : 'Close AI Director'}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#1c2033] px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {t.aiAssistant.quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => sendPrompt(chip)}
                className="rounded-lg border border-[#2a2f47] bg-[#141727] px-2.5 py-1.5 text-left text-xs font-medium text-[#cbd5e1] transition-colors hover:border-[#6366f1] hover:text-white disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {turns.length === 0 && (
            <div className="rounded-xl border border-[#22263a] bg-[#131624] p-4 text-xs leading-relaxed text-[#94a3b8]">
              {lang === 'uz'
                ? 'Istalgan oʻzgartirishni yozing: masalan "2-sahnada kamera yaqinroq boʻlsin" yoki "hikoyani tezlashtir". AI toʻgʻridan-toʻgʻri sahnalarga qoʻllanadigan taklif beradi.'
                : 'Ask for any edit such as "make scene 2 closer" or "boost suspense". The AI will suggest concrete scene patches you can apply in one click.'}
            </div>
          )}

          {turns.map((turn, idx) => {
            const hasPatch =
              Boolean(turn.patch?.patchTitle) ||
              Boolean(turn.patch?.cityLaw) ||
              Boolean(turn.patch?.endingHook) ||
              Boolean(turn.patch?.sceneUpdates && turn.patch.sceneUpdates.length > 0);
            return (
              <div
                key={idx}
                className={`rounded-xl border p-3.5 text-sm ${
                  turn.role === 'user'
                    ? 'ml-6 border-[#313763] bg-[#191d36] text-white'
                    : 'mr-4 border-[#24283d] bg-[#121420] text-[#e2e8f0]'
                }`}
              >
                <p className="whitespace-pre-wrap text-xs leading-relaxed">{turn.text}</p>
                {turn.role === 'assistant' && hasPatch && (
                  <button
                    type="button"
                    onClick={() => handleApply(idx)}
                    disabled={turn.applied}
                    className={`mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      turn.applied
                        ? 'bg-[#064e3b] text-[#6ee7b7]'
                        : 'bg-[#4f46e5] text-white hover:bg-[#4338ca]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {turn.applied
                      ? t.aiAssistant.applied
                      : `${t.aiAssistant.applyPatch} (${turn.patch?.sceneUpdates?.length || 1})`}
                  </button>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#94a3b8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#818cf8]" />
              <span>{lang === 'uz' ? 'AI rejissor oʻylamoqda...' : 'AI director thinking...'}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-[#7f1d1d] bg-[#2a0f14] p-3 text-xs text-[#fecaca]">
              {errorMsg}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-2 border-t border-[#1f2336] bg-[#0c0d14] p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.aiAssistant.placeholder}
            className="min-h-[44px] flex-1 rounded-lg border border-[#282d44] bg-[#141725] px-3 text-sm text-white placeholder-[#64748b] focus:border-[#6366f1] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#4f46e5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338ca] disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            {t.aiAssistant.send}
          </button>
        </form>
      </div>
    </div>
  );
};
