import { useState } from 'react';
import { FileSpreadsheet, FileDown, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadXlsx, printPdf } from '../../utils/exporters';

// Excel / PDF download buttons for an admin table.
// getRows: async () => every row to export (all pages, current filters)
// columns: the table's columns; a column can add exportValue(value, row) / exportType / export: false
// meta: optional () => ({ subtitle, totals: [[label, value]] }) added to the file
export default function ExportButtons({ title, filename, columns, getRows, meta }) {
  const [busy, setBusy] = useState(null);

  const run = async (kind) => {
    setBusy(kind);
    try {
      const rows = await getRows();
      const opts = { title, filename, columns, rows, ...(meta?.() || {}) };
      if (kind === 'xlsx') downloadXlsx(opts); else printPdf(opts);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not prepare the download');
    } finally {
      setBusy(null);
    }
  };

  const btn = 'h-11 px-3.5 inline-flex items-center gap-2 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-60';
  return (
    <div className="flex items-center gap-2 flex-shrink-0">
      <button type="button" onClick={() => run('xlsx')} disabled={!!busy} title="Download Excel" aria-label="Download Excel"
        className={`${btn} border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-400`}>
        {busy === 'xlsx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
        <span className="hidden md:inline">Excel</span>
      </button>
      <button type="button" onClick={() => run('pdf')} disabled={!!busy} title="Download PDF" aria-label="Download PDF"
        className={`${btn} border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-400`}>
        {busy === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
        <span className="hidden md:inline">PDF</span>
      </button>
    </div>
  );
}
