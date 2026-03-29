import Card from "../shared/Card";

const cellClass = (value) => {
  if (value > 40) return "bg-red-900/60 text-red-300";
  if (value >= 20) return "bg-yellow-900/60 text-yellow-300";
  return "bg-green-900/60 text-green-300";
};

const OverlapHeatmap = ({ pairs = [], funds = [] }) => {
  const valueByPair = new Map();
  pairs.forEach((p) => {
    valueByPair.set(`${p.fund_a}|${p.fund_b}`, p.overlap_pct);
    valueByPair.set(`${p.fund_b}|${p.fund_a}`, p.overlap_pct);
  });

  const list = funds.length ? funds : [...new Set(pairs.flatMap((p) => [p.fund_a, p.fund_b]))];

  if (!list.length) {
    return (
      <Card title="Fund Overlap Heatmap" className="h-full">
        <p className="text-sm text-fs-muted">Not enough fund data to build overlap heatmap.</p>
      </Card>
    );
  }

  return (
    <Card title="Fund Overlap Heatmap" className="h-full">
      <div className="overflow-auto">
        <div
          className="grid min-w-[620px] gap-2"
          style={{ gridTemplateColumns: `180px repeat(${list.length}, minmax(80px, 1fr))` }}
        >
          <div className="p-2 text-xs text-fs-muted">Fund</div>
          {list.map((f) => (
            <div key={`h-${f}`} className="p-2 text-center text-xs font-medium text-fs-muted">
              {f}
            </div>
          ))}

          {list.map((rowFund) => (
            <div
              key={`row-${rowFund}`}
              className="contents"
            >
              <div key={`r-${rowFund}`} className="rounded-input border border-fs-border bg-[#10131C] p-2 text-xs text-fs-text">
                {rowFund}
              </div>
              {list.map((colFund) => {
                if (rowFund === colFund) {
                  return (
                    <div
                      key={`${rowFund}-${colFund}`}
                      className="rounded-input border border-fs-border bg-gray-800/60 p-2 text-center text-sm text-fs-muted"
                    >
                      —
                    </div>
                  );
                }
                const value = valueByPair.get(`${rowFund}|${colFund}`) ?? 0;
                return (
                  <div
                    key={`${rowFund}-${colFund}`}
                    className={`rounded-input border border-transparent p-2 text-center text-sm font-semibold ${cellClass(
                      value
                    )}`}
                  >
                    {value}%
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

export default OverlapHeatmap;
