import { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import type {
  AiEngineConfig,
  ContractLanguage,
  ContractType,
  GenerateContractRequest,
} from '../types/contract';
import { CONTRACT_TEMPLATES } from '../data/templates';

interface GenerateContractModalProps {
  isOpen: boolean;
  aiEngine: AiEngineConfig;
  onOpenAiSettings: () => void;
  onClose: () => void;
  onGenerate: (payload: GenerateContractRequest) => Promise<void>;
}

const CONTRACT_TYPE_OPTIONS: Array<{ value: ContractType; label: string }> = [
  { value: 'MSA', label: 'Master Service Agreement (MSA)' },
  { value: 'NDA', label: 'Perjanjian Kerahasiaan (NDA)' },
  { value: 'SaaS', label: 'Perjanjian Berlangganan SaaS' },
  { value: 'Partnership', label: 'Kerja Sama Kemitraan (Partnership)' },
  { value: 'Employment', label: 'Perjanjian Kerja Karyawan' },
  { value: 'Vendor', label: 'Perjanjian Pengadaan Vendor' },
  { value: 'IPAssignment', label: 'Pengalihan Kekayaan Intelektual (IP)' },
  { value: 'Custom', label: 'Kontrak Bisnis Kustom' },
];

export function GenerateContractModal({
  isOpen,
  aiEngine,
  onOpenAiSettings,
  onClose,
  onGenerate,
}: GenerateContractModalProps) {
  const [contractType, setContractType] = useState<ContractType>('MSA');
  const [language, setLanguage] = useState<ContractLanguage>('id');
  const [jurisdiction, setJurisdiction] = useState('Republik Indonesia');
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [partyAName, setPartyAName] = useState('PT Nusantara Karya Digital');
  const [partyARole, setPartyARole] = useState('Pihak Pertama');
  const [partyAAddress, setPartyAAddress] = useState(
    'Jl. Jenderal Sudirman Kav. 52-53, Jakarta Selatan',
  );
  const [partyBName, setPartyBName] = useState('PT Mitra Solusi Teknologi');
  const [partyBRole, setPartyBRole] = useState('Pihak Kedua');
  const [partyBAddress, setPartyBAddress] = useState(
    'Jl. Asia Afrika No. 112, Bandung',
  );
  const [contractValue, setContractValue] = useState('IDR 150.000.000');
  const [duration, setDuration] = useState('12 bulan');
  const [scopeSummary, setScopeSummary] = useState(
    'Pengembangan dan pemeliharaan platform perangkat lunak enterprise beserta dukungan teknis SLA 99.9%.',
  );
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: ContractType) => {
    setContractType(nextType);
    const tpl = CONTRACT_TEMPLATES.find((item) => item.type === nextType);
    if (tpl) {
      setPartyARole(language === 'en' ? tpl.defaultPartyARoleEn : tpl.defaultPartyARoleId);
      setPartyBRole(language === 'en' ? tpl.defaultPartyBRoleEn : tpl.defaultPartyBRoleId);
      setContractValue(tpl.defaultValue);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await onGenerate({
        contractType,
        language,
        jurisdiction,
        effectiveDate,
        partyAName,
        partyARole,
        partyAAddress,
        partyBName,
        partyBRole,
        partyBAddress,
        contractValue,
        duration,
        scopeSummary,
        specialInstructions,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat draf kontrak AI.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="generate-contract-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xl my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="generate-contract-title"
              className="text-lg font-semibold text-slate-900"
            >
              Susun Kontrak Bisnis dengan AI
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lengkapi parameter komersial di bawah untuk menyusun pasal hukum siap tinjau.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAiSettings}
              disabled={isSubmitting}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Mesin:{' '}
              {aiEngine.provider === 'gemini'
                ? 'Gemini'
                : aiEngine.provider === 'claude'
                  ? 'Claude'
                  : 'llama.cpp'}{' '}
              ({aiEngine.model})
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Tutup dialog"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Perjanjian
              </label>
              <select
                value={contractType}
                onChange={(e) => handleTypeChange(e.target.value as ContractType)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CONTRACT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bahasa Dokumen
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg h-10">
                <button
                  type="button"
                  onClick={() => setLanguage('id')}
                  className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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
                  className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    language === 'en'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Yurisdiksi Hukum
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Efektif
              </label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Durasi Kontrak
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="12 bulan"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-900">
                Pihak Pertama (Party A)
              </div>
              <input
                type="text"
                required
                maxLength={160}
                value={partyAName}
                onChange={(e) => setPartyAName(e.target.value)}
                placeholder="Nama Badan Usaha / Individu"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                required
                maxLength={80}
                value={partyARole}
                onChange={(e) => setPartyARole(e.target.value)}
                placeholder="Peran dalam kontrak (mis. Pemberi Kerja)"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                required
                maxLength={300}
                value={partyAAddress}
                onChange={(e) => setPartyAAddress(e.target.value)}
                placeholder="Alamat domisili hukum"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-900">
                Pihak Kedua (Party B)
              </div>
              <input
                type="text"
                required
                maxLength={160}
                value={partyBName}
                onChange={(e) => setPartyBName(e.target.value)}
                placeholder="Nama Badan Usaha / Mitra"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                required
                maxLength={80}
                value={partyBRole}
                onChange={(e) => setPartyBRole(e.target.value)}
                placeholder="Peran dalam kontrak (mis. Penyedia Jasa)"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                required
                maxLength={300}
                value={partyBAddress}
                onChange={(e) => setPartyBAddress(e.target.value)}
                placeholder="Alamat domisili hukum"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nilai Kontrak / Skema Kompensasi
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={contractValue}
                onChange={(e) => setContractValue(e.target.value)}
                placeholder="Contoh: IDR 150.000.000 (termin 30% / 40% / 30%)"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ruang Lingkup Pekerjaan & Hasil Kerja (Scope & Deliverables)
              </label>
              <textarea
                rows={3}
                required
                value={scopeSummary}
                onChange={(e) => setScopeSummary(e.target.value)}
                placeholder="Jelaskan objek kerja sama, target serah terima, dan standar layanan..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Instruksi Tambahan (Opsional)
              </label>
              <input
                type="text"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Contoh: Sertakan penalti keterlambatan 0,5% per minggu dan arbitrase BANI Jakarta"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Menyusun Kontrak...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Generate Draf Kontrak</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
