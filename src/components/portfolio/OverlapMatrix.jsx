import React from 'react';

const getCellColor = (value) => {
  if (value >= 50) return "bg-red-50 text-red-700 font-black";
  if (value >= 25) return "bg-amber-50 text-amber-700 font-bold";
  if (value >= 1)  return "bg-blue-50 text-blue-700 font-medium";
  return "bg-gray-50 text-gray-400";
};

const shortenFundName = (value) => {
  const name = String(value || "").replace(/ Fund/g, "").replace(/ Equity/g, "").trim();
  if (name.length <= 18) return name;
  return `${name.slice(0, 18)}...`;
};

const OverlapMatrix = ({ pairs = [], funds = [] }) => {
  const safeFunds = Array.isArray(funds) ? funds : [];
  const safePairs = Array.isArray(pairs) ? pairs : [];

  const valueByPair = new Map();
  safePairs.forEach((p) => {
    if (!p) return;
    
    // Support either backend format explicitly
    const fundA = p.fund_a || (safeFunds[p.fund1_idx] || `Fund ${p.fund1_idx}`);
    const fundB = p.fund_b || (safeFunds[p.fund2_idx] || `Fund ${p.fund2_idx}`);
    
    const val = Number(p.overlap_pct) || 0;
    valueByPair.set(`${fundA}|${fundB}`, val);
    valueByPair.set(`${fundB}|${fundA}`, val);
  });

  const list = safeFunds.length ? safeFunds : [...new Set(safePairs.flatMap((p) => [p.fund_a, p.fund_b]).filter(Boolean))];

  if (!list.length) {
    return (
      <div className="w-full h-full flex items-center justify-center min-h-[300px] border-2 border-dashed border-gray-200 rounded-xl">
        <p className="text-gray-500 font-medium">Not enough fund data to build overlap matrix.</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-auto max-h-[400px]">
      <table className="w-full text-left border-collapse min-w-max">
        <thead className="bg-[#fafafa] sticky top-0 z-10">
          <tr>
            <th className="p-3 border-b-2 border-r-2 border-black w-48 sticky left-0 z-20 bg-[#fafafa]"></th>
            {list.map((f, i) => (
              <th key={`h-${i}`} className="p-3 text-xs font-black uppercase text-black border-b-2 border-black w-24 text-center truncate">
                <span title={f}>{shortenFundName(f)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((rowFund, rIdx) => (
            <tr key={`row-${rIdx}`} className="hover:bg-gray-50">
              <td 
                className="p-3 text-xs font-black text-black border-r-2 border-b border-gray-200 border-r-black sticky left-0 z-10 bg-white truncate max-w-[200px]"
                title={rowFund}
              >
                {shortenFundName(rowFund)}
              </td>
              {list.map((colFund, cIdx) => {
                if (rowFund === colFund) {
                  return (
                    <td key={`${rIdx}-${cIdx}`} className="p-3 text-center border-b border-gray-200 bg-gray-100">
                      <span className="text-gray-400 font-bold block w-full text-center">—</span>
                    </td>
                  );
                }
                
                const value = valueByPair.get(`${rowFund}|${colFund}`) ?? 0;
                
                return (
                  <td key={`${rIdx}-${cIdx}`} className="p-0 border-b border-gray-200 align-middle">
                    <div className={`w-full h-full p-3 text-center text-sm flex items-center justify-center ${getCellColor(value)}`}>
                      {value > 0 ? `${value.toFixed(1)}%` : '-'}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default OverlapMatrix;
