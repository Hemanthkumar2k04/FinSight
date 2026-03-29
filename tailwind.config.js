/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        fs: {
          bg: "#0A0A0F",
          card: "#111118",
          border: "#1E1E2E",
          accent: "#00D09C",
          warning: "#F59E0B",
          danger: "#EF4444",
          text: "#F1F5F9",
          muted: "#64748B"
        }
      },
      borderRadius: {
        card: "16px",
        input: "12px"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(0,208,156,0.15), 0 8px 40px rgba(0,208,156,0.1)",
      },
      keyframes: {
        pulseOrb: {
          "0%, 100%": { transform: "scale(1)", opacity: "0.9" },
          "50%": { transform: "scale(1.14)", opacity: "0.55" },
        },
      },
      animation: {
        pulseOrb: "pulseOrb 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
