import { Sparkles } from "lucide-react";
import Card from "../shared/Card";

const toList = (analysis = "") => {
  const lines = analysis
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const list = lines.filter((line) => /^(\d+\.|-|•)/.test(line));
  if (list.length) {
    return list.map((line) => line.replace(/^(\d+\.|-|•)\s*/, ""));
  }

  return lines;
};

const AIAnalysis = ({ analysis, modelName }) => {
  const points = toList(analysis);

  return (
    <Card
      title="✦ AI Analysis"
      right={<Sparkles size={16} className="text-fs-accent" />}
      className="border-fs-accent/30"
    >
      <ul className="space-y-2 text-sm leading-relaxed text-fs-text">
        {points.map((point, idx) => (
          <li key={`${idx}-${point.slice(0, 20)}`} className="rounded-input border border-fs-border bg-[#10131C] p-3">
            {point}
          </li>
        ))}
      </ul>

      <div className="mt-4 rounded-input border border-fs-border bg-[#0D1017] p-3 text-xs text-fs-muted">
        <p>Powered by AI Money Mentor</p>
        <p className="mt-1">Not SEBI-registered advice. For educational purposes only.</p>
      </div>
    </Card>
  );
};

export default AIAnalysis;
