import { useState } from "react";
import { formatINR, formatPct } from "../../utils/format";

const RegimeComparison = ({ comparison = {} }) => {
  const oldRegime = comparison.old_regime || {};
  const newRegime = comparison.new_regime || {};

  const oldTax = Number(oldRegime.net_tax || 0);
  const newTax = Number(newRegime.net_tax || 0);

  // Determine which is better
  const oldWins = oldTax <= newTax;

  const [toggledNew, setToggledNew] = useState(!oldWins);

  const selectedData = toggledNew ? newRegime : oldRegime;
  const slabs = selectedData.slabs || [];

  const slabColors = ["#34d399", "#60a5fa", "#fbbf24", "#f87171", "#a78bfa", "#c084fc"];

  const oldText = `Old Regime: ${formatINR(oldTax)} Tax`;
  const newText = `New Regime: ${formatINR(newTax)} Tax`;

  return (
    <div className="rounded-xl border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] w-full max-w-3xl mx-auto space-y-8">
      {/* Toggle Box */}
      <div className="flex items-center justify-between rounded-xl border-2 border-black bg-white px-6 py-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
        <h3 className="text-xl font-black text-black">Old vs New Regime</h3>
        
        <button 
          onClick={() => setToggledNew(!toggledNew)}
          className="relative inline-flex h-10 w-20 items-center rounded-full border-2 border-black transition-colors bg-emerald-400 focus:outline-none"
        >
          <span 
            className={`inline-block h-7 w-7 transform rounded-full border-2 border-black bg-black transition-transform duration-200 ease-in-out ${toggledNew ? 'translate-x-12' : 'translate-x-1'}`}
          />
        </button>
      </div>

      {/* Winner / Loser display */}
      <div className="flex flex-col gap-4">
        {/* Old Regime Row */}
        <div className={`rounded-xl px-6 py-4 font-black transition-all ${!toggledNew ? "border-2 border-emerald-500 bg-emerald-100 text-emerald-800" : "text-gray-700 line-through"}`}>
          {oldText}
        </div>
        
        {/* New Regime Row */}
        <div className={`rounded-xl px-6 py-4 font-black transition-all ${toggledNew ? "border-2 border-emerald-500 bg-emerald-100 text-emerald-800" : "text-gray-700 line-through"}`}>
          {newText}
        </div>
      </div>

      {/* Slabs visualization */}
      {slabs.length > 0 && (
        <div className="space-y-6 pt-4">
          <div className="flex h-5 w-full rounded-md border-2 border-black overflow-hidden bg-white">
            {slabs.map((slab, idx) => {
              const proportion = selectedData.taxable_income > 0 ? (slab.tax_amount / selectedData.net_tax) * 100 : 0;
              if (proportion === 0) return null;
              return (
                <div 
                  key={idx}
                  style={{ width: `${proportion}%`, backgroundColor: slabColors[idx % slabColors.length] }}
                  className="h-full border-r-2 border-black last:border-r-0"
                />
              )
            })}
          </div>

          <div className="space-y-3">
            {slabs.filter(s => s.tax_amount > 0).map((slab, idx) => (
              <div key={idx} className="flex items-center justify-between font-bold text-sm">
                <div className="flex items-center gap-3">
                  <div 
                    className="h-4 w-4 rounded-full border-2 border-black" 
                    style={{ backgroundColor: slabColors[idx % slabColors.length] }} 
                  />
                  <span>{formatINR(slab.min_income)} to {slab.max_income ? formatINR(slab.max_income) : 'Above'}</span>
                </div>
                <span>{formatPct(slab.rate)}</span>
                <span>{formatINR(slab.tax_amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Summary Box */}
      <div className="mt-8 grid grid-cols-2 gap-4 border-t-2 border-dashed border-gray-300 pt-6">
        <div>
          <p className="text-sm font-bold text-gray-700 uppercase tracking-wide">Taxable Income</p>
          <p className="text-2xl font-black text-black">{formatINR(selectedData.taxable_income || 0)}</p>
        </div>
        <div>
          <p className="text-sm font-bold text-gray-700 uppercase tracking-wide">Effective Rate</p>
          <p className="text-2xl font-black text-black">{formatPct(selectedData.effective_rate || 0)}</p>
        </div>
      </div>

    </div>
  );
};

export default RegimeComparison;
