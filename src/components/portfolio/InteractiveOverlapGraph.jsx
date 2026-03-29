import ReactECharts from "echarts-for-react";

const InteractiveOverlapGraph = ({ pairs = [], funds = [] }) => {
  const safeFunds = Array.isArray(funds) ? funds : [];
  const safePairs = Array.isArray(pairs) ? pairs : [];

  const normalizeFundName = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  const shortenFundName = (value) => {
    const name = String(value || "").replace(/ Fund/g, "").replace(/ Equity/g, "").trim();
    if (name.length <= 22) return name;
    return `${name.slice(0, 22)}...`;
  };

  // If no data, render empty state or sample graph
  // We'll use a sample graph if empty to satisfy the "Wow" prototype feel

  const fundsFromPairs = [...new Set(
    safePairs.flatMap((p) => [p?.fund_a, p?.fund_b]).filter(Boolean)
  )];

  const finalFunds =
    safeFunds.length > 0
      ? safeFunds
      : fundsFromPairs.length > 0
        ? fundsFromPairs
        : ["Mirae Asset", "Axis Bluechip", "Parag Parikh"];

  const fundIndexByName = new Map(
    finalFunds.map((fund, idx) => [normalizeFundName(fund), idx])
  );

  const nodes = finalFunds.map((fund, idx) => ({
    id: idx.toString(),
    name: String(fund).replace(/ Fund/g, '').replace(/ Equity/g, ''),
    symbolSize: 76,
    itemStyle: {
      color: [
  "#00D09C", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", 
  "#10B981", "#F97316", "#06B6D4", "#6366F1", "#A855F7", "#EC4899"
][idx % 11],
      borderColor: "#000",
      borderWidth: 2,
      opacity: 0.85
    },
    label: {
      show: true,
      color: "#000",
      fontWeight: "bold",
      fontSize: 12,
      position: "bottom",
      distance: 12,
      formatter: shortenFundName(String(fund))
    }
  }));

  const samplePairs = [
    { fund1_idx: 0, fund2_idx: 1, overlap_pct: 53.8, common_stocks: ["HDFC Bank", "ICICI Bank", "Reliance Ind."] },
    { fund1_idx: 0, fund2_idx: 2, overlap_pct: 17.65, common_stocks: ["HDFC Bank", "TCS", "Infosys"] },
    { fund1_idx: 1, fund2_idx: 2, overlap_pct: 17.65, common_stocks: ["HDFC Bank", "ITC"] }
  ];

  const actualPairs = safePairs.length ? safePairs : samplePairs;

  const parseIndex = (value, nodeCount) => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed)) return -1;
    if (parsed >= 0 && parsed < nodeCount) return parsed;
    if (parsed > 0 && parsed <= nodeCount) return parsed - 1;
    return -1;
  };

  const resolvePairIndices = (pair) => {
    const sourceByName = fundIndexByName.get(normalizeFundName(pair?.fund_a));
    const targetByName = fundIndexByName.get(normalizeFundName(pair?.fund_b));

    if (sourceByName != null && targetByName != null) {
      return { sourceIdx: sourceByName, targetIdx: targetByName };
    }

    const sourceByIndex = parseIndex(pair?.fund1_idx, nodes.length);
    const targetByIndex = parseIndex(pair?.fund2_idx, nodes.length);
    if (sourceByIndex >= 0 && targetByIndex >= 0) {
      return { sourceIdx: sourceByIndex, targetIdx: targetByIndex };
    }

    return null;
  };

  const validLinks = actualPairs
    .map((p) => {
      const indices = resolvePairIndices(p);
      if (!indices) return null;

      const { sourceIdx, targetIdx } = indices;
      if (
        sourceIdx < 0 ||
        targetIdx < 0 ||
        sourceIdx >= nodes.length ||
        targetIdx >= nodes.length
      ) {
        return null;
      }

      const overlapPct = Number(p?.overlap_pct) || 0;
      if (overlapPct < 1) return null;
      const commonStocks = Array.isArray(p?.common_stocks) ? p.common_stocks : [];
      return {
        sourceIdx,
        targetIdx,
        overlapPct,
        commonStocks,
      };
    })
    .filter(Boolean);

  const links = validLinks.map((p) => ({
    source: p.sourceIdx.toString(),
    target: p.targetIdx.toString(),
    value: p.overlapPct,
    lineStyle: {
      width: 0,
      opacity: 0
    },
    tooltip: {
      formatter: `<div class="font-bold border-b border-gray-300 pb-1 mb-1">${nodes[p.sourceIdx].name} & ${nodes[p.targetIdx].name}</div>
                  <div class="text-sm">Overlap: ${p.overlapPct}%</div>
                  <div class="text-xs text-gray-600 mt-1 max-w-[200px] whitespace-normal">
                    Common: ${p.commonStocks.length ? p.commonStocks.slice(0, 5).join(", ") : "Various stocks"}
                  </div>`
    }
  }));

  const option = {
    tooltip: {
      trigger: 'item',
      backgroundColor: '#fff',
      borderColor: '#000',
      borderWidth: 2,
      textStyle: { color: '#000', fontFamily: 'Inter' }
    },
    series: [
      {
        type: 'graph',
        layout: 'force',
        data: nodes,
        links: links,
        roam: true,
        draggable: true,
        label: {
          position: 'bottom',
          distance: 12
        },
        edgeLabel: {
          show: false
        },
        labelLayout: {
          hideOverlap: true,
          moveOverlap: 'shiftY'
        },
        force: {
          repulsion: 120,
          edgeLength: [10, 180],
          gravity: 0.1
        },
        lineStyle: {
          color: '#374151',
          curveness: 0.1
        }
      }
    ]
  };

  return (
    <div className="w-full h-full min-h-[400px]">
      <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
    </div>
  );
};

export default InteractiveOverlapGraph;
