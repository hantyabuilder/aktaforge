import { Download, FileText, Printer } from 'lucide-react';
import type { ContractDocument } from '../types/contract';

interface ContractPaperPreviewProps {
  contract: ContractDocument;
}

export function ContractPaperPreview({ contract }: ContractPaperPreviewProps) {
  const isEn = contract.language === 'en';

  const handlePrintPdf = () => {
    window.print();
  };

  const buildMarkdown = () => {
    const lines: string[] = [
      `# ${contract.title}`,
      '',
      `**${isEn ? 'Effective Date' : 'Tanggal Efektif'}:** ${contract.effectiveDate}  `,
      `**${isEn ? 'Jurisdiction' : 'Yurisdiksi'}:** ${contract.jurisdiction}  `,
      `**${isEn ? 'Contract Value' : 'Nilai Kontrak'}:** ${contract.contractValue}`,
      '',
      `## ${isEn ? 'Parties' : 'Para Pihak'}`,
      `- **${contract.partyARole}:** ${contract.partyAName} — ${contract.partyAAddress}`,
      `- **${contract.partyBRole}:** ${contract.partyBName} — ${contract.partyBAddress}`,
      '',
      `## ${isEn ? 'Recitals' : 'Mukadimah'}`,
      contract.preamble,
      '',
    ];

    contract.clauses.forEach((clause, idx) => {
      const headingPrefix = isEn ? `Article ${idx + 1}` : `Pasal ${idx + 1}`;
      lines.push(`## ${headingPrefix}: ${clause.title}`);
      lines.push('');
      lines.push(clause.content);
      lines.push('');
    });

    lines.push(`---`);
    lines.push(`**${contract.partyARole}** (${contract.partyAName})`);
    lines.push('');
    lines.push(`**${contract.partyBRole}** (${contract.partyBName})`);
    return lines.join('\n');
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    const safeName = (contract.title || 'contract')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 50);
    const blob = new Blob([buildMarkdown()], { type: 'text/markdown;charset=utf-8' });
    triggerDownload(blob, `${safeName}.md`);
  };

  const handleDownloadWord = () => {
    const safeName = (contract.title || 'contract')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 50);
    const clausesHtml = contract.clauses
      .map((clause, idx) => {
        const prefix = isEn ? `Article ${idx + 1}` : `Pasal ${idx + 1}`;
        return `<h3>${prefix} — ${escapeHtml(clause.title)}</h3><p>${escapeHtml(clause.content).replace(/\n/g, '<br/>')}</p>`;
      })
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(contract.title)}</title>
<style>
  body { font-family: Georgia, serif; line-height: 1.65; color: #111827; max-width: 720px; margin: 40px auto; }
  h1 { text-align: center; font-size: 20px; margin-bottom: 8px; }
  .meta { text-align: center; font-size: 12px; color: #475569; margin-bottom: 24px; }
  h3 { font-size: 14px; margin-top: 20px; margin-bottom: 6px; }
  p { font-size: 13px; text-align: justify; }
  table { width: 100%; margin-top: 40px; border-collapse: collapse; }
  td { width: 50%; vertical-align: top; padding-top: 12px; font-size: 13px; }
</style>
</head>
<body>
  <h1>${escapeHtml(contract.title)}</h1>
  <div class="meta">${escapeHtml(contract.effectiveDate)} · ${escapeHtml(contract.jurisdiction)} · ${escapeHtml(contract.contractValue)}</div>
  <p><strong>${escapeHtml(contract.partyARole)}:</strong> ${escapeHtml(contract.partyAName)} (${escapeHtml(contract.partyAAddress)})<br/>
  <strong>${escapeHtml(contract.partyBRole)}:</strong> ${escapeHtml(contract.partyBName)} (${escapeHtml(contract.partyBAddress)})</p>
  <p>${escapeHtml(contract.preamble).replace(/\n/g, '<br/>')}</p>
  ${clausesHtml}
  <table>
    <tr>
      <td><strong>${escapeHtml(contract.partyARole)}</strong><br/>${escapeHtml(contract.partyAName)}<br/><br/><br/><br/>__________________________</td>
      <td><strong>${escapeHtml(contract.partyBRole)}</strong><br/>${escapeHtml(contract.partyBName)}<br/><br/><br/><br/>__________________________</td>
    </tr>
  </table>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'application/msword;charset=utf-8' });
    triggerDownload(blob, `${safeName}.doc`);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="no-print flex items-center justify-between gap-4 pb-3 mb-4 border-b border-slate-200">
        <div className="text-xs text-slate-500 tabular-nums">
          <span>{contract.clauses.length} {isEn ? 'Articles' : 'Pasal'}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{contract.language === 'en' ? 'English' : 'Bahasa Indonesia'}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>.MD</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadWord}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Word</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      <article className="print-only-sheet bg-white border border-slate-200 rounded-xl px-8 py-10 md:px-12 md:py-14 font-serif text-slate-900 leading-relaxed shadow-xs">
        <header className="text-center pb-6 border-b border-slate-200">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {contract.title}
          </h1>
          <div className="mt-2 font-sans text-xs text-slate-500 tabular-nums">
            <span>{isEn ? 'Effective' : 'Efektif'}: {contract.effectiveDate}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{contract.jurisdiction}</span>
            {contract.contractValue && (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{contract.contractValue}</span>
              </>
            )}
          </div>
        </header>

        <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200 text-sm">
          <div>
            <div className="font-sans text-xs font-semibold text-slate-500">
              {contract.partyARole || (isEn ? 'First Party' : 'Pihak Pertama')}
            </div>
            <div className="mt-1 font-semibold text-slate-900">{contract.partyAName}</div>
            <div className="mt-0.5 text-xs text-slate-600 leading-relaxed">
              {contract.partyAAddress}
            </div>
          </div>
          <div>
            <div className="font-sans text-xs font-semibold text-slate-500">
              {contract.partyBRole || (isEn ? 'Second Party' : 'Pihak Kedua')}
            </div>
            <div className="mt-1 font-semibold text-slate-900">{contract.partyBName}</div>
            <div className="mt-0.5 text-xs text-slate-600 leading-relaxed">
              {contract.partyBAddress}
            </div>
          </div>
        </section>

        <section className="mt-6 text-[15px] text-slate-800 whitespace-pre-line">
          {contract.preamble}
        </section>

        <div className="mt-8 space-y-6">
          {contract.clauses.map((clause, index) => (
            <section key={clause.id} className="break-inside-avoid">
              <h2 className="text-base font-bold text-slate-900">
                <span className="font-mono text-sm font-medium text-slate-500 mr-2 tabular-nums">
                  {isEn ? `Article ${index + 1}` : `Pasal ${index + 1}`}
                </span>
                {clause.title}
              </h2>
              <p className="mt-2 text-[15px] text-slate-800 whitespace-pre-line leading-relaxed">
                {clause.content}
              </p>
            </section>
          ))}
        </div>

        <footer className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-sm break-inside-avoid">
          <div>
            <div className="font-sans text-xs font-semibold text-slate-500">
              {contract.partyARole || (isEn ? 'First Party' : 'Pihak Pertama')}
            </div>
            <div className="mt-1 font-semibold text-slate-900">{contract.partyAName}</div>
            <div className="mt-14 pt-2 border-t border-slate-400 text-xs text-slate-500 font-sans">
              {isEn ? 'Authorized Signature & Date' : 'Tanda Tangan Sah & Tanggal'}
            </div>
          </div>
          <div>
            <div className="font-sans text-xs font-semibold text-slate-500">
              {contract.partyBRole || (isEn ? 'Second Party' : 'Pihak Kedua')}
            </div>
            <div className="mt-1 font-semibold text-slate-900">{contract.partyBName}</div>
            <div className="mt-14 pt-2 border-t border-slate-400 text-xs text-slate-500 font-sans">
              {isEn ? 'Authorized Signature & Date' : 'Tanda Tangan Sah & Tanggal'}
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
