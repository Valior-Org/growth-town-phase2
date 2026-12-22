import { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Mail, Phone, Printer, User, X } from 'lucide-react';
import type { LeadRecord } from '../types';
import { trackEvent } from '../utils/analytics';

interface BrochureModalProps {
  open: boolean;
  onClose: () => void;
  onAddLead: (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => void;
}

function triggerBrochureDownload() {
  const link = document.createElement('a');
  link.href = '/brochure.jpg';
  link.download = 'Growth-Town-Phase-2-Brochure.jpg';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function BrochureModal({ open, onClose, onAddLead }: BrochureModalProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) {
      setFormOpen(false);
      setError(null);
      setSubmitted(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (formOpen) {
          setFormOpen(false);
          setError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, formOpen, onClose]);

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

  const handleOpenDownloadForm = () => {
    setError(null);
    setSubmitted(false);
    setFormOpen(true);
  };

  const handleDownloadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    const cleanEmail = email.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }
    if (!emailOk) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);
    onAddLead({
      plotId: null,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      note: 'Brochure download request',
    });
    trackEvent('download_brochure', { asset_name: 'brochure_jpg', lead_captured: true });
    triggerBrochureDownload();
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="brochure-modal-title"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-5 py-3.5">
          <div>
            <h3
              id="brochure-modal-title"
              className="font-display text-base font-bold text-[#131e19]"
            >
              Growth Town – Phase 2 · Layout Brochure
            </h3>
            <p className="text-xs text-stone-500">
              Near Padalam Junction · DTCP Approved 248/206 · RERA Registered
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/brochure.jpg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Full size
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={handleOpenDownloadForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#145a3e] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f4831]"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-[#131e19]"
              aria-label="Close brochure modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="overflow-auto bg-stone-100 p-4">
          <img
            src="/brochure.jpg"
            alt="Growth Town Phase 2 layout brochure"
            className="mx-auto max-h-[75vh] rounded-xl object-contain shadow-md"
          />
        </div>
      </div>

      {/* Lead Capture Pop-up Form on Download */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#131e19]/65 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            e.stopPropagation();
            setFormOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="brochure-download-form-title"
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 bg-[#faf9f6] px-5 py-4">
              <div>
                <div className="text-[10px] font-bold tracking-[0.12em] text-[#145a3e] uppercase">
                  Growth Town · Phase 2
                </div>
                <h4
                  id="brochure-download-form-title"
                  className="mt-0.5 font-display text-lg font-extrabold text-[#131e19]"
                >
                  Download Brochure
                </h4>
                <p className="mt-0.5 text-xs text-stone-600">
                  Enter your details below to start your brochure download.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-stone-500 transition hover:bg-stone-200/70 hover:text-[#131e19]"
                aria-label="Close download form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {submitted ? (
              <div className="space-y-4 px-5 py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f4ee] text-[#145a3e]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h5 className="font-display text-base font-bold text-[#131e19]">
                    Thank you, {name.trim()}!
                  </h5>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Your Growth Town – Phase 2 brochure download has started. Our team will reach out if you need help with plot selection or a site visit.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={triggerBrochureDownload}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#145a3e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f4831]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download again
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setName('');
                      setPhone('');
                      setEmail('');
                      setSubmitted(false);
                    }}
                    className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDownloadSubmit} className="space-y-3.5 px-5 py-5" noValidate>
                <div>
                  <label
                    htmlFor="brochure-lead-name"
                    className="mb-1 block text-xs font-semibold text-[#131e19]"
                  >
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="brochure-lead-name"
                      type="text"
                      autoFocus
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      autoComplete="name"
                      className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-[#131e19] outline-none transition placeholder:text-stone-400 focus:border-[#145a3e] focus:ring-2 focus:ring-[#145a3e]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="brochure-lead-phone"
                    className="mb-1 block text-xs font-semibold text-[#131e19]"
                  >
                    Phone Number <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="brochure-lead-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      autoComplete="tel"
                      className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-[#131e19] outline-none transition placeholder:text-stone-400 focus:border-[#145a3e] focus:ring-2 focus:ring-[#145a3e]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="brochure-lead-email"
                    className="mb-1 block text-xs font-semibold text-[#131e19]"
                  >
                    Email ID <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="brochure-lead-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-[#131e19] outline-none transition placeholder:text-stone-400 focus:border-[#145a3e] focus:ring-2 focus:ring-[#145a3e]/15"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="flex-1 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-[#145a3e] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f4831]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Submit & Download
                  </button>
                </div>
                <p className="text-center text-[11px] text-stone-400">
                  Saved locally in this browser demo (Promoter Panel → Leads).
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
