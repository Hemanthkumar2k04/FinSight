import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, AlertTriangle, ShieldCheck, Zap, Activity, Layers } from "lucide-react";
import { uploadPortfolio } from "../../api/client";

const UploadZone = ({ onUploaded, markUploading, errorMessage }) => {
  const [localError, setLocalError] = useState("");

  const onDrop = useCallback(
    async (accepted) => {
      const file = accepted?.[0];
      if (!file) return;

      setLocalError("");
      try {
        markUploading();
        const data = await uploadPortfolio(file);
        if (!data?.session_id) {
          throw new Error("Session ID not returned by backend");
        }
        await onUploaded(data.session_id);
      } catch (err) {
        setLocalError(err?.response?.data?.detail || err?.message || "Upload failed");
      }
    },
    [onUploaded, markUploading]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    accept: {
      ".pdf": [],
      ".csv": [],
    },
  });

  const mergedError = localError || errorMessage;

  return (
    <div className="space-y-8 max-w-4xl mx-auto w-full">
      <div
        {...getRootProps()}
        className={`cursor-pointer rounded-xl border-4 border-dashed p-12 text-center transition-all duration-300 ${
          mergedError
            ? "border-red-500 bg-red-50"
            : isDragActive
              ? "border-emerald-500 bg-emerald-50 scale-[1.02]"
              : "border-black bg-white hover:border-emerald-500 hover:bg-gray-50 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1"
        }`}
      >
        <input {...getInputProps()} />
        <div className={`mx-auto mb-6 inline-flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${mergedError ? "bg-red-200 text-red-600" : "bg-emerald-200 text-black"}`}>
          {mergedError ? <AlertTriangle size={36} strokeWidth={2.5} /> : <UploadCloud size={36} strokeWidth={2.5} />}
        </div>
        <h2 className="text-3xl font-black text-black tracking-tight uppercase mb-2">Drop your CAMS statement here</h2>
        <p className="mt-2 text-lg font-bold text-gray-600">Secure PDF or CSV upload • Analyzed entirely in-memory</p>
        
        {mergedError && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <p className="text-base font-bold text-red-600 bg-white border-2 border-red-600 px-4 py-2 rounded-lg">{mergedError}</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLocalError("");
              }}
              className="rounded-lg border-2 border-black bg-white px-6 py-2 text-sm font-black uppercase tracking-wide text-black transition hover:bg-gray-100 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mt-12 w-full">
        <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative">
          <div className="absolute -top-4 -left-4 bg-purple-200 border-2 border-black h-10 w-10 flex items-center justify-center rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <h3 className="text-xl font-black uppercase tracking-tight ml-4 mb-2">Instant Parsing</h3>
          <p className="font-medium text-gray-600 ml-4">The agent autonomously extracts holdings, SIPs, and historic transactions accurately directly from valid CAMS files.</p>
        </div>

        <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative">
          <div className="absolute -top-4 -left-4 bg-emerald-200 border-2 border-black h-10 w-10 flex items-center justify-center rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <Activity size={20} strokeWidth={2.5} />
          </div>
          <h3 className="text-xl font-black uppercase tracking-tight ml-4 mb-2">XIRR & Growth</h3>
          <p className="font-medium text-gray-600 ml-4">Computes exact annualized trailing returns using algorithmic root-finding applied over your cashflow timeline.</p>
        </div>

        <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative">
          <div className="absolute -top-4 -left-4 bg-blue-200 border-2 border-black h-10 w-10 flex items-center justify-center rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <Layers size={20} strokeWidth={2.5} />
          </div>
          <h3 className="text-xl font-black uppercase tracking-tight ml-4 mb-2">Fund Overlap</h3>
          <p className="font-medium text-gray-600 ml-4">Discovers duplicate underlying stocks scattered across different mutual funds to warn against illusionary diversification.</p>
        </div>

        <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative">
          <div className="absolute -top-4 -left-4 bg-amber-200 border-2 border-black h-10 w-10 flex items-center justify-center rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <ShieldCheck size={20} strokeWidth={2.5} />
          </div>
          <h3 className="text-xl font-black uppercase tracking-tight ml-4 mb-2">Expense Leaks</h3>
          <p className="font-medium text-gray-600 ml-4">Tracks high expense ratios masking absolute returns and estimates your annual rupee drag while offering cheaper alternatives.</p>
        </div>
      </div>
    </div>
  );
};

export default UploadZone;
