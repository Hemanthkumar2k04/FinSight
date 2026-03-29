const fs = require('fs');
let code = fs.readFileSync('src/components/portfolio/InteractiveOverlapGraph.jsx', 'utf8');

const COLORS = `[
  "#00D09C", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", 
  "#10B981", "#F97316", "#06B6D4", "#6366F1", "#A855F7", "#EC4899"
]`;

// Update colors and size
code = code.replace(/color: idx === 0 \? ".*" : idx === 1 \? ".*" : ".*",/g, 
  `color: ${COLORS}[idx % 11],`);
code = code.replace(/symbolSize: 80,/g, 
  `symbolSize: 76,`);

// Add opacity to nodes
code = code.replace(/borderWidth: 2\n    },/g, 
  `borderWidth: 2,\n      opacity: 0.85\n    },`);

// Filter out 0% links
code = code.replace(/const overlapPct = Number\(p\?\.overlap_pct\) \|\| 0;\n      const commonStocks/g,
  `const overlapPct = Number(p?.overlap_pct) || 0;\n      if (overlapPct < 1) return null;\n      const commonStocks`);

// Hide lines and labels
code = code.replace(/width: Math\.max\(2, p\.overlapPct \/ 7\),[\s\S]*?curveness: 0\.1\n    },/g,
  `width: 0,\n      opacity: 0\n    },`);

code = code.replace(/edgeLabel: {[\s\S]*?fontWeight: 'bold'\n        },/g, `edgeLabel: {\n          show: false\n        },`);

// Modify force layout
code = code.replace(/force: {\n          repulsion: 3000,\n          edgeLength: 200,\n          gravity: 0\.05\n        },/g, 
  `force: {\n          repulsion: 120,\n          edgeLength: [10, 180],\n          gravity: 0.1\n        },`);

fs.writeFileSync('src/components/portfolio/InteractiveOverlapGraph.jsx', code);
console.log("Graph patched successfully");
