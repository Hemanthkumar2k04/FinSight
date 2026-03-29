import { useMemo, useState } from "react";
import { ChevronDown, Calculator, FileSearch, HandHelping, ReceiptText, Sparkles } from "lucide-react";

const iconForTool = (toolName) => {
  if (toolName.includes("parse")) return FileSearch;
  if (toolName.includes("xirr") || toolName.includes("calculate")) return Calculator;
  if (toolName.includes("expense") || toolName.includes("tax") || toolName.includes("deduction")) return ReceiptText;
  if (toolName.includes("ask_user")) return HandHelping;
  return Sparkles;
};

const summarizeOutput = (toolName, output) => {
  if (!output || typeof output !== "object") return "No output";
  if (output.error) return `Error: ${output.error}`;

  if (toolName === "parse_portfolio") {
    const count = output.holdings?.length ?? 0;
    return `Parsed ${count} funds`;
  }
  if (toolName === "calculate_xirr") {
    if (output.xirr == null) return "XIRR unavailable";
    return `${output.label || "Portfolio"} XIRR: ${output.xirr}%`;
  }
  if (toolName === "check_overlap") {
    const pairs = output.pairs?.length ?? 0;
    return `${pairs} fund pairs, concentration ${output.concentration_score ?? 0}`;
  }
  if (toolName === "check_expense_ratios") {
    return `Weighted expense: ${output.weighted_avg_pct ?? 0}%`;
  }
  if (toolName === "calculate_old_regime" || toolName === "calculate_new_regime") {
    return `Net tax: ₹${Math.round(output.net_tax || 0).toLocaleString("en-IN")}`;
  }
  if (toolName === "find_deduction_gaps") {
    return `${output.gaps?.length ?? 0} deduction opportunities`;
  }
  if (toolName === "ask_user") {
    return output.question || "Asked for clarification";
  }

  const keys = Object.keys(output).slice(0, 2);
  if (!keys.length) return "Completed";
  return keys.map((k) => `${k}: ${String(output[k])}`).join(" | ");
};

const AgentLog = ({ toolLog = [] }) => {
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () =>
      toolLog.map((entry, idx) => ({
        ...entry,
        id: `${entry.tool}-${idx}`,
        summary: summarizeOutput(entry.tool, entry.output),
      })),
    [toolLog]
  );

  return (
    <section className="rounded-xl border-2 border-black bg-white p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <p className="text-sm font-semibold text-black">Agent Reasoning Trace {open ? "↑" : "↓"}</p>
          <p className="text-xs text-gray-600">Step-by-step tool decisions from the agent loop</p>
        </div>
        <ChevronDown
          size={18}
          className={`text-gray-500 transition ${open ? "rotate-180" : "rotate-0"}`}
        />
      </button>

      {open && (
        <ol className="mt-4 space-y-3">
          {items.length === 0 && <li className="text-sm text-gray-600">No tool calls captured yet.</li>}
          {items.map((item, idx) => {
            const Icon = iconForTool(item.tool);
            return (
              <li key={item.id} className="flex gap-3 rounded-lg border-2 border-black bg-white p-3">
                <div className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 border border-emerald-600">
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-black">
                    {idx + 1}. {item.tool}
                  </p>
                  <p className="mt-1 text-sm text-gray-700">{item.summary}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};

export default AgentLog;
