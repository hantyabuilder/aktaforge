import { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { DEFAULT_CLAUSES_LIBRARY } from '../data/templates';
import type { ClauseItem, ContractLanguage, SavedClause } from '../types/contract';

interface ClauseLibraryViewProps {
  savedClauses: SavedClause[];
  isSignedIn: boolean;
  isLocked: boolean;
  onCreateClause: (payload: {
    title: string;
    category: string;
    language: ContractLanguage;
    content: string;
  }) => Promise<void>;
  onDeleteClause: (id: string) => Promise<void>;
  onInsertIntoContract: (clause: Omit<ClauseItem, 'id'>) => void;
}

export function ClauseLibraryView({
  savedClauses,
  isSignedIn,
  isLocked,
  onCreateClause,
  onDeleteClause,
  onInsertIntoContract,
}: ClauseLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | ContractLanguage>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [language, setLanguage] = useState<ContractLanguage>('id');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const combined = useMemo(() => {
    const customItems = savedClauses.map((c) => ({ ...c, isCustom: true }));
    const builtInItems = DEFAULT_CLAUSES_LIBRARY.map((c) => ({
      ...c,
      ownerId: 'system',
      isCustom: false,
    }));
    const all = [...customItems, ...builtInItems];
    const q = query.trim().toLowerCase();
    return all.filter((item) => {
      if (langFilter !== 'all' && item.language !== langFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    });
  }, [savedClauses, query, langFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setIsSaving(true);
    try {
      await onCreateClause({
        title: title.trim(),
        category,
        language,
        content: content.trim(),
      });
      setTitle('');
      setContent('');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Pustaka Klausul Standar
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Simpan klausul andalan perusahaan dan sisipkan ke kontrak aktif dengan satu klik.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari klausul..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['all', 'id', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLangFilter(lang)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  langFilter === lang
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'all' ? 'Semua' : lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Tambah Klausul Kustom
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSignedIn
                ? 'Tersimpan otomatis ke akun Google Anda.'
                : 'Tersimpan sementara di sesi ini; masuk Google untuk sinkronisasi cloud.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Klausul
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Mis. Ketentuan Audit Keamanan"
              className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {['Scope', 'Payment', 'Confidentiality', 'IP', 'Liability', 'Termination', 'General'].map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bahasa
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as ContractLanguage)}
                className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="id">Indonesia (ID)</option>
                <option value="en">English (EN)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Teks Hukum Klausul
            </label>
            <textarea
              rows={5}
              required
              maxLength={8000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tulis redaksi klausul standar perusahaan Anda..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full h-9 inline-flex items-center justify-center gap-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{isSaving ? 'Menyimpan...' : 'Simpan ke Pustaka'}</span>
          </button>
        </form>

        <div className="lg:col-span-2 space-y-3">
          {combined.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <div className="mt-0.5 text-xs text-slate-500">
                    <span>{item.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{item.language === 'en' ? 'English' : 'Bahasa Indonesia'}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{item.isCustom ? 'Pustaka Pribadi' : 'Standar Komersial'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      onInsertIntoContract({
                        title: item.title,
                        category: item.category,
                        content: item.content,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Sisipkan ke Kontrak</span>
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => void onDeleteClause(item.id)}
                      aria-label={`Hapus ${item.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {item.content}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
