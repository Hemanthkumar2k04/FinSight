import { useState, useEffect } from "react";
import { CircleHelp, User } from "lucide-react";
import CountUp from "react-countup";
import { motion } from "framer-motion";
import { useDebounce } from "use-debounce";
import { prefillTaxFromPortfolio } from "../../api/client";

const toNum = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const slabTaxOld = (income) => {
  let tax = 0;
  if (income > 250000) {
    tax += Math.min(income, 500000) - 250000;
    tax *= 0.05;
  }
  if (income > 500000) {
    tax += (Math.min(income, 1000000) - 500000) * 0.2;
  }
  if (income > 1000000) {
    tax += (income - 1000000) * 0.3;
  }
  return Math.max(0, tax);
};

const slabTaxNew = (income) => {
  let tax = 0;
  if (income > 300000) tax += (Math.min(income, 700000) - 300000) * 0.05;
  if (income > 700000) tax += (Math.min(income, 1000000) - 700000) * 0.1;
  if (income > 1000000) tax += (Math.min(income, 1200000) - 1000000) * 0.15;
  if (income > 1200000) tax += (Math.min(income, 1500000) - 1200000) * 0.2;
  if (income > 1500000) tax += (income - 1500000) * 0.3;
  return Math.max(0, tax);
};

const InfoHint = ({ text }) => (
  <span className="relative inline-flex items-center group ml-1 align-middle">
    <CircleHelp className="w-3.5 h-3.5 text-gray-400 cursor-help" />
    <span className="pointer-events-none absolute left-1/2 top-[130%] z-20 hidden w-64 -translate-x-1/2 rounded-lg border-2 border-black bg-white px-3 py-2 text-[11px] font-semibold normal-case tracking-normal text-gray-700 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:block">
      {text}
    </span>
  </span>
);

const InputField = ({ label, value, onChange, placeholder = "0", icon: Icon, info = true, infoText = "", type = "number", max }) => (
  <div className="flex flex-col gap-1">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold uppercase tracking-wider text-gray-700">{label}</span>
      {info && infoText ? <InfoHint text={infoText} /> : null}
    </div>
    <div className="relative flex items-center mt-1">
      {type === "number" ? (
        <input
          type="number"
          min="0"
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border-2 border-black bg-white px-4 py-3 text-sm font-bold text-black outline-none transition focus:ring-4 focus:ring-emerald-500/20"
        />
      ) : (
        <div className="w-full pt-4 pb-2">
          <input
            type="range"
            min="0"
            max={max || 1000000}
            step="5000"
            value={value || 0}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-500 border border-black"
          />
          <div className="text-right text-xs font-bold mt-1">₹{Number(value || 0).toLocaleString()}</div>
        </div>
      )}
      {Icon && type === "number" && (
        <div className="absolute right-3 text-gray-400">
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  </div>
);

const TaxForm = ({ onAnalyze, status, portfolioSessionId = "" }) => {
  const [basic, setBasic] = useState("0");
  const [hraReceived, setHraReceived] = useState("0");
  const [specialAllowances, setSpecialAllowances] = useState("0");
  const [otherIncome, setOtherIncome] = useState("0");

  const [d80c, setD80c] = useState("0");
  const [d80d, setD80d] = useState("0");
  const [nps, setNps] = useState("0");
  const [homeLoan, setHomeLoan] = useState("0");

  const [rentMonthly, setRentMonthly] = useState("0");
  const [cityType, setCityType] = useState("metro");
  const [ageBand, setAgeBand] = useState("lt60");

  // Debounce for live tax calculation simulation
  const [debouncedBasic] = useDebounce(basic, 300);
  const [debounced80c] = useDebounce(d80c, 300);
  const [debouncedRent] = useDebounce(rentMonthly, 300);

  const [simulatedOldTax, setSimulatedOldTax] = useState(0);
  const [simulatedNewTax, setSimulatedNewTax] = useState(0);
  const [regimeView, setRegimeView] = useState("new");
  const [mfPrefillPreview, setMfPrefillPreview] = useState(null);
  const [importedMf, setImportedMf] = useState(null);
  const [prefillLoading, setPrefillLoading] = useState(false);

  useEffect(() => {
    const basicN = toNum(debouncedBasic);
    const hraN = toNum(hraReceived);
    const specialN = toNum(specialAllowances);
    const otherN = toNum(otherIncome);

    const d80cN = Math.min(toNum(debounced80c), 150000);
    const d80dN = Math.min(toNum(d80d), 75000);
    const npsN = Math.min(toNum(nps), 50000);
    const homeLoanN = Math.min(toNum(homeLoan), 200000);
    const rentAnnual = toNum(debouncedRent) * 12;

    const grossIncome = basicN + hraN + specialN + otherN;

    const cityFactor = cityType === "metro" ? 0.5 : 0.4;
    const hraExemption = Math.max(
      0,
      Math.min(hraN, basicN * cityFactor, rentAnnual - basicN * 0.1)
    );

    const oldTaxable = Math.max(
      0,
      grossIncome - (50000 + d80cN + d80dN + npsN + homeLoanN + hraExemption)
    );
    const newTaxable = Math.max(0, grossIncome - 75000);

    const oldBeforeRebate = slabTaxOld(oldTaxable);
    const oldAfterRebate = oldTaxable <= 500000 ? Math.max(0, oldBeforeRebate - 12500) : oldBeforeRebate;
    const oldTotal = oldAfterRebate * 1.04;

    const newBeforeRebate = slabTaxNew(newTaxable);
    const newAfterRebate = newTaxable <= 1200000 ? Math.max(0, newBeforeRebate - 25000) : newBeforeRebate;
    const newTotal = newAfterRebate * 1.04;

    setSimulatedOldTax(oldTotal);
    setSimulatedNewTax(newTotal);
  }, [debouncedBasic, hraReceived, specialAllowances, otherIncome, debounced80c, d80d, nps, homeLoan, debouncedRent, cityType]);

  useEffect(() => {
    let active = true;

    const loadPrefillPreview = async () => {
      if (!portfolioSessionId) {
        setMfPrefillPreview(null);
        setImportedMf(null);
        return;
      }

      try {
        const data = await prefillTaxFromPortfolio(portfolioSessionId);
        if (!active) return;
        setMfPrefillPreview(data);
      } catch (_err) {
        if (!active) return;
        setMfPrefillPreview(null);
      }
    };

    loadPrefillPreview();
    return () => {
      active = false;
    };
  }, [portfolioSessionId]);

  const taxSavings = Math.abs(simulatedOldTax - simulatedNewTax);
  const oldWins = simulatedOldTax < simulatedNewTax;
  const selectedTax = regimeView === "old" ? simulatedOldTax : simulatedNewTax;
  const comparedTax = regimeView === "old" ? simulatedNewTax : simulatedOldTax;
  const importableMfTotal = Number(mfPrefillPreview?.mf_ltcg_gains || 0) + Number(mfPrefillPreview?.mf_stcg_gains || 0);

  const handleImportMfGains = async () => {
    if (!portfolioSessionId) return;
    setPrefillLoading(true);
    try {
      const data = await prefillTaxFromPortfolio(portfolioSessionId);
      setImportedMf(data);
      setMfPrefillPreview(data);
    } finally {
      setPrefillLoading(false);
    }
  };

  const submit = async () => {
    const payload = {
      session_id: portfolioSessionId || crypto.randomUUID(),
      salary_input: {
        basic: Number(basic || 0),
        hra_received: Number(hraReceived || 0),
        special_allowances: Number(specialAllowances || 0),
        deductions: {
          "80c": Number(d80c || 0),
          "80d": Number(d80d || 0),
          "80ccd1b": Number(nps || 0),
          "24b": Number(homeLoan || 0),
        },
        rent_paid: Number(rentMonthly || 0) * 12,
        city_type: cityType,
        age: ageBand === "60to80" ? 65 : ageBand === "80plus" ? 85 : 30,
        hra_claimed: Number(rentMonthly || 0) > 0,
        mf_ltcg_gains: Number(importedMf?.mf_ltcg_gains || 0),
        mf_stcg_gains: Number(importedMf?.mf_stcg_gains || 0),
      },
    };
    await onAnalyze(payload);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-6 lg:grid-cols-3"
    >
      {/* Left Form Panel */}
      <div className="lg:col-span-2 rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        {portfolioSessionId && (
          <div className="mb-6 rounded-lg border-2 border-black bg-emerald-50 px-4 py-3">
            <p className="text-sm font-black text-emerald-900">Portfolio data available - import MF gains into tax calculation?</p>
            <button
              type="button"
              onClick={handleImportMfGains}
              disabled={prefillLoading || !mfPrefillPreview}
              className="mt-2 rounded-lg border-2 border-black bg-white px-3 py-2 text-xs font-black uppercase tracking-wide text-black disabled:opacity-60"
            >
              {prefillLoading
                ? "Importing..."
                : `Import ₹${importableMfTotal.toLocaleString("en-IN")} MF gains ->`}
            </button>
          </div>
        )}

        {importedMf && (
          <div className="mb-6 rounded-lg border-2 border-black bg-gray-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-black mb-3">Capital Gains from MF (Imported)</h3>
            <div className="grid gap-2 md:grid-cols-2 text-sm font-bold">
              <div className="rounded-md border border-black bg-white px-3 py-2 flex items-center justify-between">
                <span className="text-gray-700 inline-flex items-center">
                  LTCG
                  <InfoHint text="Long Term Capital Gains from mutual funds (units held more than 365 days)." />
                </span>
                <span className="text-emerald-700">₹{Number(importedMf.mf_ltcg_gains || 0).toLocaleString("en-IN")}</span>
              </div>
              <div className="rounded-md border border-black bg-white px-3 py-2 flex items-center justify-between">
                <span className="text-gray-700 inline-flex items-center">
                  STCG
                  <InfoHint text="Short Term Capital Gains from mutual funds (units held 365 days or less)." />
                </span>
                <span className="text-red-700">₹{Number(importedMf.mf_stcg_gains || 0).toLocaleString("en-IN")}</span>
              </div>
            </div>
            <p className="mt-2 text-xs font-medium text-gray-500">Read-only values imported from your CAMS portfolio analysis.</p>
          </div>
        )}

        <h2 className="mb-6 text-xl font-black text-black border-b-2 border-black pb-2 inline-block">Income Details</h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <InputField label="Basic Salary" value={basic} onChange={setBasic} placeholder="Basic Salary" icon={User} infoText="Fixed component of annual salary before allowances and deductions." />
          <InputField label="HRA" value={hraReceived} onChange={setHraReceived} placeholder="HRA" infoText="House Rent Allowance received from employer." />
          <InputField label="Special Allowances" value={specialAllowances} onChange={setSpecialAllowances} placeholder="Input" infoText="Other taxable salary components such as special pay or bonuses." />
          <InputField label="Other Income" value={otherIncome} onChange={setOtherIncome} placeholder="Input" infoText="Non-salary income like bank interest, freelance income, etc." />
        </div>

        <h2 className="mt-10 mb-6 text-xl font-black text-black border-b-2 border-black pb-2 inline-block">Deductions (Try Sliders!)</h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <InputField label="80C" value={d80c} onChange={setD80c} type="slider" max="150000" infoText="Eligible investments like EPF, PPF, ELSS and life insurance. Maximum deduction: ₹1.5L." />
          <InputField label="80D" value={d80d} onChange={setD80d} type="slider" max="75000" infoText="Health insurance premium deduction for self/family/parents as per limits." />
          <InputField label="NPS 80CCD(1B)" value={nps} onChange={setNps} type="slider" max="50000" infoText="Additional NPS deduction beyond 80C, up to ₹50,000." />
          <InputField label="Home Loan (24B)" value={homeLoan} onChange={setHomeLoan} type="slider" max="200000" infoText="Interest paid on home loan for self-occupied property. Typical cap: ₹2L." />
        </div>

        <h2 className="mt-10 mb-6 text-xl font-black text-black border-b-2 border-black pb-2 inline-block">Housing</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <InputField label="Rent Paid Per Month" value={rentMonthly} onChange={setRentMonthly} type="slider" max="100000" infoText="Monthly rent paid. Used for calculating possible HRA exemption under old regime." />
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">City Type</span>
            <div className="flex items-center gap-6 mt-2">
              <label className="flex items-center gap-2 text-black font-bold cursor-pointer transition">
                <input type="radio" checked={cityType === "metro"} onChange={() => setCityType("metro")} className="w-5 h-5 accent-emerald-500 border-2 border-black" />
                <span>Metro</span>
              </label>
              <label className="flex items-center gap-2 text-black font-bold cursor-pointer transition">
                <input type="radio" checked={cityType === "non_metro"} onChange={() => setCityType("non_metro")} className="w-5 h-5 accent-emerald-500 border-2 border-black" />
                <span>Non-Metro</span>
              </label>
            </div>
          </div>
        </div>

        <h2 className="mt-10 mb-6 text-xl font-black text-black border-b-2 border-black pb-2 inline-block">Profile</h2>
        <div className="mb-8">
          <label className="flex flex-col gap-1 w-full max-w-[200px]">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">Age Bracket</span>
            <select
              value={ageBand}
              onChange={(e) => setAgeBand(e.target.value)}
              className="mt-1 rounded-lg border-2 border-black bg-white px-4 py-3 text-sm font-bold text-black outline-none transition focus:ring-4 focus:ring-emerald-500/20"
            >
              <option value="lt60">&lt; 60 Years</option>
              <option value="60to80">60 - 80 Years</option>
              <option value="80plus">80+ Years</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={status === "analyzing" || status === "uploading"}
          className="w-full rounded-xl bg-black py-4 text-center font-black text-white hover:bg-gray-800 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[4px_4px_0px_0px_#00D09C]"
        >
          <span>Run AI Tax Analysis</span>
        </button>
      </div>

      {/* Right Estimate Panel */}
      <div className="rounded-xl bg-blue-50 p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col">
        <h2 className="text-xl font-black text-black mb-6 uppercase tracking-wider">Live Tax Estimate</h2>
        <div className="flex-1">
          <p className="text-sm font-bold text-gray-500 mb-1 uppercase tracking-wider">Projected Tax Savings</p>
          <h3 className="text-5xl font-black text-emerald-600 mb-8 border-b-2 border-emerald-200 pb-4">
            ₹<CountUp end={taxSavings} duration={1} separator="," />
          </h3>

          <div className="flex items-center justify-between mb-4 bg-white p-3 rounded-lg border-2 border-black">
            <span className="text-black font-bold">Old vs New Regime</span>
            <div className="inline-flex rounded-lg border-2 border-black overflow-hidden">
              <button
                type="button"
                onClick={() => setRegimeView("old")}
                className={`px-3 py-1 text-xs font-black uppercase tracking-wide ${
                  regimeView === "old" ? "bg-black text-white" : "bg-white text-black hover:bg-gray-100"
                }`}
              >
                Old
              </button>
              <button
                type="button"
                onClick={() => setRegimeView("new")}
                className={`px-3 py-1 text-xs font-black uppercase tracking-wide border-l-2 border-black ${
                  regimeView === "new" ? "bg-black text-white" : "bg-white text-black hover:bg-gray-100"
                }`}
              >
                New
              </button>
            </div>
          </div>

          <p className="text-emerald-700 font-bold text-sm mb-1 bg-emerald-100 p-2 rounded border border-emerald-300">
            {regimeView === "old" ? "Old Regime:" : "New Regime:"} ₹{selectedTax.toLocaleString()} Tax
          </p>
          <p className="text-gray-500 font-bold text-sm mb-6 p-2 line-through">
            {regimeView === "old" ? "New Regime:" : "Old Regime:"} ₹{comparedTax.toLocaleString()} Tax
          </p>

          <p className="text-xs font-bold text-gray-600 mb-4">
            Suggested better regime right now: {oldWins ? "Old" : "New"}
          </p>

          <div className="w-full h-4 rounded-full flex overflow-hidden mb-4 border-2 border-black">
            <div className="bg-emerald-400 h-full border-r-2 border-black" style={{ width: '40%' }}></div>
            <div className="bg-blue-400 h-full border-r-2 border-black" style={{ width: '25%' }}></div>
            <div className="bg-amber-400 h-full border-r-2 border-black" style={{ width: '15%' }}></div>
            <div className="bg-gray-200 h-full" style={{ width: '20%' }}></div>
          </div>

          <div className="space-y-3 mb-8">
            <div className="flex justify-between text-xs font-bold"><span className="flex items-center gap-2 text-black"><span className="w-3 h-3 border border-black rounded-full bg-emerald-400"></span>₹0L to ₹3.0L</span><span className="text-black">13.00%</span></div>
            <div className="flex justify-between text-xs font-bold"><span className="flex items-center gap-2 text-black"><span className="w-3 h-3 border border-black rounded-full bg-blue-400"></span>₹3.0L to ₹6.0L</span><span className="text-black">9.75%</span></div>
            <div className="flex justify-between text-xs font-bold"><span className="flex items-center gap-2 text-black"><span className="w-3 h-3 border border-black rounded-full bg-amber-400"></span>₹6.0L to ₹9.0L</span><span className="text-black">12.00%</span></div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-black uppercase tracking-wider">Data Completeness</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 border border-black mb-6 overflow-hidden">
              <div className="bg-black h-full" style={{ width: '80%' }}></div>
            </div>
          </div>

          <div className="rounded-lg bg-emerald-100 p-4 font-bold text-sm text-emerald-800 border-2 border-emerald-300 flex items-center gap-3">
            <span className="text-xl">✨</span>
            Move sliders to see tax impact instantly!
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default TaxForm;
