import { useMemo, useState } from 'react';
import { FilePlus2, Search, Trash2 } from 'lucide-react';
import type { ContractDocument, ContractStatus } from '../types/contract';

interface ContractsDirectoryViewProps {
  contracts: ContractDocument[];
  activeContractId: string;
  isLoading: boolean;
  isSignedIn: boolean;
  onSelectContract: (contract: ContractDocument) => void;
  onDeleteContract: (id: string) => void;
  onOpenNewModal: () => void;
  onSignIn: () => void;
}

const STATUS_LABELS: Record<ContractStatus, { label: string; textClass: string }> = {
  draft: { label: 'Draf', textClass: 'text-slate-600' },
  review: { label: 'Tinjauan', textClass: 'text-amber-700' },
  finalized: { label: 'Final', textClass: 'text-emerald-700' },
};

export function ContractsDirectoryView({
  contracts,
  activeContractId,
  isLoading,
  isSignedIn,
  onSelectContract,
  onDeleteContract,
  onOpenNewModal,
  onSignIn,
}: ContractsDirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContractStatus>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contracts.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.partyAName.toLowerCase().includes(q) ||
        item.partyBName.toLowerCase().includes(q) ||
        item.contractType.toLowerCase().includes(q)
      );
    });
  }, [contracts, query, statusFilter]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Direktori Kontrak Bisnis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola seluruh draf, tinjauan, dan perjanjian komersial yang tersimpan.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Masuk Google untuk Cloud Sync
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4 shrink-0" />
            <span>Buat Kontrak Baru</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul kontrak, nama pihak, atau jenis..."
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'draft', label: 'Draf' },
              { id: 'review', label: 'Tinjauan' },
              { id: 'finalized', label: 'Final' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-11 px-4 flex items-center gap-4 animate-pulse">
                <div className="h-3.5 bg-slate-200 rounded w-1/3" />
                <div className="h-3.5 bg-slate-100 rounded w-1/4" />
                <div className="h-3.5 bg-slate-100 rounded w-1/6 ml-auto" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              Tidak ada kontrak yang cocok
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Buat kontrak baru dengan AI atau ubah kata kunci pencarian Anda.
            </p>
            <button
              type="button"
              onClick={onOpenNewModal}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Buat Kontrak Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Judul Perjanjian</th>
                  <th className="py-2.5 px-4">Para Pihak</th>
                  <th className="py-2.5 px-4">Jenis</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Nilai Kontrak</th>
                  <th className="py-2.5 px-4 text-right">Pasal</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const statusCfg = STATUS_LABELS[item.status] ?? STATUS_LABELS.draft;
                  const isCurrent = item.id === activeContractId;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelectContract(item)}
                      className={`h-11 cursor-pointer transition-colors ${
                        isCurrent ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-4 font-medium text-slate-900 max-w-xs truncate">
                        {item.title}
                      </td>
                      <td className="py-2 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {item.partyAName} · {item.partyBName}
                      </td>
                      <td className="py-2 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {item.contractType} · {item.language.toUpperCase()}
                      </td>
                      <td className={`py-2 px-4 text-xs font-semibold whitespace-nowrap ${statusCfg.textClass}`}>
                        {statusCfg.label}
                      </td>
                      <td className="py-2 px-4 text-xs font-mono tabular-nums text-slate-700 text-right whitespace-nowrap">
                        {item.contractValue || '—'}
                      </td>
                      <td className="py-2 px-4 text-xs font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                        {item.clauses.length}
                      </td>
                      <td
                        className="py-2 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onDeleteContract(item.id)}
                          aria-label={`Hapus ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
