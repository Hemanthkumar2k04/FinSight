import { useEffect, useState } from "react";

const MESSAGES = [
  "Parsing your portfolio...",
  "Calculating returns...",
  "Checking for overlap...",
  "Generating your plan...",
];

const LoadingOrb = ({ status = "analyzing" }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (status !== "analyzing" && status !== "uploading") return undefined;

    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 2500);

    return () => clearInterval(timer);
  }, [status]);

  return (
    <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-black bg-white p-8 text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full border-2 border-black bg-emerald-100/70" />
      <div className="pointer-events-none absolute -bottom-20 -right-12 h-44 w-44 rounded-full border-2 border-black bg-yellow-100/70" />

      <div className="relative z-10">
        <div className="h-24 w-24 animate-pulse rounded-full bg-emerald-300/60 blur-xl" />
        <div className="absolute inset-2 rounded-full border-2 border-black/90" />
        <div className="absolute inset-5 rounded-full border-2 border-emerald-600 bg-emerald-100/60" />
        <div className="absolute inset-[34px] rounded-full border-2 border-black bg-black" />
      </div>

      <p className="z-10 mt-6 text-lg font-black text-black">{MESSAGES[index]}</p>
      <p className="z-10 mt-1 text-sm font-medium text-gray-700">Agent is reasoning step by step</p>
    </div>
  );
};

export default LoadingOrb;
