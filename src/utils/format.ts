import type { PlotBlock, PlotStatus } from '../types';

export const BLOCK_META: Record<
  PlotBlock,
  {
    label: string;
    shortLabel: string;
    swatch: string;
    brochureHex: number;
    rimHex: number;
    badgeClass: string;
  }
> = {
  PREMIUM: {
    label: 'Premium Plot',
    shortLabel: 'Premium',
    swatch: '#fcbc82',
    brochureHex: 0xfcbc82,
    rimHex: 0xc47f42,
    badgeClass: 'bg-orange-50 text-orange-900 border-orange-300',
  },
  'A-BLOCK': {
    label: 'A-Block',
    shortLabel: 'A-Block',
    swatch: '#a0dcef',
    brochureHex: 0xa0dcef,
    rimHex: 0x4c9cb8,
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  'B-BLOCK': {
    label: 'B-Block',
    shortLabel: 'B-Block',
    swatch: '#e3dcc0',
    brochureHex: 0xe3dcc0,
    rimHex: 0xa99e76,
    badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-300',
  },
  'C-BLOCK': {
    label: 'C-Block',
    shortLabel: 'C-Block',
    swatch: '#2a7b88',
    brochureHex: 0x2a7b88,
    rimHex: 0x154952,
    badgeClass: 'bg-teal-50 text-teal-900 border-teal-300',
  },
};

export const STATUS_META: Record<
  PlotStatus,
  {
    label: string;
    dotClass: string;
    pillClass: string;
    activeClass: string;
    hex: number;
    emissiveHex: number;
  }
> = {
  available: {
    label: 'Available',
    dotClass: 'bg-emerald-500',
    pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    hex: 0x2ec46b,
    emissiveHex: 0x0e4d26,
  },
  booked: {
    label: 'Booked',
    dotClass: 'bg-amber-400',
    pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-sm',
    hex: 0xf4c430,
    emissiveHex: 0x5e4300,
  },
  sold: {
    label: 'Sold',
    dotClass: 'bg-slate-400',
    pillClass: 'bg-slate-100 text-slate-600 border-slate-300',
    activeClass: 'bg-slate-500 text-white border-slate-500 shadow-sm',
    hex: 0x94a3b8,
    emissiveHex: 0x475569,
  },
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatLakhs(amount: number): string {
  const lakhs = amount / 100000;
  return `₹${lakhs.toFixed(2)} L`;
}

export function formatCents(sqFt: number): string {
  return (sqFt / 435.6).toFixed(2);
}

export function computeEMI(
  principal: number,
  annualRatePct: number,
  tenureYears: number
): number {
  if (principal <= 0 || tenureYears <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  const n = tenureYears * 12;
  if (r === 0) return principal / n;
  const factor = Math.pow(1 + r, n);
  return (principal * r * factor) / (factor - 1);
}

export function buildWhatsAppUrl(
  phoneDigits: string,
  message: string
): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}
