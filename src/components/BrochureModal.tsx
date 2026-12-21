import { Download, ExternalLink, Printer, X } from 'lucide-react';

interface BrochureModalProps {
  open: boolean;
  onClose: () => void;
}

export function BrochureModal({ open, onClose }: BrochureModalProps) {
  if (!open) return null;

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=1100,height=760');
    if (!win) return;
    win.document.write(`<!doctype html>
      <html>
        <head>
          <title>Growth Town – Phase 2 Brochure</title>
          <style>
            @page { size: landscape; margin: 10mm; }
            body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
            img { max-width: 100%; max-height: 98vh; object-fit: contain; }
          </style>
        </head>
        <body>
          <img src="${window.location.origin}/brochure.jpg" alt="Growth Town Phase 2 Brochure" onload="window.print()" />
        </body>
      </html>`);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Growth Town – Phase 2 · Layout Brochure
            </h3>
            <p className="text-xs text-slate-500">
              Near Padalam Junction · DTCP Approved 248/206 · RERA Registered
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/brochure.jpg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Full size
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <a
              href="/brochure.jpg"
              download="Growth-Town-Phase-2-Brochure.jpg"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close brochure modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="overflow-auto bg-slate-100 p-4">
          <img
            src="/brochure.jpg"
            alt="Growth Town Phase 2 layout brochure"
            className="mx-auto max-h-[75vh] rounded-xl object-contain shadow-md"
          />
        </div>
      </div>
    </div>
  );
}
