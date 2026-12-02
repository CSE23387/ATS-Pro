/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class", // theme toggled by adding "dark" class on <html>
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        band: {
          red: "#ef4444",
          amber: "#f59e0b",
          teal: "#14b8a6",
          green: "#22c55e",
        },
        neon: { cyan: "#22d3ee", violet: "#a78bfa", pink: "#f472b6" },
      },
      boxShadow: {
        glow: "0 0 24px rgba(34,211,238,0.35)",
        glowv: "0 0 24px rgba(167,139,250,0.35)",
      },
      keyframes: {
        gradientShift: {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        scan: {
          "0%": { top: "0%" },
          "50%": { top: "96%" },
          "100%": { top: "0%" },
        },
      },
      animation: {
        gradientShift: "gradientShift 14s ease infinite",
        float: "float 6s ease-in-out infinite",
        scan: "scan 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};