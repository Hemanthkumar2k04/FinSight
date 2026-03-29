import { formatINR, formatPct } from "../../utils/format";

const HoldingsTable = ({ holdings = [], expenseSummary = {} }) => {
  if (!holdings.length) return null;

  const getFundName = (holding, index) =>
    holding.fund_name || holding.scheme_name || `Fund ${index + 1}`;

  const getCurrentValue = (holding) => {
    const value = Number(holding.current_value ?? holding.currentValue ?? 0);
    return Number.isNaN(value) ? 0 : value;
  };

  const totalCurrentValue = holdings.reduce((acc, h) => acc + getCurrentValue(h), 0);

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left text-sm text-black">
        <thead className="bg-gray-100/50 text-gray-500 border-b-2 border-black">
          <tr>
            <th className="px-5 py-4 font-bold uppercase tracking-wider">Holding</th>
            <th className="px-5 py-4 font-bold uppercase tracking-wider">Weightage</th>
            <th className="px-5 py-4 font-bold uppercase tracking-wider">Value ↓</th>
            <th className="px-5 py-4 font-bold uppercase tracking-wider">Units</th>
            <th className="px-5 py-4 font-bold uppercase tracking-wider text-right">Expense Ratio</th>
          </tr>
        </thead>
        <tbody className="divide-y-2 divide-gray-100">
          {holdings.map((h, i) => {
            const fundName = getFundName(h, i);
            const currentValue = getCurrentValue(h);
            const hasWeight = h.weight_pct !== undefined && h.weight_pct !== null;
            const weight = hasWeight
              ? Number(h.weight_pct) || 0
              : totalCurrentValue > 0
                ? (currentValue / totalCurrentValue) * 100
                : 0;
            const expRatio = expenseSummary?.fund_expenses?.[fundName]?.expense_ratio;
            const expRatioDisplay = expRatio !== undefined && expRatio !== null ? `${expRatio}%` : "—";
            
            return (
              <tr key={i} className="hover:bg-blue-50/50 transition-colors">
                <td className="px-5 py-4 font-bold text-black">{fundName}</td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-32 bg-gray-200 border border-black rounded-none overflow-hidden">
                      <div className="h-full bg-blue-500 border-r border-black" style={{ width: `${Math.min(100, weight)}%` }}></div>
                    </div>
                    <span className="font-bold text-gray-600">{formatPct(weight)}</span>
                  </div>
                </td>
                <td className="px-5 py-4 font-bold text-black">{formatINR(currentValue)}</td>
                <td className="px-5 py-4 font-medium text-gray-600">{h.units || 0}</td>
                <td className="px-5 py-4 text-right font-bold text-black">{expRatioDisplay}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default HoldingsTable;
