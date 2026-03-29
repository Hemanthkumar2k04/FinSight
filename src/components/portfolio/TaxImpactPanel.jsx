import { CircleHelp, ReceiptText } from "lucide-react";
import { formatINR } from "../../utils/format";

const InfoHint = ({ text }) => (
  <span className="relative inline-flex items-center group ml-2 align-middle">
    <CircleHelp className="w-4 h-4 text-gray-500 cursor-help" />
    <span className="pointer-events-none absolute left-1/2 top-[120%] z-20 hidden w-72 -translate-x-1/2 rounded-lg border-2 border-black bg-white px-3 py-2 text-xs font-semibold normal-case tracking-normal text-gray-700 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:block">
      {text}
    </span>
  </span>
);

const TaxImpactPanel = ({ tax = {} }) => {
  const realizedLtcg = Number(tax?.realized_ltcg || 0);
  const realizedStcg = Number(tax?.realized_stcg || 0);
  const unrealizedLtcg = Number(tax?.unrealized_ltcg || 0);
  const unrealizedStcg = Number(tax?.unrealized_stcg || 0);

  const ltcgGains = realizedLtcg + unrealizedLtcg;
  const stcgGains = realizedStcg + unrealizedStcg;
  const totalTax = Number(tax?.total_liability || 0);
  const ltcgHeadroom = Number(tax?.ltcg_headroom || 0);

  const harvesting = Array.isArray(tax?.harvesting_opportunities) ? tax.harvesting_opportunities : [];
  const bookGains = Array.isArray(tax?.book_gains_suggestions) ? tax.book_gains_suggestions : [];

  const ltcgTone = ltcgGains <= 125000 ? "text-emerald-600" : "text-amber-600";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center gap-2 mb-5">
          <ReceiptText className="w-5 h-5 text-black" />
          <h3 className="text-lg font-black uppercase text-black">Tax Impact This FY</h3>
        </div>

        <div className="space-y-3 text-sm font-bold">
          <div className="flex items-center justify-between border-2 border-black rounded-lg px-4 py-3 bg-emerald-50">
            <span className="text-gray-700 inline-flex items-center">
              LTCG Gains
              <InfoHint text="LTCG = Long Term Capital Gains. For equity mutual funds, gains on units held more than 365 days." />
            </span>
            <span className={ltcgTone}>{formatINR(ltcgGains)}</span>
          </div>

          <div className="flex items-center justify-between border-2 border-black rounded-lg px-4 py-3 bg-red-50">
            <span className="text-gray-700 inline-flex items-center">
              STCG Gains
              <InfoHint text="STCG = Short Term Capital Gains. For equity mutual funds, gains on units held 365 days or less." />
            </span>
            <span className="text-red-600">{formatINR(stcgGains)}</span>
          </div>

          <div className="flex items-center justify-between border-2 border-black rounded-lg px-4 py-3 bg-white">
            <span className="text-gray-700 inline-flex items-center">
              Total Tax Liable
              <InfoHint text="Estimated total current-FY tax from MF capital gains using LTCG 12.5% after exemption and STCG 20%." />
            </span>
            <span className={`text-2xl font-black ${totalTax > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {formatINR(totalTax)}
            </span>
          </div>

          <div className="flex items-center justify-between border-2 border-black rounded-lg px-4 py-3 bg-emerald-50">
            <span className="text-gray-700 inline-flex items-center">
              LTCG Headroom
              <InfoHint text="Unused portion of the ₹1.25L LTCG exemption for the current FY that can be used for tax-free gain booking." />
            </span>
            <span className="text-emerald-700">{formatINR(ltcgHeadroom)} remaining tax-free</span>
          </div>
        </div>

        <div
          className={`mt-4 rounded-lg border-2 border-black px-4 py-3 text-sm font-bold ${
            ltcgHeadroom > 0 ? "bg-emerald-100 text-emerald-900" : "bg-gray-100 text-gray-700"
          }`}
        >
          {ltcgHeadroom > 0
            ? `You can book ${formatINR(ltcgHeadroom)} more LTCG gains tax-free before March 31`
            : "LTCG exemption fully utilised this FY"}
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <h3 className="text-lg font-black uppercase text-black mb-5">Action Cards</h3>

        <div className="space-y-3">
          {harvesting.map((item) => (
            <div key={`h-${item.fund}`} className="rounded-lg border-2 border-amber-500 bg-amber-50 px-4 py-3 border-l-[6px]">
              <p className="font-black text-black">{item.fund}</p>
              <p className="text-sm font-bold text-gray-700 mt-1">Unrealized loss: {formatINR(item.unrealized_loss)}</p>
              <p className="text-sm font-bold text-gray-900">Book this loss {"->"} save {formatINR(item.stcg_tax_saved_if_booked)} in STCG tax</p>
              <p className="text-xs text-gray-500 mt-1">{item.action}</p>
            </div>
          ))}

          {bookGains.map((item) => (
            <div key={`g-${item.fund}`} className="rounded-lg border-2 border-emerald-500 bg-emerald-50 px-4 py-3 border-l-[6px]">
              <p className="font-black text-black">{item.fund}</p>
              <p className="text-sm font-bold text-gray-900 mt-1">Tax-free gain available: {formatINR(item.bookable_gain)}</p>
              <p className="text-xs text-gray-500 mt-1">{item.action}</p>
            </div>
          ))}

          {!harvesting.length && !bookGains.length && (
            <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50 px-4 py-3">
              <p className="font-black text-emerald-800">✓ No tax optimization actions needed</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaxImpactPanel;
