import { CheckCircle2 } from "lucide-react";
import Card from "../shared/Card";
import { formatINR } from "../../utils/format";

const DeductionGaps = ({ gaps = [] }) => {
  return (
    <Card
      title="Opportunities You're Missing"
      titleClassName="text-base font-black tracking-normal text-black"
      className="rounded-xl border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
    >
      {gaps.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border-2 border-emerald-500 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
          <CheckCircle2 size={16} />
          <span>You're maximizing your deductions.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {gaps.map((gap) => (
            <div key={gap.name} className="rounded-lg border-2 border-black bg-white p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-black text-black">{gap.name}</p>
                  <p className="text-xs font-medium text-gray-800">
                    Current: {formatINR(gap.current_usage)} / Max: {formatINR(gap.max_limit)}
                  </p>
                </div>
                <span className="rounded-full border border-emerald-600 bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                  Save {formatINR(gap.potential_saving_rs)}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-gray-900">{gap.action_text}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export default DeductionGaps;
