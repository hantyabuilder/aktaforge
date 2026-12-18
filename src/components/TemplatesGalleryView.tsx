import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { CONTRACT_TEMPLATES } from '../data/templates';
import type { ContractLanguage, ContractType } from '../types/contract';

interface TemplatesGalleryViewProps {
  onUseTemplate: (type: ContractType, language: ContractLanguage) => void;
  onOpenAiWizard: () => void;
}

export function TemplatesGalleryView({
  onUseTemplate,
  onOpenAiWizard,
}: TemplatesGalleryViewProps) {
  const [language, setLanguage] = useState<ContractLanguage>('id');

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Template Perjanjian Bisnis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Mulai cepat dari kerangka kontrak komersial terstruktur atau susun kustom dengan AI.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setLanguage('id')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                language === 'id'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bahasa Indonesia
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAiWizard}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Susun Kustom AI</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CONTRACT_TEMPLATES.map((tpl) => {
          const isEn = language === 'en';
          const clauses = isEn ? tpl.clausesEn : tpl.clausesId;
          return (
            <div
              key={tpl.type}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  <span>{tpl.type}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{clauses.length} {isEn ? 'Articles' : 'Pasal'}</span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-slate-900">
                  {isEn ? tpl.labelEn : tpl.labelId}
                </h2>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {isEn ? tpl.summaryEn : tpl.summaryId}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-slate-500 tabular-nums truncate">
                  {tpl.defaultValue}
                </span>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl.type, language)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Gunakan</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
