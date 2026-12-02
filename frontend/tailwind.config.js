/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class", // optional muted dark theme: "dark" class on <html>
  theme: {
    extend: {
      fontFamily: {
        // System fonts, like LinkedIn: fast, familiar, nothing to download
        sans: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "Consolas", "Menlo", "monospace"],
      },
      colors: {
        // All colours come from CSS variables (see index.css) so light and dark themes switch automatically
        brand: {
          DEFAULT: "rgb(var(--brand) / <alpha-value>)",
          dark: "#004182",
        },
        // Old names kept so existing components keep working; they now map to calm blues and slate
        neon: {
          cyan: "rgb(var(--brand) / <alpha-value>)",
          violet: "rgb(var(--brand2) / <alpha-value>)",
          pink: "rgb(var(--slate) / <alpha-value>)",
        },
        band: {
          red: "rgb(var(--red) / <alpha-value>)",
          amber: "rgb(var(--amber) / <alpha-value>)",
          teal: "rgb(var(--teal) / <alpha-value>)",
          green: "rgb(var(--green) / <alpha-value>)",
        },
      },
      boxShadow: {
        // "glow" is now a plain blue focus ring
        glow: "0 0 0 2px rgb(var(--brand) / 0.55)",
        glowv: "0 0 0 2px rgb(var(--brand2) / 0.45)",
        card: "0 1px 2px rgba(0,0,0,0.06)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
        scan: { "0%": { top: "0%" }, "50%": { top: "96%" }, "100%": { top: "0%" } },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        scan: "scan 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};