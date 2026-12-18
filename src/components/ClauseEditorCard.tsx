import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ClauseItem, ContractLanguage } from '../types/contract';

interface ClauseEditorCardProps {
  clause: ClauseItem;
  index: number;
  total: number;
  language: ContractLanguage;
  isLocked: boolean;
  onChange: (updated: ClauseItem) => void;
  onMove: (direction: 'up' | 'down') => void;
  onDelete: () => void;
  onSaveToLibrary: (clause: ClauseItem) => void;
  onAiRewrite: (clause: ClauseItem, instruction: string) => Promise<{
    title: string;
    content: string;
    rationale: string;
  }>;
}

const CATEGORIES = [
  'Scope',
  'Payment',
  'Confidentiality',
  'IP',
  'Liability',
  'Termination',
  'General',
];

const REWRITE_PRESETS_ID = [
  'Perketat perlindungan bagi Pihak Pertama',
  'Seimbangkan kewajiban kedua belah pihak',
  'Sederhanakan agar lebih ringkas dan jelas',
  'Tambahkan mekanisme masa perbaikan 14 hari',
];

const REWRITE_PRESETS_EN = [
  'Strengthen protection for First Party',
  'Make obligations mutually balanced',
  'Simplify into concise plain language',
  'Add a 14-day written cure period',
];

export function ClauseEditorCard({
  clause,
  index,
  total,
  language,
  isLocked,
  onChange,
  onMove,
  onDelete,
  onSaveToLibrary,
  onAiRewrite,
}: ClauseEditorCardProps) {
  const [showAiBox, setShowAiBox] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [isRewriting, setIsRewriting] = useState(false);
  const [rationale, setRationale] = useState<string | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  const presets = language === 'en' ? REWRITE_PRESETS_EN : REWRITE_PRESETS_ID;

  const handleRunRewrite = async (promptText: string) => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt || isLocked) return;
    setIsRewriting(true);
    setRewriteError(null);
    setRationale(null);
    try {
      const result = await onAiRewrite(clause, cleanPrompt);
      onChange({
        ...clause,
        title: result.title || clause.title,
        content: result.content || clause.content,
      });
      setRationale(result.rationale || null);
      setInstruction('');
    } catch (err) {
      setRewriteError(
        err instanceof Error ? err.message : 'Gagal merevisi klausul.',
      );
    } finally {
      setIsRewriting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 transition-colors">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="font-mono text-xs font-medium text-slate-500 tabular-nums shrink-0">
            {language === 'en' ? `Art. ${index + 1}` : `Pasal ${index + 1}`}
          </span>
          <input
            type="text"
            value={clause.title}
            disabled={isLocked}
            maxLength={200}
            onChange={(e) => onChange({ ...clause, title: e.target.value })}
            aria-label={`Judul pasal ${index + 1}`}
            className="min-w-0 flex-1 text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-blue-600 focus:outline-none py-0.5 disabled:opacity-70"
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <select
            value={clause.category || 'General'}
            disabled={isLocked}
            onChange={(e) => onChange({ ...clause, category: e.target.value })}
            aria-label="Kategori klausul"
            className="h-8 px-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {!isLocked && (
            <>
              <button
                type="button"
                onClick={() => setShowAiBox((prev) => !prev)}
                className={`inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showAiBox
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Revisi AI</span>
              </button>

              <button
                type="button"
                onClick={() => onSaveToLibrary(clause)}
                title="Simpan ke Pustaka Klausul"
                aria-label="Simpan ke Pustaka Klausul"
                className="h-8 w-8 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onMove('up')}
                disabled={index === 0}
                aria-label="Geser ke atas"
                className="h-8 w-8 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md disabled:opacity-30 transition-colors cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onMove('down')}
                disabled={index === total - 1}
                aria-label="Geser ke bawah"
                className="h-8 w-8 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md disabled:opacity-30 transition-colors cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onDelete}
                aria-label="Hapus klausul"
                className="h-8 w-8 inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      <textarea
        rows={4}
        value={clause.content}
        disabled={isLocked}
        maxLength={8000}
        onChange={(e) => onChange({ ...clause, content: e.target.value })}
        aria-label={`Isi pasal ${index + 1}`}
        className="w-full px-3 py-2 text-sm text-slate-700 leading-relaxed bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-75 resize-y"
      />

      {rationale && (
        <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
          <span className="font-semibold">Catatan Revisi AI: </span>
          {rationale}
        </div>
      )}

      {showAiBox && !isLocked && (
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          {rewriteError && (
            <div className="text-xs text-red-600">{rewriteError}</div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isRewriting}
                onClick={() => handleRunRewrite(preset)}
                className="px-2.5 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleRunRewrite(instruction);
                }
              }}
              placeholder={
                language === 'en'
                  ? 'Custom AI instruction for this clause...'
                  : 'Instruksi revisi kustom untuk klausul ini...'
              }
              className="flex-1 h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="button"
              disabled={isRewriting || !instruction.trim()}
              onClick={() => handleRunRewrite(instruction)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRewriting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Merevisi...</span>
                </>
              ) : (
                <span>Terapkan</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
