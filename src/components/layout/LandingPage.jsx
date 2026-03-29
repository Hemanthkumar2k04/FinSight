import { useEffect, useState } from "react";
import { ArrowRight, ChartNoAxesCombined, FileText, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: ChartNoAxesCombined,
    title: "Portfolio X-Ray",
    copy: "See overlap, concentration, and hidden fee drag in one clean breakdown.",
  },
  {
    icon: FileText,
    title: "Tax Wizard",
    copy: "Compare regimes and decode deductions without spreadsheet pain.",
  },
  {
    icon: ShieldCheck,
    title: "Actionable Guidance",
    copy: "AI explains what to do next in plain language, not finance jargon.",
  },
];

const LandingPage = ({ onEnter }) => {
  const [startingTab, setStartingTab] = useState("");

  useEffect(() => {
    if (!startingTab) return undefined;
    const timer = window.setTimeout(() => {
      onEnter(startingTab);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [startingTab, onEnter]);

  const launch = (tab) => {
    if (startingTab) return;
    setStartingTab(tab);
  };

  return (
    <section className="relative overflow-hidden rounded-2xl border-2 border-black bg-white px-6 py-10 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:px-10">
      <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full border-2 border-black bg-emerald-200/70" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full border-2 border-black bg-yellow-200/70" />

      <div className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6"
        >
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-emerald-100 px-3 py-1 text-xs font-black uppercase tracking-widest text-black">
            <Sparkles size={14} />
            AI Money Mentor for India
          </p>

          <div className="space-y-3">
            <h1 className="max-w-xl text-4xl font-black leading-tight text-black sm:text-5xl">
              Understand your money in minutes, not months.
            </h1>
            <p className="max-w-xl text-base font-medium leading-relaxed text-gray-800 sm:text-lg">
              FinSight combines portfolio diagnostics and tax intelligence so you can make better
              decisions with clarity and confidence.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => launch("portfolio")}
              disabled={Boolean(startingTab)}
              className="group inline-flex items-center justify-between rounded-xl border-2 border-black bg-black px-4 py-3 text-sm font-black uppercase tracking-wide text-white transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Start Portfolio X-Ray
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => launch("tax")}
              disabled={Boolean(startingTab)}
              className="group inline-flex items-center justify-between rounded-xl border-2 border-black bg-emerald-400 px-4 py-3 text-sm font-black uppercase tracking-wide text-black transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Open Tax Wizard
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {startingTab && (
            <div className="inline-flex items-center gap-2 rounded-lg border-2 border-black bg-white px-3 py-2 text-xs font-black uppercase tracking-wide text-black">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Booting {startingTab === "portfolio" ? "Portfolio X-Ray" : "Tax Wizard"}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="space-y-4"
        >
          <div className="rounded-2xl border-2 border-black bg-gray-50 p-5 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            <p className="mb-3 text-xs font-black uppercase tracking-wide text-gray-900">3D Engine Status</p>

            <div className="mx-auto mb-4 h-44 w-44 [perspective:1100px]">
              <div className="loader-stage relative h-full w-full [transform-style:preserve-3d]">
                <div className="loader-plane absolute inset-4 rounded-2xl border-2 border-black bg-white/85" />
                <div className="loader-ring loader-ring-a absolute inset-0 rounded-full border-2 border-black" />
                <div className="loader-ring loader-ring-b absolute inset-3 rounded-full border-2 border-emerald-500" />
                <div className="loader-ring loader-ring-c absolute inset-8 rounded-full border-2 border-black" />
                <div className="loader-core absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black bg-emerald-500" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="h-2 overflow-hidden rounded-full border border-black bg-white">
                <div className="loader-progress h-full w-2/3 bg-emerald-500" />
              </div>
              <p className="text-xs font-bold text-gray-800">
                Running live tax and portfolio diagnostics in parallel.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.18 }}
        className="relative mt-8 grid gap-3 md:grid-cols-3"
      >
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="rounded-xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
            >
              <div className="mb-2 inline-flex rounded-md border-2 border-black bg-emerald-100 p-2 text-black">
                <Icon size={16} />
              </div>
              <p className="text-sm font-black text-black">{feature.title}</p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-gray-800">{feature.copy}</p>
            </div>
          );
        })}
      </motion.div>
    </section>
  );
};

export default LandingPage;
