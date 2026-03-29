import Card from "../shared/Card";
import { formatXIRR } from "../../utils/format";

const XirrCard = ({ xirrValue }) => {
  const view = formatXIRR(xirrValue);

  return (
    <Card title="XIRR">
      <p className={`text-4xl font-extrabold ${view.tone}`}>{view.text}</p>
      <p className="mt-2 text-sm text-fs-muted">{view.label}</p>
      <p className="mt-3 text-xs text-fs-muted">Portfolio annualized return</p>
    </Card>
  );
};

export default XirrCard;
