import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import Card from "../shared/Card";
import { formatINR, formatPct } from "../../utils/format";

const cleanLine = (line = "") => {
  const trimmed = line.trim();
  if (!trimmed) return "";
  return trimmed
    .replace(/^(\d+\.|-|•)\s*/, "")
    .replace(/\*\*/g, "")
    .replace(/^#+\s*/, "")
    .trim();
};

const parseBlocks = (text = "") => {
  const rawLines = text.split("\n").map((line) => cleanLine(line));
  const blocks = [];
  let current = [];

  rawLines.forEach((line) => {
    if (!line) {
      if (current.length) {
        blocks.push(current);
        current = [];
      }
      return;
    }
    current.push(line);
  });

  if (current.length) blocks.push(current);
  return blocks;
};

const regimeCard = (title, data = {}) => {
  const mfTax = Number(data?.mf_tax?.total || 0);
  return {
    title,
    taxableIncome: Number(data?.taxable_income || 0),
    salaryTax: Number(data?.tax || 0),
    cess: Number(data?.cess || 0),
    mfTax,
    totalTax: Number(data?.net_tax || 0),
    effectiveRate: Number(data?.effective_rate || 0),
  };
};

const AIAnalysis = ({ analysis, modelName, comparison = {} }) => {
  const [expanded, setExpanded] = useState(false);
  const blocks = parseBlocks(analysis);
  const oldRegime = regimeCard("Old Regime", comparison?.old_regime || {});
  const newRegime = regimeCard("New Regime", comparison?.new_regime || {});
  const visibleBlocks = expanded ? blocks : blocks.slice(0, 3);
  const hasMoreBlocks = blocks.length > 3;
  const betterRegime = oldRegime.totalTax <= newRegime.totalTax ? oldRegime : newRegime;
  const savingVsOther = Math.abs(oldRegime.totalTax - newRegime.totalTax);
  const quickSummary = useMemo(() => {
    const allLines = blocks.flat().filter(Boolean);
    return allLines.slice(0, 3);
  }, [blocks]);

  return (
    <Card
      title="AI Analysis"
      right={<Sparkles size={16} className="text-emerald-600" />}
      titleClassName="text-base font-black tracking-normal text-black"
      className="rounded-xl border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
    >
      <div className="mb-4 rounded-lg border-2 border-black bg-emerald-50 p-3">
        <p className="text-xs font-black uppercase tracking-wide text-emerald-900">Quick Take</p>
        <p className="mt-1 text-sm font-bold text-black">
          {betterRegime.title} is currently better by {formatINR(savingVsOther)} based on the inputs provided.
        </p>
        {quickSummary.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm text-gray-800">
            {quickSummary.map((item, idx) => (
              <li key={`summary-${idx}`}>- {item}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="mb-4 rounded-lg border-2 border-black bg-gray-50 p-3">
        <p className="mb-3 text-xs font-black uppercase tracking-wider text-gray-900">Decomposed Tax Snapshot</p>
        <div className="grid gap-3 md:grid-cols-2">
          {[oldRegime, newRegime].map((item, idx) => (
            <div key={item.title} className="rounded-lg border-2 border-black bg-white p-3">
              <p className="mb-2 text-sm font-black text-black">{item.title}</p>
              <div className="space-y-1 text-xs text-gray-800">
                <p>Taxable income: <span className="font-semibold text-black">{formatINR(item.taxableIncome)}</span></p>
                <p>Salary tax: <span className="font-semibold text-black">{formatINR(item.salaryTax)}</span></p>
                <p>Cess: <span className="font-semibold text-black">{formatINR(item.cess)}</span></p>
                <p>MF tax: <span className="font-semibold text-black">{formatINR(item.mfTax)}</span></p>
                <p>
                  Total tax: <span className={`font-black ${idx === 0 ? "text-emerald-700" : "text-blue-700"}`}>{formatINR(item.totalTax)}</span>
                </p>
                <p>Effective rate: <span className="font-semibold text-black">{formatPct(item.effectiveRate)}</span></p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 text-sm leading-relaxed text-black">
        {visibleBlocks.map((block, idx) => (
          <div key={`block-${idx}`} className="rounded-lg border-2 border-black bg-white p-3">
            {block.map((line, lineIdx) => {
              const looksLikeHeading =
                lineIdx === 0 &&
                (/analysis|regime|recommendation|action|summary/i.test(line) || block.length > 1);

              return (
                <p
                  key={`${idx}-${lineIdx}`}
                  className={looksLikeHeading ? "mb-1 text-sm font-black text-black" : "text-gray-800"}
                >
                  {line}
                </p>
              );
            })}
          </div>
        ))}
      </div>

      {hasMoreBlocks && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded-md border-2 border-black bg-white px-3 py-2 text-xs font-black uppercase tracking-wide text-black transition-colors hover:bg-gray-100"
          >
            {expanded ? "Show Less" : `Show More (${blocks.length - 3} more sections)`}
          </button>
        </div>
      )}

      <div className="mt-4 rounded-lg border-2 border-black bg-emerald-50 p-3 text-xs text-gray-900">
        <p>Powered by AI Money Mentor</p>
        <p className="mt-1">Not SEBI-registered advice. For educational purposes only.</p>
      </div>
    </Card>
  );
};

export default AIAnalysis;
