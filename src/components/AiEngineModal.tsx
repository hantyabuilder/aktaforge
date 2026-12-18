import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Globe, Loader2, Server, X, XCircle } from 'lucide-react';
import {
  fetchServerProviderStatus,
  testLlamaConnection,
} from '../lib/aiClient';
import type {
  AiEngineConfig,
  AiProviderId,
  ServerProviderStatus,
} from '../types/contract';

interface AiEngineModalProps {
  isOpen: boolean;
  config: AiEngineConfig;
  onClose: () => void;
  onSave: (next: AiEngineConfig) => void;
}

const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Seimbang & Cepat)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Ultra Cepat)' },
];

const CLAUDE_MODELS = [
  { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
  { id: 'claude-3-7-sonnet-latest', label: 'Claude 3.7 Sonnet' },
  { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku' },
];

export function AiEngineModal({
  isOpen,
  config,
  onClose,
  onSave,
}: AiEngineModalProps) {
  const [draft, setDraft] = useState<AiEngineConfig>(config);
  const [status, setStatus] = useState<ServerProviderStatus | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(config);
    setTestResult(null);
    void fetchServerProviderStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleSelectProvider = (provider: AiProviderId) => {
    setTestResult(null);
    if (provider === 'gemini') {
      setDraft((prev) => ({
        ...prev,
        provider: 'gemini',
        model: GEMINI_MODELS.some((m) => m.id === prev.model)
          ? prev.model
          : 'gemini-4-hydrogen',
      }));
    } else if (provider === 'claude') {
      setDraft((prev) => ({
        ...prev,
        provider: 'claude',
        model: CLAUDE_MODELS.some((m) => m.id === prev.model)
          ? prev.model
          : 'claude-sonnet-4-5',
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        provider: 'llamacpp',
        model:
          prev.provider === 'llamacpp' && prev.model
            ? prev.model
            : status?.llamacppServer.defaultModel || 'local-model',
      }));
    }
  };

  const handleTestLlama = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const result = await testLlamaConnection(draft);
      setTestResult(result);
    } finally {
      setIsTesting(false);
    }
  };

  const handleApply = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-engine-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="ai-engine-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              Pengaturan Mesin AI
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih penyedia AI online (Gemini, Claude) atau server lokal llama.cpp.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan AI"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[76vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleSelectProvider('gemini')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                draft.provider === 'gemini'
                  ? 'border-blue-600 bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Globe className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Google Gemini</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                AI Cloud ·{' '}
                {status?.gemini.configured ? 'Terhubung' : 'Siap di Server'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectProvider('claude')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                draft.provider === 'claude'
                  ? 'border-blue-600 bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Server className="w-4 h-4 text-slate-800 shrink-0" />
                <span>Anthropic Claude</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                AI Cloud ·{' '}
                {status?.claude.configured ? 'Terhubung' : 'Perlu Secret Server'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectProvider('llamacpp')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                draft.provider === 'llamacpp'
                  ? 'border-blue-600 bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Cpu className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>llama.cpp</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                AI Lokal · Privasi Penuh
              </p>
            </button>
          </div>

          {draft.provider === 'gemini' && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Model Gemini
                </label>
                <select
                  value={draft.model}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, model: e.target.value }))
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Kredensial Gemini dikelola aman di sisi server melalui{' '}
                <span className="font-semibold">Settings &gt; Secrets</span>.
              </p>
            </div>
          )}

          {draft.provider === 'claude' && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Model Claude
                </label>
                <select
                  value={draft.model}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, model: e.target.value }))
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {CLAUDE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {status && !status.claude.configured ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 leading-relaxed">
                  <span className="font-semibold">Konfigurasi Server Diperlukan: </span>
                  Tambahkan variabel <span className="font-mono">ANTHROPIC_API_KEY</span> di panel{' '}
                  <span className="font-semibold">Settings &gt; Secrets</span> (atau file{' '}
                  <span className="font-mono">.env</span> saat dijalankan mandiri) agar permintaan ke Claude aktif.
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>ANTHROPIC_API_KEY aktif di server dan siap digunakan.</span>
                </div>
              )}
            </div>
          )}

          {draft.provider === 'llamacpp' && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mode Koneksi llama.cpp
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-lg">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, llamaMode: 'browser' }))
                    }
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      draft.llamaMode === 'browser'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Browser Langsung (Localhost)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, llamaMode: 'server' }))
                    }
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      draft.llamaMode === 'server'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Proxy Server (.env)
                  </button>
                </div>
              </div>

              {draft.llamaMode === 'browser' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Endpoint Lokal llama-server
                  </label>
                  <input
                    type="url"
                    value={draft.llamaUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, llamaUrl: e.target.value }))
                    }
                    placeholder="http://127.0.0.1:8080"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
                    Menghubungkan browser Anda langsung ke <span className="font-mono">llama-server</span> lokal (API OpenAI-compatible <span className="font-mono">/v1/chat/completions</span>). Contoh jalankan lokal:{' '}
                    <span className="font-mono text-slate-700">
                      llama-server -m model.gguf --host 127.0.0.1 --port 8080
                    </span>
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
                  Mode Proxy Server menggunakan variabel{' '}
                  <span className="font-mono font-medium">LLAMACPP_BASE_URL</span> di server
                  ({status?.llamacppServer.configured ? 'Terpasang' : 'Belum diatur di .env / Secrets'}).
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama / Alias Model GGUF
                </label>
                <input
                  type="text"
                  value={draft.model}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, model: e.target.value }))
                  }
                  placeholder="local-model"
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleTestLlama()}
                  disabled={isTesting}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isTesting && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>Tes Koneksi llama.cpp</span>
                </button>
              </div>

              {testResult && (
                <div
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                    testResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            Gunakan Mesin AI Ini
          </button>
        </div>
      </div>
    </div>
  );
}
