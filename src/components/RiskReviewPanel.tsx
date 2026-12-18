import { AlertTriangle, CheckCircle2, Loader2, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { MissingClauseSuggestion, RiskAnalysisResult } from '../types/contract';

interface RiskReviewPanelProps {
  analysis: RiskAnalysisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  isLocked: boolean;
  onRunAnalysis: () => void;
  onApplyRewrite: (clauseId: string, newContent: string) => void;
  onInsertMissingClause: (suggestion: MissingClauseSuggestion) => void;
}

const SEVERITY_CONFIG = {
  low: {
    label: 'Risiko Rendah',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50 border-emerald-200',
    Icon: CheckCircle2,
  },
  medium: {
    label: 'Risiko Sedang',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50 border-amber-200',
    Icon: AlertTriangle,
  },
  high: {
    label: 'Risiko Tinggi',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50 border-red-200',
    Icon: ShieldAlert,
  },
};

export function RiskReviewPanel({
  analysis,
  isAnalyzing,
  error,
  isLocked,
  onRunAnalysis,
  onApplyRewrite,
  onInsertMissingClause,
}: RiskReviewPanelProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Tinjauan Risiko & Celah Klausul AI
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit konsistensi komersial, batasan tanggung jawab, dan klausul yang terlewat.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Menganalisis...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{analysis ? 'Analisis Ulang' : 'Jalankan Audit Risiko'}</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {!analysis && !isAnalyzing && !error && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            Belum ada hasil audit risiko untuk kontrak ini
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            Jalankan Audit Risiko untuk mendeteksi klausul ambigu, ketimpangan kewajiban, dan rekomendasi pasal tambahan yang relevan dengan yurisdiksi Anda.
          </p>
        </div>
      )}

      {analysis && (
        <div className="space-y-6">
          {(() => {
            const cfg = SEVERITY_CONFIG[analysis.riskLevel] ?? SEVERITY_CONFIG.medium;
            const StatusIcon = cfg.Icon;
            return (
              <div className={`p-4 border rounded-xl ${cfg.bgClass}`}>
                <div className={`flex items-center gap-2 text-xs font-semibold ${cfg.textClass}`}>
                  <StatusIcon className="w-4 h-4 shrink-0" />
                  <span>Tingkat Eksposur Keseluruhan: {cfg.label}</span>
                </div>
                <p className="mt-2 text-sm text-slate-800 leading-relaxed">
                  {analysis.overallSummary}
                </p>
              </div>
            );
          })()}

          {analysis.findings.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-700">
                Temuan per Klausul ({analysis.findings.length})
              </h4>
              {analysis.findings.map((finding, idx) => {
                const cfg = SEVERITY_CONFIG[finding.severity] ?? SEVERITY_CONFIG.medium;
                const FindingIcon = cfg.Icon;
                return (
                  <div
                    key={`${finding.clauseId}-${idx}`}
                    className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {finding.clauseTitle}
                        </div>
                        <div className={`mt-1 inline-flex items-center gap-1.5 text-xs font-medium ${cfg.textClass}`}>
                          <FindingIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{cfg.label}</span>
                        </div>
                      </div>
                      {!isLocked && finding.clauseId && finding.suggestedRewrite && (
                        <button
                          type="button"
                          onClick={() => onApplyRewrite(finding.clauseId, finding.suggestedRewrite)}
                          className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Terapkan Saran Redaksi
                        </button>
                      )}
                    </div>

                    <div className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Masalah: </span>
                      {finding.issue}
                    </div>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Rekomendasi: </span>
                      {finding.recommendation}
                    </div>
                    {finding.suggestedRewrite && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                        <div className="font-semibold text-slate-900 mb-1">
                          Saran Redaksi Pengganti:
                        </div>
                        {finding.suggestedRewrite}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {analysis.missingClauses.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-700">
                Rekomendasi Klausul Tambahan ({analysis.missingClauses.length})
              </h4>
              {analysis.missingClauses.map((missing, idx) => (
                <div
                  key={`${missing.title}-${idx}`}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {missing.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Kategori: {missing.category}
                      </div>
                    </div>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => onInsertMissingClause(missing)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>Sisipkan ke Kontrak</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{missing.reason}</p>
                  <p className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                    {missing.draftContent}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
