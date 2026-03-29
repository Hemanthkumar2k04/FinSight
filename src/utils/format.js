export const formatINR = (amount) => {
  const numeric = Number(amount ?? 0);
  if (Number.isNaN(numeric)) return "-";
  return `₹${Math.round(numeric).toLocaleString("en-IN")}`;
};

export const formatPct = (val) => {
  const numeric = Number(val ?? 0);
  if (Number.isNaN(numeric)) return "-";
  return `${numeric.toFixed(1)}%`;
};

export const formatXIRR = (val, label = "") => {
  const numeric = Number(val ?? 0);
  if (Number.isNaN(numeric)) {
    return { text: "N/A", tone: "text-fs-muted", label: label || "Insufficient Data" };
  }

  if (numeric > 15) {
    return { text: `${numeric.toFixed(1)}%`, tone: "text-fs-accent", label: label || "Excellent · >15%" };
  }
  if (numeric > 12) {
    return { text: `${numeric.toFixed(1)}%`, tone: "text-emerald-300", label: label || "Good · 12-15%" };
  }
  if (numeric >= 8) {
    return { text: `${numeric.toFixed(1)}%`, tone: "text-amber-300", label: label || "Average · 8-12%" };
  }

  return { text: `${numeric.toFixed(1)}%`, tone: "text-fs-danger", label: label || "Poor · <8%" };
};
