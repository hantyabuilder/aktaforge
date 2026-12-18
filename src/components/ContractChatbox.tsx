import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Cpu,
  FileCheck2,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { AiEngineConfig, ChatMessage } from '../types/contract';

interface ContractChatboxProps {
  messages: ChatMessage[];
  hasDraft: boolean;
  isLocked: boolean;
  isSending: boolean;
  aiEngine: AiEngineConfig;
  error: string | null;
  onSendMessage: (text: string) => Promise<void>;
  onOpenAiSettings: () => void;
  onOpenFormModal: () => void;
  onViewDocument: () => void;
}

const STARTER_PROMPTS = [
  'Buatkan kontrak jasa pengembangan software senilai Rp 120 juta antara PT Nusantara Digital dan CV Mitra Karya dengan termin 3 tahap.',
  'Susun perjanjian kerahasiaan timbal balik (NDA) untuk penjajakan kerja sama investasi startup teknologi.',
  'Buat perjanjian kemitraan distribusi produk dengan skema bagi hasil 60/40 selama 12 bulan di Jakarta.',
  'Buatkan perjanjian berlangganan SaaS B2B tahunan senilai Rp 96 juta per tahun dengan jaminan SLA 99,9%.',
];

const FOLLOWUP_PROMPTS = [
  'Tambahkan pasal penalti keterlambatan 1% per minggu',
  'Perketat perlindungan hak kekayaan intelektual',
  'Ubah termin pembayaran jadi 50% DP dan 50% pelunasan',
  'Terjemahkan seluruh kontrak ke Bahasa Inggris',
];

export function ContractChatbox({
  messages,
  hasDraft,
  isLocked,
  isSending,
  aiEngine,
  error,
  onSendMessage,
  onOpenAiSettings,
  onOpenFormModal,
  onViewDocument,
}: ContractChatboxProps) {
  const [input, setInput] = useState('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending || isLocked) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  const handleQuickPrompt = async (promptText: string) => {
    if (isSending || isLocked) return;
    await onSendMessage(promptText);
  };

  const providerLabel =
    aiEngine.provider === 'gemini'
      ? 'Gemini'
      : aiEngine.provider === 'claude'
        ? 'Claude'
        : 'llama.cpp';

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat Thread */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto pt-4 space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Mulai susun kontrak bisnis lewat percakapan
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Ceritakan kebutuhan perjanjian Anda—seperti jenis kerja sama, nama pihak, nilai kontrak, atau syarat khusus. Dokumen akan langsung disusun dan diperbarui di sebelah kanan.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">
                Contoh perintah untuk memulai
              </div>
              <div className="grid grid-cols-1 gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isSending}
                    onClick={() => void handleQuickPrompt(prompt)}
                    className="text-left p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center gap-4 text-xs text-slate-500">
              <button
                type="button"
                onClick={onOpenFormModal}
                className="text-blue-700 hover:text-blue-800 font-medium hover:underline cursor-pointer"
              >
                Atau gunakan formulir detail terstruktur
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>

                    {!isUser && msg.updatedContractTitle && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                          <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span className="truncate font-medium text-slate-900">
                            {msg.updatedContractTitle}
                          </span>
                          {typeof msg.clauseCount === 'number' && (
                            <span className="text-slate-500 tabular-nums shrink-0">
                              · {msg.clauseCount} Pasal
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={onViewDocument}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer xl:hidden"
                        >
                          Lihat Dokumen
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex justify-start">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-700 shrink-0" />
                  <span>AI sedang menyusun dan memperbarui naskah kontrak...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* Composer Footer */}
      <div className="border-t border-slate-200 p-4 bg-white space-y-2.5">
        {error && (
          <div className="px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}

        {isLocked ? (
          <div className="px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-700 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              Kontrak ini berstatus Final. Buka kembali ke Draf di panel atas jika ingin merevisi lewat chat.
            </span>
          </div>
        ) : (
          <>
            {hasDraft && messages.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {FOLLOWUP_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={isSending}
                    onClick={() => void handleQuickPrompt(chip)}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="border border-slate-300 rounded-xl bg-white focus-within:ring-2 focus-within:ring-blue-600 focus-within:border-transparent overflow-hidden"
            >
              <textarea
                rows={2}
                value={input}
                disabled={isSending}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit();
                  }
                }}
                placeholder={
                  hasDraft
                    ? 'Minta AI ubah klausul, tambah pasal, ganti nilai, atau terjemahkan...'
                    : 'Ceritakan kontrak bisnis yang ingin Anda buat...'
                }
                className="w-full px-3.5 pt-3 pb-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none resize-none"
              />

              <div className="px-3 py-2 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onOpenAiSettings}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>
                    {providerLabel} · {aiEngine.model}
                  </span>
                </button>

                <button
                  type="submit"
                  disabled={isSending || !input.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : hasDraft ? (
                    <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{hasDraft ? 'Kirim' : 'Buat Kontrak'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
