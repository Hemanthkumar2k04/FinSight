import { useMemo, useState } from "react";
import HoldingsTable from "./HoldingsTable";
import AgentLog from "../shared/AgentLog";
import { BrainCircuit, CircleHelp, UploadCloud, X } from "lucide-react";
import OverlapMatrix from "./OverlapMatrix";
import ExpensePanel from "./ExpensePanel";
import TaxImpactPanel from "./TaxImpactPanel";
import CountUp from "react-countup";
import { motion } from "framer-motion";

const InfoHint = ({ text }) => (
  <span className="relative inline-flex items-center group ml-2 align-middle">
    <CircleHelp className="w-4 h-4 text-gray-500 cursor-help" />
    <span className="pointer-events-none absolute left-1/2 top-[120%] z-20 hidden w-72 -translate-x-1/2 rounded-lg border-2 border-black bg-white px-3 py-2 text-xs font-semibold normal-case tracking-normal text-gray-700 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:block">
      {text}
    </span>
  </span>
);

const renderInlineFormatting = (text) => {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`b-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    return <span key={`t-${idx}`}>{part}</span>;
  });
};

const renderInsightLine = (line, idx) => {
  const hrMatch = /^---+$/.test(line);
  if (hrMatch) {
    return <hr key={`hr-${idx}`} className="my-3 border-t-2 border-black/20" />;
  }

  const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
  if (headingMatch) {
    const level = headingMatch[1].length;
    const title = headingMatch[2];
    const headingClass =
      level === 1
        ? "text-lg font-black uppercase tracking-tight text-blue-900"
        : level === 2
          ? "text-base font-black uppercase tracking-wide text-blue-900"
          : "text-sm font-black uppercase tracking-wide text-blue-800";
    return (
      <p key={`h-${idx}`} className={`${headingClass} mt-3`}>
        {renderInlineFormatting(title)}
      </p>
    );
  }

  const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
  if (numberedMatch) {
    return (
      <p key={`n-${idx}`} className="leading-relaxed pl-4 -indent-4">
        <span className="font-black">{numberedMatch[1]}.</span>{" "}
        {renderInlineFormatting(numberedMatch[2])}
      </p>
    );
  }

  const bulletMatch = line.match(/^[-*]\s+(.*)$/);
  if (bulletMatch) {
    return (
      <p key={`u-${idx}`} className="leading-relaxed pl-4 -indent-4">
        <span className="font-black">•</span>{" "}
        {renderInlineFormatting(bulletMatch[1])}
      </p>
    );
  }

  return (
    <p key={`p-${idx}`} className="leading-relaxed">
      {renderInlineFormatting(line)}
    </p>
  );
};

const PortfolioDashboard = ({ data, analysis, toolLog, modelName, onReset }) => {
  const expense = data?.expense || {};
  const overlap = data?.overlap || {};
  const holdings = Array.isArray(data?.holdings) ? data.holdings : [];

  const topDuplicates = Array.isArray(overlap.top_duplicates) ? overlap.top_duplicates : [];
  const overlapFunds = Array.isArray(overlap.funds_used) ? overlap.funds_used : [];
  const overlapPairs = Array.isArray(overlap.pairs) ? overlap.pairs : [];

  const uniqueStockCount = new Set(topDuplicates.map((x) => x?.stock).filter(Boolean)).size;
  const fundsCount = overlapFunds.length || holdings.length;
  const weighted = Number(expense.weighted_avg_pct || 0);
  
  const totalValue = holdings.reduce((acc, h) => acc + (h.current_value || 0), 0);

  const [activeModal, setActiveModal] = useState(null);

  const insightLines = useMemo(
    () =>
      (analysis || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    [analysis]
  );
  const previewLimit = 4;
  const previewInsightLines = insightLines.slice(0, previewLimit);
  const hasMoreInsights = insightLines.length > previewLimit;

  const xirrVal = data?.xirr?.xirr !== undefined && data?.xirr?.xirr !== null ? Number(data.xirr.xirr) : 0;
  let xirrColor = "text-red-600";
  let xirrBadgeBg = "bg-red-100";
  let xirrBadgeText = "text-red-700 border-red-700";
  let xirrStatus = "Poor <8%";

  if (xirrVal >= 12) {
    xirrColor = "text-emerald-600";
    xirrBadgeBg = "bg-emerald-100";
    xirrBadgeText = "text-emerald-700 border-emerald-700";
    xirrStatus = "Excellent >12%";
  } else if (xirrVal >= 8) {
    xirrColor = "text-amber-500";
    xirrBadgeBg = "bg-amber-100";
    xirrBadgeText = "text-amber-700 border-amber-700";
    xirrStatus = "Good 8-12%";
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-end">
        <button 
          onClick={onReset}
          className="flex items-center gap-2 px-4 py-2 bg-white text-black font-bold uppercase tracking-wide border-2 border-black rounded-lg transition-transform hover:-translate-y-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0 active:shadow-none"
        >
          <UploadCloud className="w-4 h-4" />
          Upload New Statement
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div whileHover={{ scale: 1.02 }} className="rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-black text-black uppercase tracking-tight inline-flex items-center">
              XIRR
              <InfoHint text="Extended Internal Rate of Return. It shows your annualized portfolio return after considering every cash flow date." />
            </h3>
            <span className={`${xirrBadgeBg} ${xirrBadgeText} font-bold border text-xs px-2 py-1 rounded`}>{xirrStatus}</span>
          </div>
          <p className={`text-4xl font-black ${xirrColor}`}>
            <CountUp end={xirrVal} decimals={1} duration={2} />%
          </p>
          <p className="mt-2 text-sm font-medium text-gray-600">Portfolio annualized return</p>
        </motion.div>

        <motion.div whileHover={{ scale: 1.02 }} className="rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <h3 className="text-lg font-black text-black mb-2 uppercase tracking-tight inline-flex items-center">
            Expense Ratio
            <InfoHint text="Annual fee charged by funds. Higher expense ratio reduces your effective returns over time." />
          </h3>
          <p className="text-4xl font-black text-amber-500">
            <CountUp end={weighted} decimals={1} duration={2} />%
          </p>
          <p className="mt-2 text-sm font-medium text-gray-600">
            <span className="text-amber-600 font-bold">₹<CountUp end={expense.annual_drag_rs || 0} duration={2.5} separator="," /></span> leaking per year
          </p>
        </motion.div>

        <motion.div whileHover={{ scale: 1.02 }} className="rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-black text-black uppercase tracking-tight inline-flex items-center">
              Diversification
              <InfoHint text="How spread out your portfolio is across unique stocks and funds. Better diversification can reduce concentration risk." />
            </h3>
            <span className="bg-amber-100 text-amber-700 border border-amber-700 font-bold text-xs px-2 py-1 rounded">
              {fundsCount > 5 ? "Over Diversified" : fundsCount < 2 ? "Under Diversified" : "Well Diversified"}
            </span>
          </div>
          <p className="text-4xl font-black text-black">
            <CountUp end={uniqueStockCount} duration={1.5} />
          </p>
          <p className="mt-2 text-sm font-medium text-gray-600">unique stocks across {fundsCount} funds</p>
        </motion.div>
      </div>

      <div
        className="rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col cursor-pointer"
        onClick={() => setActiveModal("matrix")}
      >
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-black text-black uppercase inline-flex items-center">
            Fund Overlap Matrix
            <InfoHint text="Shows portfolio overlap between fund pairs. Higher overlap means repeated underlying stocks and lower true diversification." />
          </h3>
          <button
            type="button"
            className="rounded-lg border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase tracking-wide hover:bg-gray-100"
          >
            Expand
          </button>
        </div>
        <div className="text-xs font-medium text-gray-600 mb-3">Click to view full matrix</div>
        <div className="flex-1 min-h-[300px] max-h-[360px] overflow-hidden flex">
          <OverlapMatrix pairs={overlapPairs} funds={overlapFunds} />
        </div>
      </div>

      <div className="rounded-xl bg-blue-50 p-5 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-base font-black text-black uppercase inline-flex items-center">
            AI Insights
            <InfoHint text="Narrative diagnosis generated from parsed holdings, XIRR, overlap, expense and tax calculations for the current statement." />
          </h3>
          <BrainCircuit className="w-4 h-4 text-blue-600" />
        </div>

        <div className="relative overflow-hidden rounded-lg border border-black/10 bg-white/40 px-3 py-2">
          <div className="space-y-2 text-sm font-medium text-black max-h-32 overflow-hidden pr-1">
            {previewInsightLines.length ? (
              previewInsightLines.map((line, idx) => renderInsightLine(line, idx))
            ) : (
              <p className="text-gray-500 italic">No AI insights generated yet.</p>
            )}
          </div>
          {hasMoreInsights && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-blue-50 to-transparent" />
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          {hasMoreInsights ? (
            <button
              type="button"
              onClick={() => setActiveModal("insights")}
              className="rounded-lg border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase tracking-wide hover:bg-gray-100"
            >
              Read More
            </button>
          ) : (
            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">End of insights</span>
          )}

          <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider text-right">
            <p>Powered by AI Money Mentor</p>
            <p className="mt-0.5">Educational use only</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="p-5 border-b-2 border-black flex justify-between items-center bg-gray-50">
          <h3 className="text-xl font-black text-black uppercase inline-flex items-center">
            Holdings
            <InfoHint text="Current fund-wise values and weightage in your portfolio, based on latest parsed units and NAV." />
          </h3>
          <span className="text-xl font-black text-emerald-600">
            ₹<CountUp end={totalValue} separator="," duration={2} />
          </span>
        </div>
        <HoldingsTable holdings={holdings} expenseSummary={expense} />
      </div>

      <ExpensePanel expense={expense} />

      <TaxImpactPanel tax={data?.tax || {}} />

      <AgentLog toolLog={toolLog} />

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-hidden rounded-xl border-2 border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center justify-between border-b-2 border-black px-5 py-4">
              <h3 className="text-lg font-black uppercase text-black">
                {activeModal === "matrix" ? "Fund Overlap Matrix" : "AI Insights"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="inline-flex items-center justify-center rounded-lg border-2 border-black bg-white p-2 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-auto max-h-[calc(90vh-74px)]">
              {activeModal === "matrix" ? (
                <OverlapMatrix pairs={overlapPairs} funds={overlapFunds} />
              ) : (
                <div className="space-y-3 text-sm font-medium text-black">
                  {insightLines.length ? (
                    insightLines.map((line, idx) => renderInsightLine(line, idx))
                  ) : (
                    <p className="text-gray-500 italic">No AI insights generated yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default PortfolioDashboard;
