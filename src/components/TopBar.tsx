import { Plus } from 'lucide-react';
import type { AppView } from '../types/contract';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenNewModal: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'editor', label: 'Chat AI' },
  { id: 'contracts', label: 'Kontrak' },
  { id: 'templates', label: 'Template' },
  { id: 'clauses', label: 'Pustaka Klausul' },
];

export function TopBar({ activeView, onNavigate, onOpenNewModal }: TopBarProps) {
  return (
    <header className="no-print h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0">
      <button
        type="button"
        onClick={() => onNavigate('editor')}
        className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
      >
        AktaForge
      </button>

      <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                isActive
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenNewModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Chat Baru</span>
        </button>
      </div>
    </header>
  );
}
