import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { computeEMI, formatINR, formatLakhs } from '../utils/format';
import { trackEvent } from '../utils/analytics';

type CalcTab = 'cost' | 'emi' | 'afford';

export function CalculatorsSection() {
  const [tab, setTab] = useState<CalcTab>('cost');

  // Cost & TN Registration Estimator
  const [areaSqFt, setAreaSqFt] = useState(1000);
  const [ratePerSqFt, setRatePerSqFt] = useState(2490);
  const [stampDutyPct, setStampDutyPct] = useState(7);
  const [regFeePct, setRegFeePct] = useState(4);

  // EMI Estimator
  const [plotPrice, setPlotPrice] = useState(2490000);
  const [downPct, setDownPct] = useState(20);
  const [interestPct, setInterestPct] = useState(9.0);
  const [tenureYrs, setTenureYrs] = useState(10);

  // Affordability
  const [monthlyBudget, setMonthlyBudget] = useState(25000);
  const [affordDownPct, setAffordDownPct] = useState(20);
  const [affordRate, setAffordRate] = useState(9.0);
  const [affordTenure, setAffordTenure] = useState(10);

  const costBreakdown = useMemo(() => {
    const base = areaSqFt * ratePerSqFt;
    const stampDuty = Math.round((base * stampDutyPct) / 100);
    const regFee = Math.round((base * regFeePct) / 100);
    return { base, stampDuty, regFee, total: base + stampDuty + regFee };
  }, [areaSqFt, ratePerSqFt, stampDutyPct, regFeePct]);

  const emiBreakdown = useMemo(() => {
    const downPayment = Math.round((plotPrice * downPct) / 100);
    const loan = plotPrice - downPayment;
    const emi = Math.round(computeEMI(loan, interestPct, tenureYrs));
    const totalPayable = emi * tenureYrs * 12;
    return { downPayment, loan, emi, totalInterest: Math.max(0, totalPayable - loan) };
  }, [plotPrice, downPct, interestPct, tenureYrs]);

  const affordBreakdown = useMemo(() => {
    const r = affordRate / 12 / 100;
    const n = affordTenure * 12;
    const maxLoan =
      r === 0
        ? monthlyBudget * n
        : (monthlyBudget * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));
    const maxPlot = Math.round(maxLoan / (1 - affordDownPct / 100));
    return { maxLoan: Math.round(maxLoan), maxPlot, downRequired: Math.round(maxPlot - maxLoan) };
  }, [monthlyBudget, affordDownPct, affordRate, affordTenure]);

  const switchTab = (next: CalcTab) => {
    setTab(next);
    trackEvent('apply_plot_filter', { filter_type: 'calculator_tab', filter_value: next });
  };

  return (
    <section id="calculators" className="scroll-mt-20 border-t border-stone-200/80 py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#145a3e] uppercase">
            Financial Planning Tools
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-[#131e19] sm:text-3xl">
            Plot cost, registration & EMI calculators
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Estimate total purchase outlay, monthly loan EMI, or plot budget before visiting the site.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-[0_1px_2px_rgba(20,33,28,0.04)]">
          {(
            [
              ['cost', 'Cost & Reg.'],
              ['emi', 'EMI'],
              ['afford', 'Affordability'],
            ] as Array<[CalcTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === id
                  ? 'bg-[#131e19] text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(20,33,28,0.04)] lg:grid-cols-[1.2fr_0.8fr]">
        {/* Inputs */}
        <div className="space-y-4">
          {tab === 'cost' && (
            <>
              <label className="block text-xs font-semibold text-stone-700">
                <div className="flex justify-between">
                  <span>Plot Area (sq.ft)</span>
                  <span className="tabular-nums text-[#145a3e]">
                    {areaSqFt.toLocaleString('en-IN')} sq.ft ({(areaSqFt / 435.6).toFixed(2)} cents)
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={2400}
                  step={50}
                  value={areaSqFt}
                  onChange={(e) => setAreaSqFt(Number(e.target.value))}
                  className="mt-2 w-full accent-[#145a3e]"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                <div className="flex justify-between">
                  <span>Rate per sq.ft</span>
                  <span className="tabular-nums text-[#145a3e]">{formatINR(ratePerSqFt)}</span>
                </div>
                <input
                  type="range"
                  min={2000}
                  max={3500}
                  step={10}
                  value={ratePerSqFt}
                  onChange={(e) => setRatePerSqFt(Number(e.target.value))}
                  className="mt-2 w-full accent-[#145a3e]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-stone-700">
                  Stamp Duty %
                  <input
                    type="number"
                    min={0}
                    max={15}
                    step={0.5}
                    value={stampDutyPct}
                    onChange={(e) => setStampDutyPct(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Registration Fee %
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={regFeePct}
                    onChange={(e) => setRegFeePct(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
              </div>
              <p className="text-[11px] text-stone-500">
                Indicative calculator only — Tamil Nadu stamp duty & registration fees apply on the higher of market or guideline value. Confirm exact rates on TNREGINET before registration.
              </p>
            </>
          )}

          {tab === 'emi' && (
            <>
              <label className="block text-xs font-semibold text-stone-700">
                <div className="flex justify-between">
                  <span>Plot Price</span>
                  <span className="tabular-nums text-[#145a3e]">{formatLakhs(plotPrice)}</span>
                </div>
                <input
                  type="range"
                  min={1000000}
                  max={6000000}
                  step={50000}
                  value={plotPrice}
                  onChange={(e) => setPlotPrice(Number(e.target.value))}
                  className="mt-2 w-full accent-[#145a3e]"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                <div className="flex justify-between">
                  <span>Down Payment</span>
                  <span className="tabular-nums text-[#145a3e]">{downPct}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={downPct}
                  onChange={(e) => setDownPct(Number(e.target.value))}
                  className="mt-2 w-full accent-[#145a3e]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-stone-700">
                  Interest Rate (p.a. %)
                  <input
                    type="number"
                    min={6}
                    max={16}
                    step={0.25}
                    value={interestPct}
                    onChange={(e) => setInterestPct(Math.max(1, Number(e.target.value) || 9))}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Tenure (years)
                  <input
                    type="number"
                    min={1}
                    max={25}
                    step={1}
                    value={tenureYrs}
                    onChange={(e) => setTenureYrs(Math.max(1, Number(e.target.value) || 10))}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
              </div>
            </>
          )}

          {tab === 'afford' && (
            <>
              <label className="block text-xs font-semibold text-stone-700">
                <div className="flex justify-between">
                  <span>Comfortable Monthly EMI</span>
                  <span className="tabular-nums text-[#145a3e]">
                    {formatINR(monthlyBudget)}/mo
                  </span>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={100000}
                  step={2500}
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                  className="mt-2 w-full accent-[#145a3e]"
                />
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className="block text-xs font-semibold text-stone-700">
                  Down %
                  <input
                    type="number"
                    min={10}
                    max={70}
                    step={5}
                    value={affordDownPct}
                    onChange={(e) =>
                      setAffordDownPct(Math.min(80, Math.max(5, Number(e.target.value) || 20)))
                    }
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Rate %
                  <input
                    type="number"
                    min={6}
                    max={16}
                    step={0.25}
                    value={affordRate}
                    onChange={(e) => setAffordRate(Math.max(1, Number(e.target.value) || 9))}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Years
                  <input
                    type="number"
                    min={1}
                    max={25}
                    step={1}
                    value={affordTenure}
                    onChange={(e) => setAffordTenure(Math.max(1, Number(e.target.value) || 10))}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-sm font-bold tabular-nums text-[#131e19] outline-none focus:border-[#145a3e]"
                  />
                </label>
              </div>
            </>
          )}
        </div>

        {/* Summary Output Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-stone-200/90 bg-[#f8f6f1] p-5">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-stone-500 uppercase">
            <Calculator className="h-3.5 w-3.5 text-[#145a3e]" />
            {tab === 'cost'
              ? 'Estimated Total Outlay'
              : tab === 'emi'
              ? 'Monthly Loan EMI'
              : 'Estimated Plot Budget'}
          </div>

          <div className="my-3 font-display text-3xl font-extrabold tracking-tight tabular-nums text-[#131e19] sm:text-4xl">
            {tab === 'cost'
              ? formatLakhs(costBreakdown.total)
              : tab === 'emi'
              ? `${formatINR(emiBreakdown.emi)}/mo`
              : formatLakhs(affordBreakdown.maxPlot)}
          </div>

          <dl className="divide-y divide-stone-200/80 border-t border-stone-200/80 text-xs tabular-nums">
            {tab === 'cost' && (
              <>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Base Plot Cost</dt>
                  <dd className="font-semibold text-[#131e19]">{formatINR(costBreakdown.base)}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Stamp Duty ({stampDutyPct}%)</dt>
                  <dd className="font-semibold text-[#131e19]">
                    {formatINR(costBreakdown.stampDuty)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Registration ({regFeePct}%)</dt>
                  <dd className="font-semibold text-[#131e19]">
                    {formatINR(costBreakdown.regFee)}
                  </dd>
                </div>
              </>
            )}
            {tab === 'emi' && (
              <>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Down Payment ({downPct}%)</dt>
                  <dd className="font-semibold text-[#131e19]">
                    {formatINR(emiBreakdown.downPayment)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Loan Principal</dt>
                  <dd className="font-semibold text-[#131e19]">{formatINR(emiBreakdown.loan)}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Total Interest</dt>
                  <dd className="font-semibold text-[#131e19]">
                    {formatINR(emiBreakdown.totalInterest)}
                  </dd>
                </div>
              </>
            )}
            {tab === 'afford' && (
              <>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Eligible Loan Amount</dt>
                  <dd className="font-semibold text-[#131e19]">
                    {formatINR(affordBreakdown.maxLoan)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Down Payment ({affordDownPct}%)</dt>
                  <dd className="font-semibold text-[#131e19]">
                    {formatINR(affordBreakdown.downRequired)}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </div>
      </div>
    </section>
  );
}
