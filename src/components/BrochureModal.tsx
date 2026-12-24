import { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileText, Mail, Phone, User, X } from 'lucide-react';
import type { LeadRecord } from '../types';
import { trackEvent } from '../utils/analytics';

interface BrochureModalProps {
  open: boolean;
  onClose: () => void;
  onAddLead: (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => void;
}

const BROCHURE_PDF_URL = '/Growth-Town-Brochure.pdf';
const BROCHURE_DOWNLOAD_NAME = 'Growth-Town-Phase-2-Brochure.pdf';

function triggerBrochureDownload() {
  const link = document.createElement('a');
  link.href = BROCHURE_PDF_URL;
  link.download = BROCHURE_DOWNLOAD_NAME;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Direct PDF Brochure Download Sheet (bottom-sheet on mobile, centered dialog on desktop).
 * Uses 16px mobile inputs to prevent iOS Safari auto-zoom and obsidian styling.
 */
export function BrochureModal({ open, onClose, onAddLead }: BrochureModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) {
      setError(null);
      setSubmitted(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCloseDone = () => {
    setName('');
    setPhone('');
    setEmail('');
    setError(null);
    setSubmitted(false);
    onClose();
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
      note: 'Brochure PDF download request',
    });
    trackEvent('download_brochure', {
      asset_name: 'brochure_pdf',
      button_location: 'brochure_modal',
      lead_captured: true,
    });
    triggerBrochureDownload();
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1014]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="brochure-download-form-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-t-[28px] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl ring-1 ring-black/6 sm:rounded-[24px] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle drag handle on mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-neutral-200" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-neutral-100 px-6 pt-4 pb-4 sm:pt-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3f4f6] text-[#111315]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="brochure-download-form-title"
                className="font-display text-lg font-bold tracking-tight text-[#111315]"
              >
                Download Brochure
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500">
                Enter your details to start the PDF download.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-[#111315]"
            aria-label="Close download form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4 px-6 py-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-[#111315]">
                Thank you, {name.trim()}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                Your Growth Town – Phase 2 brochure download has started.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={triggerBrochureDownload}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#111315] px-5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download again
              </button>
              <button
                type="button"
                onClick={handleCloseDone}
                className="min-h-[42px] rounded-full bg-[#f3f4f6] px-5 py-2 text-xs font-semibold text-[#111315] transition hover:bg-neutral-200"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleDownloadSubmit} className="space-y-3.5 px-6 py-5" noValidate>
            <div>
              <label
                htmlFor="brochure-lead-name"
                className="mb-1.5 block text-xs font-medium text-[#111315]"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="brochure-lead-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  autoComplete="name"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#fafafa] py-2.5 pr-3.5 pl-10 text-[16px] text-[#111315] outline-none transition placeholder:text-neutral-400 focus:border-[#111315] focus:bg-white sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="brochure-lead-phone"
                className="mb-1.5 block text-xs font-medium text-[#111315]"
              >
                Phone Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="brochure-lead-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  autoComplete="tel"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#fafafa] py-2.5 pr-3.5 pl-10 text-[16px] text-[#111315] outline-none transition placeholder:text-neutral-400 focus:border-[#111315] focus:bg-white sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="brochure-lead-email"
                className="mb-1.5 block text-xs font-medium text-[#111315]"
              >
                Email ID
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="brochure-lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#fafafa] py-2.5 pr-3.5 pl-10 text-[16px] text-[#111315] outline-none transition placeholder:text-neutral-400 focus:border-[#111315] focus:bg-white sm:text-sm"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] flex-1 rounded-full bg-[#f3f4f6] px-4 py-2.5 text-xs font-semibold text-[#111315] transition hover:bg-neutral-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[44px] flex-[1.6] items-center justify-center gap-1.5 rounded-full bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
