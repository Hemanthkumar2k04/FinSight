import { ArrowRight } from "lucide-react";
import Card from "../shared/Card";
import StatBadge from "../shared/StatBadge";
import { formatINR } from "../../utils/format";

const ExpensePanel = ({ expense = {} }) => {
  const high = expense.high_cost_funds || [];
  const suggestions = expense.direct_plan_suggestions || [];
  const suggestionMap = new Map(suggestions.map((s) => [s.fund, s]));

  if (!high.length) {
    return (
      <Card title="Expense Optimization">
        <p className="text-sm font-medium text-gray-700">No high-cost funds flagged right now.</p>
      </Card>
    );
  }

  return (
    <Card title="Expense Optimization Opportunities">
      <div className="space-y-3">
        {high.map((fund) => {
          const match = suggestionMap.get(fund.fund);
          return (
            <div key={fund.fund} className="rounded-lg border-2 border-black bg-white p-3">
              <p className="font-bold text-black">{fund.fund}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <StatBadge tone="danger">{fund.expense_ratio_pct}%</StatBadge>
                <ArrowRight size={14} className="text-gray-500" />
                <StatBadge tone="success">{match?.direct_ratio_pct ?? "--"}%</StatBadge>
                <span className="text-gray-600">{match?.suggested_direct_plan || "Direct plan"}</span>
              </div>
              <p className="mt-2 text-sm text-gray-700">
                Annual saving: <span className="font-semibold text-emerald-700">{formatINR(match?.potential_saving_rs || 0)}</span>
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-lg border-2 border-emerald-600 bg-emerald-50 p-3 text-sm">
        <p className="text-gray-700">Total potential saving</p>
        <p className="text-xl font-extrabold text-emerald-700">{formatINR(expense.total_potential_saving_rs || 0)}</p>
      </div>
    </Card>
  );
};

export default ExpensePanel;
